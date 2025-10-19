import pandas as pd
import numpy as np

# -----------------------------
# 1️⃣ monthly_cashflow.csv (1000 rows)
# -----------------------------
dates = pd.date_range(start="2020-01-01", periods=1000, freq="M")
cashflow = np.random.normal(loc=50000, scale=10000, size=len(dates))

df_cashflow = pd.DataFrame({
    "date": dates,
    "cashflow": np.round(cashflow, 2)
})
df_cashflow.to_csv("monthly_cashflow.csv", index=False)

# -----------------------------
# 2️⃣ expenses.csv (1000 rows)
# -----------------------------
categories = ["rent", "groceries", "utilities", "entertainment", "transport", "healthcare"]
data_expenses = []
for i, date in enumerate(dates):
    cat = categories[i % len(categories)]  # rotate categories
    amt = np.random.normal(loc=5000 if cat!="rent" else 20000, scale=2000)
    data_expenses.append([date, cat, round(max(amt,0),2)])

df_expenses = pd.DataFrame(data_expenses, columns=["date","category","amount"])
df_expenses.to_csv("expenses.csv", index=False)

# -----------------------------
# 3️⃣ investments.csv (1000 rows)
# -----------------------------
assets = ["equity", "bonds", "mutual_funds", "crypto"]
data_investments = []
for i, date in enumerate(dates):
    asset = assets[i % len(assets)]  # rotate assets
    val = np.random.normal(loc=100000 if asset=="equity" else 50000, scale=20000)
    data_investments.append([date, asset, round(max(val,0),2)])

df_investments = pd.DataFrame(data_investments, columns=["date","asset_type","value"])
df_investments.to_csv("investments.csv", index=False)

# -----------------------------
# 4️⃣ goals.csv (1000 rows)
# -----------------------------
goal_names = ["retirement", "vacation", "buy_house", "education"]
data_goals = []
for i in range(1000):
    name = goal_names[i % len(goal_names)]
    current = np.random.randint(50000, 500000)
    target = current + np.random.randint(100000, 2000000)
    target_date = pd.Timestamp("2035-12-31")
    data_goals.append([name, target, current, target_date])

df_goals = pd.DataFrame(data_goals, columns=["goal_name","target_amount","current_value","target_date"])
df_goals.to_csv("goals.csv", index=False)

# -----------------------------
# 5️⃣ budget.csv (1000 rows)
# -----------------------------
savings = np.random.normal(loc=15000, scale=5000, size=len(dates))
investments_budget = np.random.normal(loc=10000, scale=5000, size=len(dates))
income = np.random.normal(loc=50000, scale=10000, size=len(dates))
expenses_budget = income - savings - investments_budget

df_budget = pd.DataFrame({
    "month": dates,
    "income": np.round(income,2),
    "expenses": np.round(expenses_budget,2),
    "savings": np.round(savings,2),
    "investments": np.round(investments_budget,2)
})
df_budget.to_csv("budget.csv", index=False)

print("✅ All 5 CSV files generated with 1000+ rows each!")

