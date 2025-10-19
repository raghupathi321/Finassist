import json
import requests
from cryptography.fernet import Fernet
import os
import math
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import io
import base64
import pandas as pd
from flask import Flask, request, jsonify
from flask_cors import CORS

# Import ML services
from ml_services import get_ml_insights

# -----------------------------
# Load Encryption Key & Features
# -----------------------------
key_file = "key.key"
cipher = Fernet(open(key_file, "rb").read())

with open("features.json", "r") as f:
    features_encrypted = json.load(f)

features = {
    k: json.loads(cipher.decrypt(v.encode()).decode())
    for k, v in features_encrypted.items()
}

# -----------------------------
# Gemini API Config
# -----------------------------
GEMINI_API_KEY = os.getenv("GOOGLE_API_KEY")
if not GEMINI_API_KEY:
    raise ValueError("GOOGLE_API_KEY environment variable not set!")

GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent"

# -----------------------------
# Monte Carlo Simulation
# -----------------------------
def run_monte_carlo_path(initial_value, annual_contribution, years, mean_return, volatility, num_simulations=1000):
    np.random.seed(None)  # fresh randomness
    paths = np.zeros((num_simulations, years + 1))
    paths[:, 0] = initial_value
    for i in range(num_simulations):
        for j in range(1, years + 1):
            rand_ret = np.random.normal(mean_return, volatility)
            paths[i, j] = (paths[i, j - 1] + annual_contribution) * (1 + rand_ret)
    return paths

# -----------------------------
# RAG Memory
# -----------------------------
past_qa_memory = []

def retrieve_relevant_context(user_question, memory=past_qa_memory):
    related = [
        item["answer"]
        for item in memory
        if any(w.lower() in user_question.lower() for w in item["question"].split())
    ]
    return "\n".join(related) if related else "No previous context available."

# -----------------------------
# Chart Generators
# -----------------------------
def generate_line_chart_base64(sim_paths, years):
    median = np.percentile(sim_paths, 50, axis=0)
    worst = np.percentile(sim_paths, 10, axis=0)
    best = np.percentile(sim_paths, 90, axis=0)

    plt.figure(figsize=(8, 5))
    plt.plot(range(years + 1), median, label="Median", color="blue", linewidth=2)
    plt.fill_between(range(years + 1), worst, best, color="blue", alpha=0.2, label="10%-90% Range")
    plt.title("Monte Carlo Simulation of Net Worth")
    plt.xlabel("Years")
    plt.ylabel("Net Worth (₹)")
    plt.legend()

    buf = io.BytesIO()
    plt.savefig(buf, format="png", bbox_inches="tight")
    plt.close()
    buf.seek(0)
    return "data:image/png;base64," + base64.b64encode(buf.read()).decode("utf-8")

def generate_pie_chart_base64(net_worth, debt_ratio):
    assets = net_worth * (1 - debt_ratio)
    debts = net_worth * debt_ratio

    plt.figure(figsize=(5, 5))
    plt.pie([assets, debts], labels=["Assets", "Debts"], autopct="%1.1f%%", colors=["#10B981", "#EF4444"])
    plt.title("Net Worth Distribution")

    buf = io.BytesIO()
    plt.savefig(buf, format="png", bbox_inches="tight")
    plt.close()
    buf.seek(0)
    return "data:image/png;base64," + base64.b64encode(buf.read()).decode("utf-8")

def generate_cashflow_bar(features):
    monthly = features.get("monthly_cashflow", {})
    plt.figure(figsize=(8,5))
    plt.bar(monthly.keys(), monthly.values(), color="#3B82F6")
    plt.title("Monthly Cashflow")
    plt.xlabel("Month")
    plt.ylabel("Amount (₹)")
    buf = io.BytesIO()
    plt.savefig(buf, format="png", bbox_inches="tight")
    plt.close()
    buf.seek(0)
    return "data:image/png;base64," + base64.b64encode(buf.read()).decode("utf-8")

# -----------------------------
# Parse question to adjust simulation inputs
# -----------------------------
def parse_user_question(user_question, base_features):
    features_copy = base_features.copy()
    if "invest more" in user_question.lower():
        features_copy["monthly_cashflow"] = {k: v + 1000 for k, v in features_copy.get("monthly_cashflow", {}).items()}
    if "aggressive" in user_question.lower():
        features_copy["risk_profile"] = "Aggressive"
    if "retirement" in user_question.lower():
        features_copy["goal_years"] = 30
    return features_copy

# -----------------------------
# Main Answer Function
# -----------------------------
def answer_query(user_question, risk_profile="Moderate", additional_monthly_investment=0, goal_amount=None, goal_years=10):
    features_for_question = parse_user_question(user_question, features)

    # Risk profile mapping
    risk_profiles = {
        "Conservative": {"mean": 0.05, "vol": 0.08},
        "Moderate": {"mean": 0.08, "vol": 0.15},
        "Aggressive": {"mean": 0.12, "vol": 0.25}
    }
    selected_risk = risk_profiles.get(features_for_question.get("risk_profile", risk_profile), risk_profiles["Moderate"])

    # Prepare financial data
    net_worth = features_for_question.get("net_worth", 0)
    monthly_cashflow = {k: (v if v and not math.isnan(v) else 0) for k, v in features_for_question.get("monthly_cashflow", {}).items()}
    avg_cashflow = sum(monthly_cashflow.values()) / max(len(monthly_cashflow), 1)
    annual_contribution = (avg_cashflow + additional_monthly_investment) * 12

    # Run Monte Carlo
    sim_paths = run_monte_carlo_path(net_worth, annual_contribution, goal_years, selected_risk["mean"], selected_risk["vol"], num_simulations=5000)
    final_vals = sim_paths[:, -1]
    probability_of_success = (np.sum(final_vals >= goal_amount) / len(final_vals) * 100) if goal_amount else None

    # Choose chart type
    if "asset allocation" in user_question.lower():
        chart_base64 = generate_pie_chart_base64(net_worth, features_for_question.get("debt_ratio",0))
    elif "cashflow" in user_question.lower():
        chart_base64 = generate_cashflow_bar(features_for_question)
    else:
        chart_base64 = generate_line_chart_base64(sim_paths, goal_years)

    # Retrieve RAG context
    retrieved_context = retrieve_relevant_context(user_question)

    # Get ML insights
    historical_prices = pd.DataFrame(features_for_question.get("asset_prices", {}))
    ml_insights = get_ml_insights(features_for_question, historical_prices, goal_amount)

    # Construct Gemini prompt
    prob_text = f"{probability_of_success:.2f}%" if probability_of_success is not None else "N/A"
    context_json = {
        "net_worth": net_worth,
        "monthly_cashflow": monthly_cashflow,
        "asset_allocation": features_for_question.get("asset_allocation", {}),
        "debt_ratio": features_for_question.get("debt_ratio"),
        "investments": features_for_question.get("investments", {}),
        "liabilities": features_for_question.get("liabilities", {}),
        "monthly_expenses": features_for_question.get("monthly_expenses", {}),
        "past_context": retrieved_context,
        "ml_insights": ml_insights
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
- Forecast: {ml_insights['forecast']}
- Portfolio Recommendation: {ml_insights['portfolio_plan']}
- Goal Success Probability: {ml_insights['goal_success_probability']:.2%}
- Suggested Budget Plan: {ml_insights['budget_plan']}

Answer clearly and provide actionable advice. Reference simulations, forecasts, portfolio, and charts if relevant.
"""

    # Call Gemini API
    payload = {"contents":[{"parts":[{"text": prompt_text}]}]}
    headers = {"Content-Type": "application/json", "X-goog-api-key": GEMINI_API_KEY}
    response = requests.post(GEMINI_URL, headers=headers, json=payload)
    response.raise_for_status()
    data = response.json()
    answer = data.get("candidates",[{}])[0].get("content",{}).get("parts",[{}])[0].get("text","No response received.")

    # Store Q&A in memory
    past_qa_memory.append({"question": user_question, "answer": answer})

    return {
        "answer": answer,
        "simulation": {
            "years": list(range(goal_years + 1)),
            "median": list(np.percentile(sim_paths,50, axis=0)),
            "worst": list(np.percentile(sim_paths,10, axis=0)),
            "best": list(np.percentile(sim_paths,90, axis=0)),
            "final_values": list(final_vals),
            "probability_of_success": probability_of_success,
            "chart_base64": chart_base64
        },
        "ml_insights": ml_insights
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

