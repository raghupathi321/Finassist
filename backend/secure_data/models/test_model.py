# test_model.py
import sys
import joblib
import pandas as pd
import numpy as np

def add_lag_features(df, value_col="net_worth", n_lags=2):
    """Add lag features for time series models."""
    for lag in range(1, n_lags + 1):
        df[f"y_lag{lag}"] = df[value_col].shift(lag)
    df = df.dropna().reset_index(drop=True)
    return df

def generate_test_data(model_type="cashflow", n_rows=12):
    """Generate sequential realistic test data for the model."""
    np.random.seed(42)
    if model_type == "cashflow":
        net_worth = np.cumsum(np.random.normal(loc=50000, scale=10000, size=n_rows)) + 1e6
        monthly_contribution = np.random.uniform(5000, 100000, n_rows)
        age = np.linspace(25, 36, n_rows).astype(int)
        risk_profile = np.random.randint(0, 2, n_rows)
        df = pd.DataFrame({
            "net_worth": net_worth,
            "monthly_contribution": monthly_contribution,
            "age": age,
            "risk_profile": risk_profile
        })
        df = add_lag_features(df, value_col="net_worth", n_lags=2)
    else:
        df = pd.DataFrame()
    return df

def main():
    if len(sys.argv) < 3:
        print("Usage: python3 test_model.py <model.pkl> <model_type>")
        sys.exit(1)

    model_file = sys.argv[1]
    model_type = sys.argv[2]

    # Load model
    model = joblib.load(model_file)
    print(f"[INFO] Loaded model: {model_file}")

    # Generate sequential test data
    test_df = generate_test_data(model_type=model_type, n_rows=12)
    print(f"[INFO] Generated test data for {model_type}:\n{test_df.head()}")

    # Predict
    try:
        predictions = model.predict(test_df)
        print("[INFO] Predictions:")
        print(predictions)
    except Exception as e:
        print("[ERROR] Prediction failed:", e)

if __name__ == "__main__":
    main()

