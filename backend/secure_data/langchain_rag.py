import json
import requests
import time
import math
import numpy as np
import pandas as pd
from flask import Flask, request, jsonify
from flask_cors import CORS
from rapidfuzz import fuzz
from Crypto.Cipher import AES
from Crypto.Util.Padding import unpad
import base64
import os

from ml_services import get_ml_insights  # Your ML module

# -----------------------------
# Decrypt features.json
# -----------------------------
def decrypt_features(enc_file="features.json", key_file="key.key"):
    with open(key_file, "rb") as f:
        key = f.read()
    with open(enc_file, "r") as f:
        encrypted = json.load(f)
    
    features = {}
    for k, v in encrypted.items():
        raw = base64.b64decode(v)
        iv = raw[:16]
        ciphertext = raw[16:]
        cipher = AES.new(key, AES.MODE_CBC, iv)
        decrypted = unpad(cipher.decrypt(ciphertext), AES.block_size)
        features[k] = json.loads(decrypted.decode("utf-8"))
    return features


features = decrypt_features()

# Ensure required defaults exist
features.setdefault("risk_profile", "Moderate")
features.setdefault("cashflow_sources", {"salary": 0, "business_revenue": 0, "investments": 0})
features.setdefault("monthly_cashflow", {})

# RAG memory
past_qa_memory = []

# -----------------------------
# Monte Carlo Simulation
# -----------------------------
def run_monte_carlo_path(initial_value, annual_contribution, years, mean_return, volatility, num_simulations=5000):
    np.random.seed(None)
    paths = np.zeros((num_simulations, years + 1))
    paths[:, 0] = initial_value
    for i in range(num_simulations):
        for j in range(1, years + 1):
            rand_ret = np.random.normal(mean_return, volatility)
            paths[i, j] = (paths[i, j - 1] + annual_contribution) * (1 + rand_ret)
    return paths


# -----------------------------
# RAG Context Retrieval
# -----------------------------
def retrieve_relevant_context(user_question, memory=past_qa_memory):
    related = [
        item["answer"]
        for item in memory
        if any(w.lower() in user_question.lower() for w in item["question"].split())
    ]
    return "\n".join(related) if related else "No previous context available."


# -----------------------------
# Parse User Question
# -----------------------------
def parse_user_question(user_question, base_features):
    features_copy = base_features.copy()
    if "invest more" in user_question.lower():
        features_copy["monthly_cashflow"] = {k: v + 1000 for k, v in features_copy.get("monthly_cashflow", {}).items()}
    if "aggressive" in user_question.lower():
        features_copy["risk_profile"] = "Aggressive"
    if "retirement" in user_question.lower():
        features_copy.setdefault("goal_years", 30)
    return features_copy


# -----------------------------
# JSON-safe conversion
# -----------------------------
def to_json_safe(obj):
    if isinstance(obj, pd.DataFrame):
        return obj.to_dict(orient="records")
    if isinstance(obj, dict):
        return {k: to_json_safe(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [to_json_safe(v) for v in obj]
    if isinstance(obj, (np.integer, np.int64)):
        return int(obj)
    if isinstance(obj, (np.floating, np.float64)):
        return float(obj)
    return obj


def safe_load_features(features_input):
    if isinstance(features_input, str):
        try:
            return json.loads(features_input)
        except json.JSONDecodeError:
            print("Warning: Features string could not be parsed. Returning empty dict.")
            return {}
    elif isinstance(features_input, dict):
        return features_input.copy()
    else:
        return {}


# -----------------------------
# Plotly-Compatible Chart Generators
# -----------------------------
def generate_line_chart_json(sim_paths, years):
    x = list(range(years + 1))
    median = list(np.percentile(sim_paths, 50, axis=0))
    worst = list(np.percentile(sim_paths, 10, axis=0))
    best = list(np.percentile(sim_paths, 90, axis=0))

    data = [
        {"x": x, "y": median, "type": "scatter", "mode": "lines", "name": "Median Net Worth", "line": {"color": "blue"}},
        {"x": x, "y": worst, "type": "scatter", "mode": "lines", "name": "10th Percentile (Worst)", "line": {"color": "red"}},
        {"x": x, "y": best, "type": "scatter", "mode": "lines", "name": "90th Percentile (Best)", "line": {"color": "green"}}
    ]

    layout = {
        "title": "Monte Carlo Simulation Results",
        "xaxis": {"title": "Years"},
        "yaxis": {"title": "Projected Net Worth (₹)"},
        "template": "plotly_white"
    }

    return {"data": data, "layout": layout}


def generate_pie_chart_json(net_worth, debt_ratio):
    equity = net_worth * (1 - debt_ratio)
    debt = net_worth * debt_ratio

    data = [
        {
            "values": [equity, debt],
            "labels": ["Equity", "Debt"],
            "type": "pie",
            "marker": {"colors": ["#36A2EB", "#FF6384"]}
        }
    ]

    layout = {
        "title": "Asset Allocation Breakdown",
        "template": "plotly_white"
    }

    return {"data": data, "layout": layout}


def generate_cashflow_chart_json(monthly_cashflow):
    months = list(monthly_cashflow.keys())
    values = list(monthly_cashflow.values())

    data = [
        {
            "x": months,
            "y": values,
            "type": "bar",
            "name": "Monthly Cashflow",
            "marker": {"color": "#FFCE56"}
        }
    ]

    layout = {
        "title": "Monthly Cashflow Overview",
        "xaxis": {"title": "Months"},
        "yaxis": {"title": "Amount (₹)"},
        "template": "plotly_white"
    }

    return {"data": data, "layout": layout}


# -----------------------------
# Semantic Similarity Function
# -----------------------------
def similar_to_any(query, keywords, threshold=75):
    """Returns True if any keyword is semantically similar to query words."""
    return any(fuzz.partial_ratio(word, query) > threshold for word in keywords)


# -----------------------------
# Answer Query
# -----------------------------
def answer_query(user_question, features_input=None, risk_profile="Moderate",
                 additional_monthly_investment=0, goal_amount=None, goal_years=10):

    base_features = safe_load_features(features_input or features)
    features_for_question = parse_user_question(user_question, base_features)

    def ensure_dict(obj):
        if isinstance(obj, str):
            try:
                return json.loads(obj)
            except:
                return {}
        elif isinstance(obj, dict):
            return obj
        else:
            return {}

    overview = ensure_dict(features_for_question.get("overview", {}))
    asset_allocation = ensure_dict(features_for_question.get("asset_allocation", {}))
    investments = ensure_dict(features_for_question.get("investments", {}))
    liabilities = ensure_dict(features_for_question.get("liabilities", {}))
    monthly_expenses = ensure_dict(features_for_question.get("monthly_expenses", {}))
    monthly_cashflow = ensure_dict(features_for_question.get("monthly_cashflow", {}))
    goals = ensure_dict(features_for_question.get("goals", {}))

    net_worth = overview.get("net_worth", 0)
    debt_ratio = overview.get("debt_ratio", 0)

    risk_profiles = {
        "Conservative": {"mean": 0.05, "vol": 0.08},
        "Moderate": {"mean": 0.08, "vol": 0.15},
        "Aggressive": {"mean": 0.12, "vol": 0.25}
    }
    selected_risk = risk_profiles.get(features_for_question.get("risk_profile", risk_profile), risk_profiles["Moderate"])

    avg_cashflow = sum(monthly_cashflow.values()) / max(len(monthly_cashflow), 1)
    annual_contribution = (avg_cashflow + additional_monthly_investment) * 12

    sim_paths = run_monte_carlo_path(net_worth, annual_contribution, goal_years,
                                     selected_risk["mean"], selected_risk["vol"], num_simulations=5000)
    final_vals = sim_paths[:, -1]
    probability_of_success = (np.sum(final_vals >= goal_amount) / len(final_vals) * 100) if goal_amount else None

    # Choose chart type dynamically
    q = user_question.lower()

    if similar_to_any(q, ["projection", "simulate", "forecast", "future", "goal", "retirement", "plan ahead", "predict"]):
        chart_json = generate_line_chart_json(sim_paths, goal_years)

    elif similar_to_any(q, ["asset allocation", "portfolio", "equity", "debt", "stocks", "bonds", "diversification", "holdings"]):
        chart_json = generate_pie_chart_json(net_worth, debt_ratio)

    elif similar_to_any(q, ["cashflow", "income", "expenses", "spending", "budget", "savings", "monthly report"]):
        chart_json = generate_cashflow_chart_json(monthly_cashflow)

    else:
        chart_json = None

    retrieved_context = retrieve_relevant_context(user_question)

    historical_prices_df = pd.DataFrame(ensure_dict(features_for_question.get("asset_prices", {})))
    try:
        ml_insights = get_ml_insights(features_for_question, historical_prices_df, goal_amount)
        ml_insights_safe = to_json_safe(ml_insights)
    except Exception as e:
        print(f"ML insights error: {e}")
        ml_insights_safe = {}

    prob_text = f"{probability_of_success:.2f}%" if probability_of_success is not None else "N/A"
    context_json = {
        "net_worth": net_worth,
        "monthly_cashflow": monthly_cashflow,
        "asset_allocation": asset_allocation,
        "debt_ratio": debt_ratio,
        "investments": investments,
        "liabilities": liabilities,
        "monthly_expenses": monthly_expenses,
        "goals": goals,
        "past_context": retrieved_context,
        "ml_insights": ml_insights_safe
    }

    prompt_text = f"""
You are a personal financial AI assistant.

User's financial context:
{json.dumps(context_json, indent=2)}

User asked: "{user_question}"

Simulation Results:
- Median net worth: ₹{np.percentile(sim_paths,50):,.2f}
- 10%-90% range: ₹{np.percentile(sim_paths,10):,.2f} - ₹{np.percentile(sim_paths,90):,.2f}
- Probability of reaching goal: {prob_text}

ML Insights:
- Forecast: {ml_insights_safe.get('cashflow_forecast')}
- Portfolio Recommendation: {ml_insights_safe.get('investment_forecast')}
- Goal Success Probability: {ml_insights_safe.get('goal_success_probability', 0):.2%}
- Suggested Budget Plan: {ml_insights_safe.get('budget_plan')}
"""

    GEMINI_API_KEY = os.getenv("GOOGLE_API_KEY")
    GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent"

    answer = "AI service temporarily unavailable. Please try again later."
    headers = {"Content-Type": "application/json", "X-goog-api-key": GEMINI_API_KEY}
    payload = {"contents": [{"parts": [{"text": prompt_text}]}]}

    for attempt in range(3):
        try:
            response = requests.post(GEMINI_URL, headers=headers, json=payload, timeout=10)
            response.raise_for_status()
            data = response.json()
            answer = data.get("candidates", [{}])[0].get("content", {}).get("parts", [{}])[0].get("text", "No response received.")
            break
        except requests.exceptions.RequestException as e:
            print(f"Gemini API attempt {attempt + 1} failed: {e}")
            time.sleep(2)

    past_qa_memory.append({"question": user_question, "answer": answer})

    return {
        "answer": answer,
        "simulation": {
            "years": list(range(goal_years + 1)),
            "median": list(np.percentile(sim_paths, 50, axis=0)),
            "worst": list(np.percentile(sim_paths, 10, axis=0)),
            "best": list(np.percentile(sim_paths, 90, axis=0)),
            "final_values": list(final_vals),
            "probability_of_success": probability_of_success,
            "chart_json": chart_json
        },
        "ml_insights": ml_insights_safe
    }


# -----------------------------
# Flask API
# -----------------------------
app = Flask(__name__)
CORS(app)


@app.route("/api/ask", methods=["POST"])
def ask():
    data = request.get_json()
    question = data.get("question", "")
    if not question:
        return jsonify({"error": "Question missing"}), 400

    result = answer_query(
        question,
        risk_profile=data.get("risk_profile", "Moderate"),
        additional_monthly_investment=data.get("additional_monthly_investment", 0),
        goal_amount=data.get("goal_amount"),
        goal_years=data.get("goal_years", 10)
    )
    return jsonify(result)


if __name__ == "__main__":
    app.run(port=8000, debug=True)
