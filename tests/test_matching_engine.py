from app.services.matching_engine import calculate_match_scores


def test_candidate_matching():

    job_description = """
    Python developer with machine learning,
    SQL, data analysis and Flask experience.
    """

    required_skills = "Python, Machine Learning, SQL, TensorFlow"

    candidates = [
        {
            "id": 1,
            "full_name": "Arjun",
            "resume_text": """
            Python developer skilled in machine learning,
            SQL, data analysis and Flask development.
            """,
            "skills": '["python", "machine learning", "sql", "flask"]',
            "experience_years": None
        },
        {
            "id": 2,
            "full_name": "Rahul",
            "resume_text": """
            Graphic designer experienced in Photoshop,
            illustration and visual design.
            """,
            "skills": '["photoshop", "illustration"]',
            "experience_years": 1
        },
        {
            "id": 3,
            "full_name": "Priya",
            "resume_text": """
            Python programmer with SQL and data analysis
            knowledge.
            """,
            "skills": '["python", "sql", "machine learning"]',
            "experience_years": 2
        }
    ]

    results = calculate_match_scores(
        job_description=job_description,
        candidates=candidates,
        required_skills=required_skills,
        job_experience="0-2 years"
    )

    print("\nHybrid Candidate Matching Results:")

    for candidate in results:
        print(candidate)

    # Check all candidates are ranked
    assert len(results) == 3

    # Check scores are within 0–100
    for candidate in results:
        assert 0 <= candidate["match_score"] <= 100

    # Check descending ranking
    scores = [c["match_score"] for c in results]
    assert scores == sorted(scores, reverse=True)

    # Check Arjun's skill matching
    arjun = next(c for c in results if c["candidate_id"] == 1)

    assert arjun["skill_match_score"] == 75.0
    assert "python" in arjun["matched_skills"]
    assert "tensorflow" in arjun["missing_skills"]

    # Check missing experience is handled
    assert arjun["experience_match_score"] is None
    assert arjun["experience_status"] == "unavailable"

    # Check Priya's experience compatibility
    priya = next(c for c in results if c["candidate_id"] == 3)

    assert priya["experience_match_score"] == 100.0
    assert priya["experience_status"] == "available"

    # Check unrelated candidate ranks last
    assert results[-1]["candidate_id"] == 2

    print("\nAll hybrid matching tests passed!")


if __name__ == "__main__":
    test_candidate_matching()