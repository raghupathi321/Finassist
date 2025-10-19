from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
import PyPDF2
import docx

app = FastAPI()

# Allow frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Store uploaded document texts in memory
DOCUMENT_TEXTS = []

# -----------------------------
# File Parsing Functions
# -----------------------------
def parse_pdf(file) -> str:
    reader = PyPDF2.PdfReader(file)
    text = ""
    for page in reader.pages:
        text += page.extract_text() + "\n"
    return text

def parse_docx(file) -> str:
    doc = docx.Document(file)
    return "\n".join([para.text for para in doc.paragraphs])

def parse_txt(file) -> str:
    return file.read().decode("utf-8")

def parse_file(file: UploadFile) -> str:
    ext = file.filename.split(".")[-1].lower()
    if ext == "pdf":
        return parse_pdf(file.file)
    elif ext == "docx":
        return parse_docx(file.file)
    elif ext == "txt":
        return parse_txt(file.file)
    else:
        raise ValueError("Unsupported file type")

# -----------------------------
# Upload Endpoint
# -----------------------------
@app.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    try:
        text = parse_file(file)
        DOCUMENT_TEXTS.append(text)
        return {"message": f"Document '{file.filename}' uploaded successfully."}
    except Exception as e:
        return {"error": str(e)}

