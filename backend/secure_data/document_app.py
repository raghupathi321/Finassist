import os
import json
from flask import Flask, request, jsonify
from flask_cors import CORS
from werkzeug.utils import secure_filename
from docx import Document
import PyPDF2
from langchain.schema import HumanMessage
from langchain_google_genai import ChatGoogleGenerativeAI

# -----------------------------
# Config
# -----------------------------
UPLOAD_FOLDER = "./uploaded_docs"
ALLOWED_EXTENSIONS = {"pdf", "docx", "txt"}
PERSIST_FILE = "uploaded_docs.json"

os.makedirs(UPLOAD_FOLDER, exist_ok=True)

app = Flask(__name__)
CORS(app)

uploaded_docs = {}  # filename -> parsed text


# -----------------------------
# Persistence Helpers
# -----------------------------
def save_uploaded_docs():
    """Save uploaded documents and their text to disk."""
    try:
        with open(PERSIST_FILE, "w", encoding="utf-8") as f:
            json.dump(uploaded_docs, f, ensure_ascii=False, indent=2)
    except Exception as e:
        print(f"⚠️ Failed to save uploaded_docs: {e}")


def load_uploaded_docs():
    """Load previously uploaded documents from disk."""
    global uploaded_docs
    if os.path.exists(PERSIST_FILE):
        try:
            with open(PERSIST_FILE, "r", encoding="utf-8") as f:
                uploaded_docs.update(json.load(f))
            print(f"✅ Loaded {len(uploaded_docs)} documents from persistence.")
        except Exception as e:
            print(f"⚠️ Failed to load uploaded_docs: {e}")


# Load documents on startup
load_uploaded_docs()


# -----------------------------
# File Parsing Helpers
# -----------------------------
def allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


def parse_docx(file_path):
    doc = Document(file_path)
    return "\n".join([para.text for para in doc.paragraphs if para.text.strip() != ""])


def parse_pdf(file_path):
    text = ""
    with open(file_path, "rb") as f:
        reader = PyPDF2.PdfReader(f)
        for page in reader.pages:
            if page.extract_text():
                text += page.extract_text() + "\n"
    return text


def parse_txt(file_path):
    with open(file_path, "r", encoding="utf-8") as f:
        return f.read()


def parse_file(file_path):
    ext = file_path.rsplit(".", 1)[1].lower()
    if ext == "pdf":
        return parse_pdf(file_path)
    elif ext == "docx":
        return parse_docx(file_path)
    elif ext == "txt":
        return parse_txt(file_path)
    return ""


# -----------------------------
# Routes
# -----------------------------
@app.route("/document/upload", methods=["POST"])
def upload_document():
    if "file" not in request.files:
        return jsonify({"error": "No file part"}), 400

    file = request.files["file"]
    if file.filename == "":
        return jsonify({"error": "No selected file"}), 400

    if file and allowed_file(file.filename):
        filename = secure_filename(file.filename)
        path = os.path.join(UPLOAD_FOLDER, filename)
        file.save(path)

        try:
            text = parse_file(path)
            uploaded_docs[filename] = text
            save_uploaded_docs()
        except Exception as e:
            return jsonify({"error": f"Failed to parse document: {e}"}), 500

        return jsonify({
            "message": f"✅ Document '{filename}' uploaded successfully.",
            "file_name": filename
        })
    else:
        return jsonify({"error": "File type not allowed"}), 400


@app.route("/document/ask", methods=["POST"])
def ask_document():
    data = request.get_json()
    print("🟢 Received data:", data)
    print("📂 Available docs:", list(uploaded_docs.keys()))

    question = data.get("question")
    file_name = data.get("file_name")

    if not question:
        return jsonify({"error": "Question missing"}), 400

    # Fallback if file_name missing or invalid
    if not file_name or file_name not in uploaded_docs:
        if uploaded_docs:
            file_name = list(uploaded_docs.keys())[-1]  # fallback to latest file
            print(f"⚠️ file_name not provided — using fallback: {file_name}")
        else:
            return jsonify({"error": "No documents available. Please upload one first."}), 400

    doc_text = uploaded_docs[file_name]

    try:
        llm = ChatGoogleGenerativeAI(
            model="gemini-2.0-flash",
            google_api_key=os.getenv("GOOGLE_API_KEY")
        )

        prompt = f"Answer the question based on the following document:\n\n{doc_text}\n\nQuestion: {question}"
        messages = [HumanMessage(content=prompt)]
        result = llm(messages)
        answer = result.content if hasattr(result, "content") else str(result)

        return jsonify({
            "file_used": file_name,
            "answer": answer
        })

    except Exception as e:
        return jsonify({"error": f"LLM processing failed: {str(e)}"}), 500


# -----------------------------
# Run only if standalone
# -----------------------------
if __name__ == "__main__":
    app.run(port=8002, debug=True)
