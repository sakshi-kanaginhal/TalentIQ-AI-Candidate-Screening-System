import pandas as pd
from pathlib import Path

from app.services.text_preprocessing import clean_resume_text


# Project paths
PROJECT_ROOT = Path(__file__).resolve().parent.parent

INPUT_FILE = (
    PROJECT_ROOT /
    "dataset/kaggle_resume_dataset/Resume.csv"
)

OUTPUT_DIR = PROJECT_ROOT / "dataset/processed"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

OUTPUT_FILE = OUTPUT_DIR / "processed_resumes.csv"


# Load original dataset
df = pd.read_csv(INPUT_FILE)

print("Original records:", len(df))

# Select required columns
df = df[["ID", "Resume_str", "Category"]].copy()

# Clean resume text
df["Resume_clean"] = df["Resume_str"].apply(clean_resume_text)

# Calculate word count
df["Word_count"] = df["Resume_clean"].apply(
    lambda text: len(text.split())
)

# Remove empty resumes
processed_df = df[
    df["Word_count"] > 0
][["ID", "Category", "Resume_clean", "Word_count"]].copy()

# Save processed dataset
processed_df.to_csv(OUTPUT_FILE, index=False)

print("\nPreprocessing completed!")
print("Original records:", len(df))
print("Usable records:", len(processed_df))
print("Excluded empty resumes:", (df["Word_count"] == 0).sum())
print("Categories:", processed_df["Category"].nunique())
print("Output:", OUTPUT_FILE)