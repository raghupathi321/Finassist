from flask import Flask, request, jsonify
from flask_cors import CORS
from ml_services import get_ml_insights
import pandas as pd


# Initialize Flask app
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

