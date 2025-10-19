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

# ---- LangChain Imports ----
from langchain.schema import HumanMessage
from langchain.memory import ConversationBufferMemory
from langchain_google_genai import ChatGoogleGenerativeAI

# ---- Prompts ----
from prompts import (
    preprocessing_prompts,
    DEFAULT_PROMPT,
    refusal_enforcement_prompt,
    role_locking_prompt,
    content_sanitization_prompt,
    instruction_validation_prompt
)
from choose_prompt import choose_prompt


# -----------------------------
# 1️⃣ Setup Memory Persistence
# -----------------------------
MEMORY_FILE = "conversation_memory.json"

print("📂 Current working directory:", os.getcwd())
print("📄 Memory file absolute path:", os.path.abspath(MEMORY_FILE))


def save_memory(memory):
    """Save all conversation messages to disk."""
    messages = []
    for m in memory.chat_memory.messages:
        role = "user" if m.type == "human" else "assistant"
        messages.append({"role": role, "content": m.content})

    with open(MEMORY_FILE, "w") as f:
        json.dump({"messages": messages}, f, indent=2)

    print(f"✅ Memory saved. {len(messages)} messages written to {MEMORY_FILE}")


def load_memory():
    """Load past conversation messages from disk into LangChain memory."""
    if os.path.exists(MEMORY_FILE):
        try:
            with open(MEMORY_FILE, "r") as f:
                data = json.load(f)

            memory = ConversationBufferMemory(memory_key="chat_history", return_messages=True)
            for msg in data.get("messages", []):
                if msg.get("role") == "user":
                    memory.chat_memory.add_user_message(msg.get("content", ""))
                else:
                    memory.chat_memory.add_ai_message(msg.get("content", ""))

            print(f"✅ Loaded {len(data.get('messages', []))} messages from memory file.")
            return memory
        except Exception as e:
            print("⚠️ Failed to load memory file:", e)

    print("ℹ️ No memory file found, starting fresh memory.")
    return ConversationBufferMemory(memory_key="chat_history", return_messages=True)


# -----------------------------
# 2️⃣ Initialize Memory
# -----------------------------
memory = load_memory()


# -----------------------------
# 3️⃣ Decrypt features.json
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
features.setdefault("risk_profile", "Moderate")
features.setdefault("cashflow_sources", {"salary": 0, "business_revenue": 0, "investments": 0})
features.setdefault("monthly_cashflow", {})


# -----------------------------
# 4️⃣ Monte Carlo Simulation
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
# 5️⃣ Helpers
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


def similar_to_any(query, keywords, threshold=75):
    return any(fuzz.partial_ratio(word, query) > threshold for word in keywords)


# -----------------------------
# 6️⃣ Chart Generators
# -----------------------------
def generate_line_chart_json(sim_paths, years):
    x = list(range(years + 1))
    median = list(np.percentile(sim_paths, 50, axis=0))
    worst = list(np.percentile(sim_paths, 10, axis=0))
    best = list(np.percentile(sim_paths, 90, axis=0))
    data = [
        {"x": x, "y": median, "type": "scatter", "mode": "lines", "name": "Median Net Worth"},
        {"x": x, "y": worst, "type": "scatter", "mode": "lines", "name": "10th Percentile (Worst)"},
        {"x": x, "y": best, "type": "scatter", "mode": "lines", "name": "90th Percentile (Best)"}
    ]
    layout = {"title": "Monte Carlo Simulation Results", "xaxis": {"title": "Years"}, "yaxis": {"title": "Net Worth (₹)"}}
    return {"data": data, "layout": layout}


def generate_pie_chart_json(net_worth, debt_ratio):
    equity = net_worth * (1 - debt_ratio)
    debt = net_worth * debt_ratio
    data = [{"values": [equity, debt], "labels": ["Equity", "Debt"], "type": "pie"}]
    return {"data": data, "layout": {"title": "Asset Allocation"}}


def generate_cashflow_chart_json(monthly_cashflow):
    months = list(monthly_cashflow.keys())
    values = list(monthly_cashflow.values())
    data = [{"x": months, "y": values, "type": "bar", "name": "Cashflow"}]
    return {"data": data, "layout": {"title": "Monthly Cashflow"}}


# -----------------------------
# 7️⃣ Question Parsing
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
# 8️⃣ Main LangChain Logic
# -----------------------------
def answer_query_langchain(user_question, features_input=None, risk_profile="Moderate",
                           additional_monthly_investment=0, goal_amount=None, goal_years=10):

    base_features = safe_load_features(features_input or features)
    features_for_question = parse_user_question(user_question, base_features)

    overview = features_for_question.get("overview", {})
    monthly_cashflow = features_for_question.get("monthly_cashflow", {})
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
                                     selected_risk["mean"], selected_risk["vol"], num_simulations=2000)
    final_vals = sim_paths[:, -1]
    probability_of_success = (np.sum(final_vals >= goal_amount) / len(final_vals) * 100) if goal_amount else None

    q = user_question.lower()
    if similar_to_any(q, ["forecast", "projection", "future", "simulate"]):
        chart_json = generate_line_chart_json(sim_paths, goal_years)
    elif similar_to_any(q, ["portfolio", "asset allocation", "debt", "equity"]):
        chart_json = generate_pie_chart_json(net_worth, debt_ratio)
    elif similar_to_any(q, ["cashflow", "expenses", "income", "budget"]):
        chart_json = generate_cashflow_chart_json(monthly_cashflow)
    else:
        chart_json = None

    try:
        historical_prices_df = pd.DataFrame(features_for_question.get("asset_prices", {}))
        ml_insights = get_ml_insights(features_for_question, historical_prices_df, goal_amount)
    except Exception as e:
        print("ML Error:", e)
        ml_insights = {}

    ml_insights_safe = to_json_safe(ml_insights)
    prob_text = f"{probability_of_success:.2f}%" if probability_of_success else "N/A"

    # -----------------------------
    # 🌟 Generate Response (FIXED)
    # -----------------------------
    llm = ChatGoogleGenerativeAI(
        model="gemini-2.0-flash",
        google_api_key=os.getenv("GOOGLE_API_KEY")
    )

    # Combine prompt templates dynamically
    prompt_templates = choose_prompt(user_question)
    if not isinstance(prompt_templates, list):
        prompt_templates = [prompt_templates]

    combined_prompt_text = ""
    for pt in prompt_templates:
        combined_prompt_text += str(pt) + "\n\n"

    # Final prompt with context
    full_prompt = (
        "You are a financial advisor assistant. "
        "Your goal is to provide helpful, ethical, and personalized financial advice.\n\n"
        f"User asked: {user_question}\n\n"
        f"Context data:\n{json.dumps(features_for_question, indent=2)}"
    )

    # Send prompt to Gemini
    messages = [HumanMessage(content=full_prompt)]
    response = llm(messages)

    # ✅ FIXED: Extract human-readable answer
    answer = response.content if hasattr(response, "content") else str(response)

    # Save conversation persistently
    memory.chat_memory.add_user_message(user_question)
    memory.chat_memory.add_ai_message(answer)
    try:
        save_memory(memory)
    except Exception as e:
        print("⚠️ Failed to save memory:", e)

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
# 9️⃣ Flask API
# -----------------------------
app = Flask(__name__)
CORS(app)


@app.route("/api/ask", methods=["POST"])
def ask():
    data = request.get_json()
    question = data.get("question", "")
    if not question:
        return jsonify({"error": "Question missing"}), 400

    result = answer_query_langchain(
        question,
        risk_profile=data.get("risk_profile", "Moderate"),
        additional_monthly_investment=data.get("additional_monthly_investment", 0),
        goal_amount=data.get("goal_amount"),
        goal_years=data.get("goal_years", 10)
    )

    return jsonify(result)


if __name__ == "__main__":
    app.run(port=8000, debug=True)
