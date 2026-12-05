
import json
import re

from sentence_transformers import SentenceTransformer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


WEIGHTS = {
    "text": 0.50,
    "skills": 0.30,
    "experience": 0.20
}

# Load pretrained Sentence-BERT model
sbert_model = SentenceTransformer("all-MiniLM-L6-v2")


def parse_skills(skills):
    if not skills:
        return []

    if isinstance(skills, list):
        return [
            str(skill).strip().lower()
            for skill in skills if str(skill).strip()
        ]

    try:
        parsed = json.loads(skills)
        if isinstance(parsed, list):
            return [
                str(skill).strip().lower()
                for skill in parsed if str(skill).strip()
            ]
    except (json.JSONDecodeError, TypeError):
        pass

    return [
        skill.strip().lower()
        for skill in str(skills).split(",")
        if skill.strip()
    ]


def calculate_skill_score(required_skills, candidate_skills):
    required = parse_skills(required_skills)
    candidate = set(parse_skills(candidate_skills))

    if not required:
        return None, [], []

    matched = [s for s in required if s in candidate]
    missing = [s for s in required if s not in candidate]

    score = len(matched) / len(required) * 100

    return round(score, 2), matched, missing


def calculate_experience_score(candidate_experience, job_experience):
    if candidate_experience is None or not job_experience:
        return None

    numbers = re.findall(r"\d+(?:\.\d+)?", str(job_experience))

    if not numbers:
        return None

    minimum = float(numbers[0])
    maximum = float(numbers[1]) if len(numbers) > 1 else minimum

    if minimum <= candidate_experience <= maximum:
        return 100.0

    distance = (
        minimum - candidate_experience
        if candidate_experience < minimum
        else candidate_experience - maximum
    )

    return round(max(0, 100 - distance * 25), 2)


def calculate_match_scores(
    job_description,
    candidates,
    required_skills=None,
    job_experience=None
):
    if not job_description or not job_description.strip():
        raise ValueError("Job description cannot be empty")

    if not candidates:
        return []

    valid_candidates = [
        candidate for candidate in candidates
        if candidate.get("resume_text")
        and candidate["resume_text"].strip()
    ]

    if not valid_candidates:
        return []

    resume_texts = [
        candidate["resume_text"]
        for candidate in valid_candidates
    ]

    # 1. Data Science: TF-IDF keyword similarity
    documents = [job_description] + resume_texts

    vectorizer = TfidfVectorizer(
        stop_words="english",
        ngram_range=(1, 2),
        max_features=10000
    )

    tfidf_matrix = vectorizer.fit_transform(documents)

    tfidf_scores = cosine_similarity(
        tfidf_matrix[0:1],
        tfidf_matrix[1:]
    ).flatten()

    # 2. AI/ML: Sentence-BERT semantic similarity
    embeddings = sbert_model.encode(
        [job_description] + resume_texts,
        convert_to_tensor=False,
        normalize_embeddings=True
    )

    sbert_scores = cosine_similarity(
        embeddings[0:1],
        embeddings[1:]
    ).flatten()

    results = []

    for candidate, tfidf_similarity, sbert_similarity in zip(
        valid_candidates, tfidf_scores, sbert_scores
    ):
        tfidf_score = round(float(tfidf_similarity) * 100, 2)
        sbert_score = round(float(sbert_similarity) * 100, 2)

        # Combined text relevance
        text_score = round(
            (0.30 * tfidf_score) + (0.70 * sbert_score),
            2
        )

        skill_score, matched, missing = calculate_skill_score(
            required_skills,
            candidate.get("skills")
        )

        experience_score = calculate_experience_score(
            candidate.get("experience_years"),
            job_experience
        )

        components = {
            "text": (text_score, WEIGHTS["text"]),
            "skills": (skill_score, WEIGHTS["skills"]),
            "experience": (
                experience_score,
                WEIGHTS["experience"]
            )
        }

        available = [
            (score, weight)
            for score, weight in components.values()
            if score is not None
        ]

        total_weight = sum(weight for _, weight in available)

        final_score = sum(
            score * weight for score, weight in available
        ) / total_weight

        results.append({
            "candidate_id": candidate.get("id"),
            "full_name": candidate.get("full_name"),
            "text_similarity_score": text_score,
            "tfidf_similarity_score": tfidf_score,
            "sbert_similarity_score": sbert_score,
            "skill_match_score": skill_score,
            "experience_match_score": experience_score,
            "matched_skills": matched,
            "missing_skills": missing,
            "experience_status": (
                "available"
                if experience_score is not None
                else "unavailable"
            ),
            "match_score": round(final_score, 2)
        })

    results.sort(
        key=lambda candidate: candidate["match_score"],
        reverse=True
    )

    return results
