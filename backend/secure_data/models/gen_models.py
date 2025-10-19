import os
import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
import joblib

MODELS_DIR = "models"
os.makedirs(MODELS_DIR, exist_ok=True)

# -----------------------------
# Generate dummy data for goal prediction
# -----------------------------
np.random.seed(42)
goal_data = pd.DataFrame({
    "net_worth": np.random.randint(10000, 1000000, 500),
    "monthly_contribution": np.random.randint(1000, 50000, 500),
    "goal_amount": np.random.randint(50000, 2000000, 500),
    "age": np.random.randint(20, 60, 500),
    "risk_profile": np.random.choice([0,1,2], size=500)  # 0=Conservative,1=Moderate,2=Aggressive
})

# Target: probability of reaching goal (0-1)
goal_data["goal_prob"] = (
    0.3 + 0.4 * (goal_data["net_worth"] / goal_data["goal_amount"])
).clip(lower=0, upper=1)

# Train RandomForestRegressor for goal prediction
goal_model = RandomForestRegressor(n_estimators=100, random_state=42)
goal_model.fit(goal_data[["net_worth", "monthly_contribution", "goal_amount", "age", "risk_profile"]], 
               goal_data["goal_prob"])
joblib.dump(goal_model, os.path.join(MODELS_DIR, "goal_rf.pkl"))
print("✓ goal_rf.pkl saved!")

# -----------------------------
# Generate dummy data for budget recommendation
# -----------------------------
budget_data = pd.DataFrame({
    "income": np.random.randint(20000, 200000, 500),
    "expenses": np.random.randint(10000, 150000, 500),
    "age": np.random.randint(20, 60, 500),
    "risk_profile": np.random.choice([0,1,2], size=500)
})

# Target: suggested monthly savings
budget_data["savings_required"] = (
    (budget_data["income"] - budget_data["expenses"]) * np.random.uniform(0.2, 0.5, 500)
).clip(lower=500)

# Train GradientBoostingRegressor for budget plan
budget_model = GradientBoostingRegressor(n_estimators=200, learning_rate=0.1, max_depth=3, random_state=42)
budget_model.fit(budget_data[["income", "expenses", "age", "risk_profile"]], budget_data["savings_required"])
joblib.dump(budget_model, os.path.join(MODELS_DIR, "budget_gbr.pkl"))
print("✓ budget_gbr.pkl saved!")

