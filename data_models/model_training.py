import pandas as pd
import numpy as np
from prophet import Prophet
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor, GradientBoostingClassifier
from sklearn.linear_model import LinearRegression
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.compose import ColumnTransformer
import joblib
import os

# -----------------------------
# File paths
# -----------------------------
CSV_FILES = {
    "cashflow": "monthly_cashflow.csv",
    "expenses": "expenses.csv",
    "investments": "investments.csv",
    "goals": "goals.csv",
    "budget": "budget.csv"
}

MODELS_DIR = "models"
os.makedirs(MODELS_DIR, exist_ok=True)

# -----------------------------
# 1️⃣ Monthly Cashflow Forecasting
# -----------------------------
df_cashflow = pd.read_csv(CSV_FILES["cashflow"])
df_cashflow["date"] = pd.to_datetime(df_cashflow["date"])
df_cashflow.sort_values("date", inplace=True)

# Prophet model
prophet_df = df_cashflow.rename(columns={"date":"ds", "cashflow":"y"})
prophet_model = Prophet(yearly_seasonality=True, weekly_seasonality=False)
prophet_model.fit(prophet_df)

# GradientBoostingRegressor on lag features
df_cashflow["y_lag1"] = df_cashflow["cashflow"].shift(1)
df_cashflow["y_lag2"] = df_cashflow["cashflow"].shift(2)
df_cashflow.dropna(inplace=True)
X = df_cashflow[["y_lag1","y_lag2"]]
y = df_cashflow["cashflow"]
gbr_model = GradientBoostingRegressor()
gbr_model.fit(X, y)

joblib.dump(prophet_model, os.path.join(MODELS_DIR,"cashflow_prophet.pkl"))
joblib.dump(gbr_model, os.path.join(MODELS_DIR,"cashflow_gbr.pkl"))

# -----------------------------
# 2️⃣ Expenses Prediction
# -----------------------------
df_exp = pd.read_csv(CSV_FILES["expenses"])
df_exp["date"] = pd.to_datetime(df_exp["date"])
df_exp["category"] = df_exp["category"].astype(str)

cat_features = ["category"]
num_features = []

preprocessor = ColumnTransformer(
    transformers=[
        ("cat", OneHotEncoder(handle_unknown="ignore"), cat_features)
    ], remainder="passthrough"
)

X = df_exp[["category"]]
y = df_exp["amount"]

rf_exp_model = Pipeline([
    ("pre", preprocessor),
    ("rf", RandomForestRegressor(n_estimators=150))
])
rf_exp_model.fit(X, y)
joblib.dump(rf_exp_model, os.path.join(MODELS_DIR,"expenses_rf.pkl"))

gbr_exp_model = Pipeline([
    ("pre", preprocessor),
    ("gbr", GradientBoostingRegressor(n_estimators=200))
])
gbr_exp_model.fit(X, y)
joblib.dump(gbr_exp_model, os.path.join(MODELS_DIR,"expenses_gbr.pkl"))

# -----------------------------
# 3️⃣ Investments Prediction
# -----------------------------
df_inv = pd.read_csv(CSV_FILES["investments"])
df_inv["date"] = pd.to_datetime(df_inv["date"])
df_inv["asset_type"] = df_inv["asset_type"].astype(str)

cat_features = ["asset_type"]
num_features = []

preprocessor_inv = ColumnTransformer(
    transformers=[
        ("cat", OneHotEncoder(handle_unknown="ignore"), cat_features)
    ], remainder="passthrough"
)

X = df_inv[["asset_type"]]
y = df_inv["value"]

rf_inv_model = Pipeline([
    ("pre", preprocessor_inv),
    ("rf", RandomForestRegressor(n_estimators=150))
])
rf_inv_model.fit(X, y)
joblib.dump(rf_inv_model, os.path.join(MODELS_DIR,"investments_rf.pkl"))

gbr_inv_model = Pipeline([
    ("pre", preprocessor_inv),
    ("gbr", GradientBoostingRegressor(n_estimators=200))
])
gbr_inv_model.fit(X, y)
joblib.dump(gbr_inv_model, os.path.join(MODELS_DIR,"investments_gbr.pkl"))

# -----------------------------
# 4️⃣ Goal Success Prediction
# -----------------------------
df_goals = pd.read_csv(CSV_FILES["goals"])
df_goals["target_date"] = pd.to_datetime(df_goals["target_date"])
df_goals["goal_name"] = df_goals["goal_name"].astype(str)

# Feature engineering: remaining_amount, months_to_goal
df_goals["remaining_amount"] = df_goals["target_amount"] - df_goals["current_value"]
df_goals["months_to_goal"] = ((df_goals["target_date"] - pd.Timestamp.now()).dt.days // 30).clip(lower=1)
df_goals["success_label"] = (df_goals["remaining_amount"] <= df_goals["current_value"]).astype(int)

cat_features = ["goal_name"]
num_features = ["current_value", "target_amount", "remaining_amount", "months_to_goal"]

preprocessor_goals = ColumnTransformer([
    ("cat", OneHotEncoder(handle_unknown="ignore"), cat_features),
], remainder="passthrough")

X = df_goals[cat_features + num_features]
y = df_goals["success_label"]

gbc_goal_model = Pipeline([
    ("pre", preprocessor_goals),
    ("gbc", GradientBoostingClassifier(n_estimators=200))
])
gbc_goal_model.fit(X, y)
joblib.dump(gbc_goal_model, os.path.join(MODELS_DIR,"goal_gbc.pkl"))

# -----------------------------
# 5️⃣ Budget Recommendation
# -----------------------------
df_budget = pd.read_csv(CSV_FILES["budget"])
df_budget.fillna(0, inplace=True)
num_features = ["income","expenses","savings","investments"]

scaler = StandardScaler()
X = df_budget[num_features]
y = df_budget["savings"]

rf_budget_model = RandomForestRegressor(n_estimators=200)
rf_budget_model.fit(X, y)
joblib.dump(rf_budget_model, os.path.join(MODELS_DIR,"budget_rf.pkl"))

lr_budget_model = LinearRegression()
lr_budget_model.fit(X, y)
joblib.dump(lr_budget_model, os.path.join(MODELS_DIR,"budget_lr.pkl"))

print("✅ All models trained and saved in 'models/' directory!")

