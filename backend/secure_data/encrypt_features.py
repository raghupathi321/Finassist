from cryptography.fernet import Fernet
import json

# -----------------------------
# Load encryption key
# -----------------------------
key_file = "key.key"
try:
    with open(key_file, "rb") as f:
        key = f.read()
except FileNotFoundError:
    raise FileNotFoundError("❌ key.key not found in current folder.")

cipher = Fernet(key)

# -----------------------------
# Load decrypted JSON
# -----------------------------
input_file = "decrypted_features.json"
output_file = "features.json"

try:
    with open(input_file, "r") as f:
        data = json.load(f)
except FileNotFoundError:
    raise FileNotFoundError("❌ decrypted_features.json not found in current folder.")
except json.JSONDecodeError:
    raise ValueError("❌ The JSON file is not properly formatted.")

# -----------------------------
# Encrypt and save
# -----------------------------
# Convert dict → bytes
json_data = json.dumps(data, indent=4).encode()

# Encrypt using key
encrypted_data = cipher.encrypt(json_data)

# Save as features.json
with open(output_file, "wb") as f:
    f.write(encrypted_data)

print("✅ Encryption complete!")
print(f"🔒 Output file: {output_file}")
print(f"🗝️  Key used: {key_file}")

