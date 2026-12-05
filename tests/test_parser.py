
from pathlib import Path

from app.services.resume_parser import extract_resume_text


def test_pdf_resume_parser():
    file_path = Path(
        "dataset/kaggle_resume_dataset/data/APPAREL/41586420.pdf"
    )

    file_bytes = file_path.read_bytes()

    text = extract_resume_text(
        file_bytes,
        file_path.name
    )

    assert isinstance(text, str)
    assert len(text.strip()) > 0

    print("PDF resume extraction successful!")
    print("Extracted characters:", len(text))


if __name__ == "__main__":
    test_pdf_resume_parser()
