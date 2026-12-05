
import re


TECHNICAL_SKILLS = [
    "python", "java", "c", "c++", "c#", ".net",
    "javascript", "typescript", "html", "css",
    "react", "angular", "node.js", "fastapi", "flask",
    "django", "sql", "mysql", "postgresql", "mongodb",
    "machine learning", "deep learning", "artificial intelligence",
    "data science", "data analysis", "nlp", "computer vision",
    "tensorflow", "pytorch", "scikit-learn", "pandas", "numpy",
    "opencv", "git", "github", "docker", "aws", "azure",
    "power bi", "tableau", "excel", "linux"
]


def extract_email(text):
    match = re.search(
        r"\b[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}\b",
        text
    )
    return match.group(0) if match else None


def extract_phone(text):
    match = re.search(
        r"(?<!\d)(?:\+91[\s-]?)?[6-9]\d{9}(?!\d)",
        text
    )
    return match.group(0) if match else None


def extract_name(text):
    lines = [line.strip() for line in text.splitlines() if line.strip()]

    for line in lines[:5]:
        if (
            len(line.split()) in range(2, 5)
            and re.fullmatch(r"[A-Za-z]+(?:[ .'-][A-Za-z]+)*", line)
            and line.lower() not in {"resume", "curriculum vitae"}
        ):
            return line

    return None


def extract_skills(text):
    text_lower = text.lower()
    found_skills = []

    for skill in TECHNICAL_SKILLS:
        pattern = r"(?<![a-z0-9])" + re.escape(skill) + r"(?![a-z0-9])"

        if re.search(pattern, text_lower):
            found_skills.append(skill)

    return found_skills



def extract_candidate_info(text):
    return {
        "full_name": extract_name(text),
        "email": extract_email(text),
        "phone": extract_phone(text),
        "skills": extract_skills(text),
        "education": extract_education(text),
        "experience_years": extract_experience(text)
    }


def extract_education(text):
    education_patterns = [
        r"\bB\.?\s*E\.?\b",
        r"\bB\.?\s*Tech\.?\b",
        r"\bBachelor(?:'s)?\s+of\s+Engineering\b",
        r"\bBachelor(?:'s)?\s+of\s+Technology\b",
        r"\bB\.?\s*Sc\.?\b",
        r"\bBachelor(?:'s)?\s+of\s+Science\b",
        r"\bB\.?\s*C\.?\s*A\.?\b",
        r"\bBachelor(?:'s)?\s+of\s+Computer\s+Applications?\b",
        r"\bB\.?\s*B\.?\s*A\.?\b",
        r"\bBachelor(?:'s)?\s+of\s+Business\s+Administration\b",
        r"\bB\.?\s*Com\.?\b",
        r"\bBachelor(?:'s)?\s+of\s+Commerce\b",
        r"\bB\.?\s*A\.?\b",
        r"\bBachelor(?:'s)?\s+of\s+Arts\b",
        r"\bB\.?\s*Pharm\.?\b",
        r"\bBachelor(?:'s)?\s+of\s+Pharmacy\b",
        r"\bM\.?\s*E\.?\b",
        r"\bM\.?\s*Tech\.?\b",
        r"\bMaster(?:'s)?\s+of\s+Engineering\b",
        r"\bMaster(?:'s)?\s+of\s+Technology\b",
        r"\bM\.?\s*Sc\.?\b",
        r"\bMaster(?:'s)?\s+of\s+Science\b",
        r"\bM\.?\s*C\.?\s*A\.?\b",
        r"\bMaster(?:'s)?\s+of\s+Computer\s+Applications?\b",
        r"\bM\.?\s*B\.?\s*A\.?\b",
        r"\bMaster(?:'s)?\s+of\s+Business\s+Administration\b",
        r"\bM\.?\s*A\.?\b",
        r"\bMaster(?:'s)?\s+of\s+Arts\b",
        r"\bM\.?\s*Com\.?\b",
        r"\bMaster(?:'s)?\s+of\s+Commerce\b",
        r"\bPh\.?\s*D\.?\b",
        r"\bDoctor(?:ate)?\s+of\s+Philosophy\b",
        r"\bDiploma\b",
        r"\bPostgraduate\s+Diploma\b",
        r"\bAssociate(?:'s)?\s+Degree\b",
        r"\bHigher\s+Secondary\b",
        r"\bSenior\s+Secondary\b",
        r"\bClass\s+(?:10|12|X|XII)\b",
        r"\bSSLC\b",
        r"\bPUC\b",
        r"\bHSC\b",
        r"\bMBBS\b",
        r"\bBachelor(?:'s)?\s+of\s+Medicine\b"
    ]

    found = []

    for pattern in education_patterns:
        matches = re.findall(pattern, text, re.IGNORECASE)

        for match in matches:
            if match not in found:
                found.append(match)

    return found

def extract_experience(text):
    patterns = [
        r"(\d+(?:\.\d+)?)\s*\+?\s*(years?|yrs?|months?|mos?)\s*(?:of\s+)?(?:[a-z]+\s+){0,4}experience",
        r"experience\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*\+?\s*(years?|yrs?|months?|mos?)",
        r"worked\s+(?:for\s+)?(\d+(?:\.\d+)?)\s*\+?\s*(years?|yrs?|months?|mos?)",
        r"employed\s+(?:for\s+)?(\d+(?:\.\d+)?)\s*\+?\s*(years?|yrs?|months?|mos?)",
        r"(\d+(?:\.\d+)?)\s*\+?\s*(years?|yrs?)\s+(?:of\s+)?(?:work\s+)?(?:professional\s+)?(?:internship\s+)?(?:trainee\s+)?(?:job\s+)?(?:experience|internship|training|employment)",
        r"(\d+(?:\.\d+)?)\s*\+?\s*(years?|yrs?|months?|mos?)\s+(?:of\s+)?(?:intern|internship|trainee|training)"
    ]

    for pattern in patterns:
        match = re.search(pattern, text, re.IGNORECASE)

        if match:
            value = float(match.group(1))
            unit = match.group(2).lower()

            if unit.startswith(("month", "mo")):
                return round(value / 12, 2)

            return value

    return None