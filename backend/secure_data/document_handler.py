# secure_data/document_handler.py

import fitz  # PyMuPDF
import os
import json

DOCUMENTS_DIR = "uploaded_docs"

if not os.path.exists(DOCUMENTS_DIR):
    os.makedirs(DOCUMENTS_DIR)

# Store parsed content in memory
parsed_docs = {}

def save_document(file_path, file_bytes):
    full_path = os.path.join(DOCUMENTS_DIR, file_path)
    with open(full_path, "wb") as f:
        f.write(file_bytes)
    return full_path

def parse_pdf(file_path):
    doc = fitz.open(file_path)
    text = ""
    for page in doc:
        text += page.get_text()
    return text

def add_document(doc_name, file_bytes):
    path = save_document(doc_name, file_bytes)
    content = parse_pdf(path)
    parsed_docs[doc_name] = content
    return content

def get_doc_content(doc_name):
    return parsed_docs.get(doc_name, "")

