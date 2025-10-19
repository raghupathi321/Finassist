import os
import joblib

MODELS_DIR = "models"

def inspect_model(model_path):
    model = joblib.load(model_path)
    # Check if model has feature_names_in_
    if hasattr(model, "feature_names_in_"):
        features = list(model.feature_names_in_)
    else:
        features = "Unknown / not stored in model"
    return features

def main():
    for fname in os.listdir(MODELS_DIR):
        if fname.endswith(".pkl"):
            path = os.path.join(MODELS_DIR, fname)
            features = inspect_model(path)
            print(f"Model: {fname}")
            print(f"Expected features: {features}\n")

if __name__ == "__main__":
    main()

