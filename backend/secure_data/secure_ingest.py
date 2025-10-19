import pandas as pd
from cryptography.fernet import Fernet
import json
import os

# -----------------------------
# 1️⃣ Setup Encryption
# -----------------------------
key_file = "key.key"
if os.path.exists(key_file):
    key = open(key_file, "rb").read()
else:
    key = Fernet.generate_key()
    with open(key_file, "wb") as f:
        f.write(key)
cipher = Fernet(key)

# -----------------------------
# 2️⃣ CSVs & Sensitive Columns
# -----------------------------
csv_files = {
    "loans.csv": ["principal_amount", "interest_rate", "emi_amount"],
    "stocks.csv": ["quantity", "buy_price", "current_price", "profit_loss"],
    "bank.csv": ["amount", "balance_after"],
    "mutual_funds.csv": ["units_purchased", "nav", "current_value"],
    "credit_cards.csv": ["credit_limit", "available_limit", "amount"],
    "assets.csv": ["purchase_value", "current_value"]
}

# -----------------------------
# 3️⃣ Read, Encrypt & Save
# -----------------------------
for file, sensitive_cols in csv_files.items():
    df = pd.read_csv(file)
    for col in sensitive_cols:
        if col in df.columns:
            df[col] = df[col].apply(lambda x: cipher.encrypt(str(x).encode()).decode())
    df.to_csv(f"encrypted_{file}", index=False)
    print(f"[+] Encrypted {file} → encrypted_{file}")

# -----------------------------
# 4️⃣ Feature Extraction
# -----------------------------
features = {}

def decrypt_column(series):
    return series.apply(lambda x: float(cipher.decrypt(x.encode()).decode()))

# Loans
loans_df = pd.read_csv("encrypted_loans.csv")
loans_df["principal_amount"] = decrypt_column(loans_df["principal_amount"])
features["total_loans"] = loans_df["principal_amount"].sum()

# Stocks
stocks_df = pd.read_csv("encrypted_stocks.csv")
stocks_df["current_price"] = decrypt_column(stocks_df["current_price"])
stocks_df["quantity"] = decrypt_column(stocks_df["quantity"])
features["stocks_value"] = (stocks_df["current_price"] * stocks_df["quantity"]).sum()

# Mutual funds
mf_df = pd.read_csv("encrypted_mutual_funds.csv")
mf_df["current_value"] = decrypt_column(mf_df["current_value"])
features["mutual_funds_value"] = mf_df["current_value"].sum()

# Bank
bank_df = pd.read_csv("encrypted_bank.csv")
bank_df["balance_after"] = decrypt_column(bank_df["balance_after"])
features["bank_balance"] = bank_df["balance_after"].sum()

# Assets
assets_df = pd.read_csv("encrypted_assets.csv")
assets_df["current_value"] = decrypt_column(assets_df["current_value"])
features["assets_value"] = assets_df["current_value"].sum()

# Net worth
features["net_worth"] = (
    features["stocks_value"]
    + features["mutual_funds_value"]
    + features["bank_balance"]
    + features["assets_value"]
    - features["total_loans"]
)

# Debt ratio
features["debt_ratio"] = (
    features["total_loans"] / (features["net_worth"] + 1e-6)
)

# Monthly cashflow: bank inflow/outflow
bank_df["amount"] = decrypt_column(bank_df["amount"])
bank_df["month"] = pd.to_datetime(bank_df["txn_date"]).dt.to_period("M")
monthly_bank = bank_df.groupby("month")["amount"].sum()

# Credit cards: expenses are outflow, so subtract
credit_df = pd.read_csv("encrypted_credit_cards.csv")
credit_df["amount"] = decrypt_column(credit_df["amount"])
credit_df["month"] = pd.to_datetime(credit_df["txn_date"]).dt.to_period("M")
monthly_credit = -credit_df.groupby("month")["amount"].sum()  # subtract expenses

# Combine bank + credit card
monthly_cashflow = monthly_bank.add(monthly_credit, fill_value=0)

# Convert Period keys to string and replace NaN with 0
features["monthly_cashflow"] = {str(k): (0 if pd.isna(v) else v) for k, v in monthly_cashflow.items()}

# -----------------------------
# 5️⃣ Encrypt Features for Storage
# -----------------------------
features_encrypted = {
    k: cipher.encrypt(json.dumps(v).encode()).decode() for k, v in features.items()
}

with open("features.json", "w") as f:
    json.dump(features_encrypted, f)

print("[+] Features extracted and encrypted → features.json")

