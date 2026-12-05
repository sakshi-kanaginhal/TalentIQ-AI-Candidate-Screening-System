
from io import BytesIO
from pathlib import Path

import pymupdf
from docx import Document


def extract_pdf_text(file_bytes: bytes) -> str:
    """Extract text from a PDF resume."""
    text_parts = []

    with pymupdf.open(stream=file_bytes, filetype="pdf") as pdf:
        for page in pdf:
            text_parts.append(page.get_text())

    return "\n".join(text_parts).strip()


def extract_docx_text(file_bytes: bytes) -> str:
    """Extract text from a DOCX resume."""
    document = Document(BytesIO(file_bytes))

    paragraphs = [
        paragraph.text.strip()
        for paragraph in document.paragraphs
        if paragraph.text.strip()
    ]

    return "\n".join(paragraphs)


def extract_resume_text(file_bytes: bytes, filename: str) -> str:
    """Extract text based on the uploaded resume's file extension."""
    extension = Path(filename).suffix.lower()

    if extension == ".pdf":
        text = extract_pdf_text(file_bytes)
    elif extension == ".docx":
        text = extract_docx_text(file_bytes)
    else:
        raise ValueError("Unsupported file format. Upload PDF or DOCX.")

    if not text.strip():
        raise ValueError(
            "No readable text found. The resume may be scanned or empty."
        )

    return text
