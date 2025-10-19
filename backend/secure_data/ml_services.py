import os
import numpy as np
import pandas as pd
import joblib
from datetime import datetime

MODELS_DIR = "models"

# -----------------------------
# Load a model safely
# -----------------------------
def load_model(name):
    path = os.path.join(MODELS_DIR, name)
    if not os.path.exists(path):
        print(f"[WARN] Model {name} not found in {MODELS_DIR}")
        return None
    return joblib.load(path)

# -----------------------------
# JSON-safe conversion
# -----------------------------
def to_json_safe(obj):
    if isinstance(obj, dict):
        return {k: to_json_safe(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [to_json_safe(v) for v in obj]
    if isinstance(obj, (np.integer, np.int64)):
        return int(obj)
    if isinstance(obj, (np.floating, np.float64)):
        return float(obj)
    if isinstance(obj, (pd.Timestamp, datetime)):
        return str(obj)
    return obj

# -----------------------------
# Create lag features for time-series models
# -----------------------------
def create_lag_features(df, col_name, lags=[1, 2]):
    df_sorted = df.sort_values("date").reset_index(drop=True)
    for lag in lags:
        df_sorted[f"y_lag{lag}"] = df_sorted[col_name].shift(lag)
    return df_sorted.dropna().reset_index(drop=True)

# -----------------------------
# Prepare DataFrame for any model
# -----------------------------
def prepare_features(features, required_features, lagged_data=None):
    """
    features: dict with user input
    required_features: list of features the model expects
    lagged_data: DataFrame for time-series lag features (if needed)
    """
    input_dict = {}
    for f in required_features:
        value = features.get(f, 0)
        # Handle list input (take mean if list of numbers or dicts)
        if isinstance(value, list):
            numeric_values = []
            for v in value:
                if isinstance(v, dict) and "amount" in v:
                    numeric_values.append(float(v["amount"]))
                elif isinstance(v, (int, float)):
                    numeric_values.append(float(v))
            input_dict[f] = float(np.mean(numeric_values)) if numeric_values else 0.0
        elif isinstance(value, (int, float)):
            input_dict[f] = float(value)
        elif isinstance(value, str):
            input_dict[f] = value  # For categorical features
        else:
            input_dict[f] = 0.0

    X_df = pd.DataFrame([input_dict], columns=required_features)

    # If lagged_data provided, overwrite lag features
    if lagged_data is not None:
        for lag_col in required_features:
            if lag_col in lagged_data.columns:
                X_df[lag_col] = lagged_data[lag_col].iloc[-1]

    return X_df

# -----------------------------
# Generic model prediction
# -----------------------------
def predict_model(model_name, features, lagged_data=None):
    model = load_model(model_name)
    if model is None:
        return None

    # Extract expected features from the model
    if hasattr(model, "feature_names_in_"):
        required_features = list(model.feature_names_in_)
    else:
        print(f"[WARN] Model {model_name} does not store feature names, using input keys")
        required_features = list(features.keys())

    X_df = prepare_features(features, required_features, lagged_data)
    try:
        prediction = model.predict(X_df)
        return float(prediction[0])
    except Exception as e:
        print(f"[ERROR] Predict failed for {model_name}: {e}")
        return None

# -----------------------------
# Forecast cashflow example
# -----------------------------
def forecast_cashflow(features):
    model_name = "cashflow_gbr.pkl"
    cashflow_data = features.get("monthly_cashflow", {})
    if isinstance(cashflow_data, dict):
        cashflow_dict = cashflow_data
    elif isinstance(cashflow_data, list):
        cashflow_dict = {i: item.get("amount", 0) if isinstance(item, dict) else item
                         for i, item in enumerate(cashflow_data)}
    else:
        cashflow_dict = {}

    df = pd.DataFrame({"date": list(cashflow_dict.keys()), "net_worth": list(cashflow_dict.values())})
    if len(df) < 3:
        return []  # Not enough data for lagged features

    df_lagged = create_lag_features(df, "net_worth", lags=[1, 2])
    return predict_model(model_name, features, lagged_data=df_lagged)

# -----------------------------
# Budget recommendation example
# -----------------------------
def suggest_budget_plan(features):
    return predict_model("budget_gbr.pkl", features)

# -----------------------------
# Full ML insights
# -----------------------------
def get_ml_insights(features, historical_prices=None, goal_amount=None):
    cashflow_pred = forecast_cashflow(features)
    budget_pred = suggest_budget_plan(features)

    return to_json_safe({
        "cashflow_forecast": cashflow_pred,
        "budget_plan": {"monthly_savings_required": budget_pred, "recommendation": "ML model recommendation"}
    })
