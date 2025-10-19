import json
from Crypto.Cipher import AES
from Crypto.Util.Padding import pad
import base64
import os

# Load plaintext
with open("feature_plain.json", "r") as f:
    features = json.load(f)

# Generate AES-256 key (32 bytes)
key = os.urandom(32)
with open("key.key", "wb") as kf:
    kf.write(key)

# Encrypt each feature
features_encrypted = {}
for k, v in features.items():
    cipher = AES.new(key, AES.MODE_CBC)
    raw = json.dumps(v).encode("utf-8")
    ciphertext = cipher.encrypt(pad(raw, AES.block_size))
    # Store Base64(iv + ciphertext)
    features_encrypted[k] = base64.b64encode(cipher.iv + ciphertext).decode()

with open("features.json", "w") as f:
    json.dump(features_encrypted, f, indent=2)

print("Encryption done. Key saved in key.key")

