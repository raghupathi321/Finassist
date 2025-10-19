import os
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.metrics import mean_absolute_error, r2_score
import pickle

# -----------------------------
# Setup
# -----------------------------
os.makedirs("models", exist_ok=True)

# Helper to load CSV safely
def load_csv_safely(path):
    if os.path.exists(path):
        return pd.read_csv(path)
    else:
        print(f"[WARN] {path} not found. Skipping.")
        return pd.DataFrame()

# -----------------------------
# Load Data
# -----------------------------
cashflow_df = load_csv_safely("monthly_cashflow.csv")
budget_df = load_csv_safely("budget.csv")
goals_df = load_csv_safely("goals.csv")
expenses_df = load_csv_safely("expenses.csv")
investments_df = load_csv_safely("investments.csv")

# -----------------------------
# 1️⃣ Goal Prediction Model (goal_rf.pkl)
# -----------------------------
# If goals.csv has goal amount, timeline, achieved flag, etc.
if not goals_df.empty:
    # Try to infer numeric features
    goal_features = goals_df.select_dtypes(include=[np.number]).fillna(0)
    if "achieved" in goals_df.columns:
        y_goal = goals_df["achieved"].astype(int)
    elif "goal_success" in goals_df.columns:
        y_goal = goals_df["goal_success"]
    else:
        y_goal = goal_features.iloc[:, -1]  # use last numeric col as target
    X_goal = goal_features.drop(columns=[y_goal.name], errors="ignore")

    # Split and train
    X_train, X_test, y_train, y_test = train_test_split(X_goal, y_goal, test_size=0.2, random_state=42)
    goal_model = RandomForestRegressor(n_estimators=200, random_state=42)
    goal_model.fit(X_train, y_train)

    # Evaluate
    preds = goal_model.predict(X_test)
    print("\n[Goal_RF] Metrics:")
    print("MAE:", mean_absolute_error(y_test, preds))
    print("R²:", r2_score(y_test, preds))

    # Save model
    with open("models/goal_rf.pkl", "wb") as f:
        pickle.dump(goal_model, f)
    print("✅ Saved models/goal_rf.pkl")
else:
    print("[WARN] goals.csv is empty — skipping goal model creation.")

# -----------------------------
# 2️⃣ Budget Forecast Model (budget_gbr.pkl)
# -----------------------------
# Combine monthly cashflow + budget + expenses if available
frames = [df for df in [cashflow_df, budget_df, expenses_df] if not df.empty]
if frames:
    budget_data = pd.concat(frames, axis=1).select_dtypes(include=[np.number]).fillna(0)

    # Assume last column as target if not defined
    y_budget = budget_data.iloc[:, -1]
    X_budget = budget_data.iloc[:, :-1]

    X_train, X_test, y_train, y_test = train_test_split(X_budget, y_budget, test_size=0.2, random_state=42)
    budget_model = GradientBoostingRegressor(n_estimators=300, learning_rate=0.05, max_depth=4, random_state=42)
    budget_model.fit(X_train, y_train)

    preds = budget_model.predict(X_test)
    print("\n[Budget_GBR] Metrics:")
    print("MAE:", mean_absolute_error(y_test, preds))
    print("R²:", r2_score(y_test, preds))

    with open("models/budget_gbr.pkl", "wb") as f:
        pickle.dump(budget_model, f)
    print("✅ Saved models/budget_gbr.pkl")
else:
    print("[WARN] Not enough data to train budget model.")

# -----------------------------
# Summary
# -----------------------------
print("\n✅ Training complete! Models saved inside /models folder.")

