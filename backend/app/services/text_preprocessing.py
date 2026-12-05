import re
import html
import unicodedata


def clean_resume_text(text):
    if not isinstance(text, str):
        return ""

    # Normalize Unicode characters
    text = unicodedata.normalize("NFKC", text)

    # Decode HTML entities
    text = html.unescape(text)

    # Remove HTML tags
    text = re.sub(r"<[^>]+>", " ", text)

    # Remove URLs
    text = re.sub(r"https?://\S+|www\.\S+", " ", text)

    # Remove email addresses
    text = re.sub(
        r"\b[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}\b",
        " ",
        text
    )

    # Convert to lowercase
    text = text.lower()

    # Preserve technical terms such as C++, C#, and .NET
    text = re.sub(r"[^a-z0-9+#./-]+", " ", text)

    # Remove extra whitespace
    text = re.sub(r"\s+", " ", text).strip()

    return text


def preprocess_resume(text):
    """Prepare extracted resume text for AI matching."""

    cleaned_text = clean_resume_text(text)

    if not cleaned_text:
        return ""

    # Remove repeated punctuation
    cleaned_text = re.sub(r"([.,!?])\1+", r"\1", cleaned_text)

    # Normalize spaces around punctuation
    cleaned_text = re.sub(r"\s+([.,!?])", r"\1", cleaned_text)

    return cleaned_text
