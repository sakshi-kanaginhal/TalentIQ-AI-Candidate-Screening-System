
import { useEffect, useMemo, useState } from 'react'

import {
  getJobs,
  getMatchedCandidates,
  getJobApplications,
  updateApplicationStatus,
  compareCandidates,
} from './api'

const statuses = ['Pending', 'Shortlisted', 'Interview', 'Hired', 'Rejected']

function formatScore(value) {
  const score = Number(value)
  return Number.isFinite(score) ? `${score.toFixed(2)}%` : '—'
}

function Applications() {
  const [jobs, setJobs] = useState([])
  const [selectedJob, setSelectedJob] = useState('')
  const [matchedCandidates, setMatchedCandidates] = useState([])
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [selectedCandidates, setSelectedCandidates] = useState([])
  const [comparison, setComparison] = useState([])
  const [comparing, setComparing] = useState(false)

  useEffect(() => {
    loadJobs()
  }, [])

  async function loadJobs() {
    try {
      setError('')
      const data = await getJobs()
      const jobList = Array.isArray(data) ? data : data.jobs || []

      setJobs(jobList)

      if (jobList.length > 0) {
        setSelectedJob(String(jobList[0].id))
      }
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => {
    if (selectedJob) {
      loadJobData(selectedJob)
    } else {
      setMatchedCandidates([])
      setApplications([])
    }
  }, [selectedJob])

  async function loadJobData(jobId) {
    setLoading(true)
    setError('')
    setMessage('')

    try {
      const [matchingData, applicationData] = await Promise.all([
        getMatchedCandidates(jobId),
        getJobApplications(jobId),
      ])

      setMatchedCandidates(matchingData.ranked_candidates || [])
      setApplications(
        Array.isArray(applicationData)
          ? applicationData
          : applicationData.applications || []
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function handleJobChange(event) {
    setSelectedJob(event.target.value)
    setSelectedCandidates([])
    setComparison([])
    setMessage('')
    setError('')
  }

  function handleCandidateSelection(candidateId) {
    setSelectedCandidates((previous) => {
      if (previous.includes(candidateId)) {
        return previous.filter((id) => id !== candidateId)
      }

      if (previous.length >= 5) {
        setError('You can compare a maximum of 5 candidates.')
        return previous
      }

      setError('')
      return [...previous, candidateId]
    })

    setComparison([])
    setMessage('')
  }

  async function handleCompareCandidates() {
    if (selectedCandidates.length < 2) {
      setError('Select at least 2 candidates to compare.')
      return
    }

    setComparing(true)
    setError('')
    setMessage('')
    setComparison([])

    try {
      const data = await compareCandidates(
        Number(selectedJob),
        selectedCandidates
      )

      if (!Array.isArray(data.compared_candidates)) {
        throw new Error('Unexpected comparison API response.')
      }

      setComparison(data.compared_candidates)
      setMessage('Candidate comparison completed successfully.')
    } catch (err) {
      setError(err.message)
    } finally {
      setComparing(false)
    }
  }

  async function handleStatusChange(applicationId, status) {
    setError('')
    setMessage('')

    try {
      await updateApplicationStatus(applicationId, status)
      setMessage('Application status updated successfully.')
      await loadJobData(selectedJob)
    } catch (err) {
      setError(err.message)
    }
  }

  const appliedCandidateIds = useMemo(
    () =>
      new Set(
        applications.map((application) =>
          Number(application.candidate_id)
        )
      ),
    [applications]
  )

  const applicationStats = useMemo(() => ({
    total: applications.length,
    shortlisted: applications.filter(
      (item) => item.status === 'Shortlisted'
    ).length,
    interviews: applications.filter(
      (item) => item.status === 'Interview'
    ).length,
    hired: applications.filter(
      (item) => item.status === 'Hired'
    ).length,
  }), [applications])

  const selectedJobDetails = jobs.find(
    (job) => String(job.id) === selectedJob
  )

  return (
    <div className="talent-applications-page">

      {/* PAGE HEADING */}
      <div className="applications-page-heading">
        <div>
          <span className="applications-eyebrow">RECRUITMENT WORKSPACE</span>
          <h1>Applications & Matching</h1>
          <p>
            Discover AI-ranked candidates, compare profiles and manage
            your recruitment pipeline.
          </p>
        </div>

        <div className="applications-heading-badge">
          <span className="applications-live-dot" />
          AI matching enabled
        </div>
      </div>

      {/* JOB SELECTOR */}
      <section className="premium-application-job-selector">
        <div className="job-selector-copy">
          <span className="application-section-kicker">CURRENT POSITION</span>
          <h2>{selectedJobDetails?.title || 'Select a job'}</h2>
          <p>
            Choose a job to view its candidate matches and applications.
          </p>
        </div>

        <div className="job-selector-control">
          <label htmlFor="application-job-select">Select job</label>
          <select
            id="application-job-select"
            value={selectedJob}
            onChange={handleJobChange}
          >
            <option value="">Select a job</option>
            {jobs.map((job) => (
              <option key={job.id} value={job.id}>
                {job.title}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* ALERTS */}
      {error && (
        <div className="application-alert application-alert-error">
          <span>!</span>
          {error}
        </div>
      )}

      {message && (
        <div className="application-alert application-alert-success">
          <span>✓</span>
          {message}
        </div>
      )}

      {!selectedJob && (
        <section className="application-empty-state">
          <div className="application-empty-icon">＋</div>
          <h3>No job selected</h3>
          <p>Create a job first to view matching candidates and applications.</p>
        </section>
      )}

      {selectedJob && (
        <>
          {/* APPLICATION OVERVIEW */}
          <section className="application-overview-grid">
            <article className="application-overview-card">
              <div className="application-overview-icon overview-blue">◎</div>
              <div>
                <span>Total applications</span>
                <strong>{applicationStats.total}</strong>
              </div>
            </article>

            <article className="application-overview-card">
              <div className="application-overview-icon overview-purple">✦</div>
              <div>
                <span>AI-matched profiles</span>
                <strong>{matchedCandidates.length}</strong>
              </div>
            </article>

            <article className="application-overview-card">
              <div className="application-overview-icon overview-orange">↗</div>
              <div>
                <span>Shortlisted</span>
                <strong>{applicationStats.shortlisted}</strong>
              </div>
            </article>

            <article className="application-overview-card">
              <div className="application-overview-icon overview-green">✓</div>
              <div>
                <span>Hired</span>
                <strong>{applicationStats.hired}</strong>
              </div>
            </article>
          </section>

          {/* AI RANKED CANDIDATES */}
          <section className="application-content-section">
            <div className="application-section-heading">
              <div>
                <span className="application-section-kicker">INTELLIGENT SCREENING</span>
                <h2>AI-ranked candidates</h2>
                <p>
                  Candidate ranking based on text similarity, skills and experience.
                </p>
              </div>

              <span className="application-count-badge">
                {matchedCandidates.length} profiles
              </span>
            </div>

            {loading ? (
              <div className="application-empty-state">
                <p>Loading candidate matches...</p>
              </div>
            ) : matchedCandidates.length === 0 ? (
              <div className="application-empty-state">
                <div className="application-empty-icon">⌕</div>
                <h3>No matching profiles found</h3>
                <p>Upload candidate resumes to generate AI-based matches.</p>
              </div>
            ) : (
              <div className="premium-application-candidate-grid">
                {matchedCandidates.map((candidate, index) => {
                  const candidateId = Number(candidate.candidate_id)
                  const alreadyApplied = appliedCandidateIds.has(candidateId)
                  const isSelected = selectedCandidates.includes(candidateId)

                  return (
                    <article
                      className={`premium-application-candidate-card ${isSelected ? 'candidate-is-selected' : ''}`}
                      key={candidateId}
                    >
                      <div className="application-candidate-topline">
                        <span className="application-rank-label">
                          RANK #{index + 1}
                        </span>

                        <span className={`application-applied-tag ${alreadyApplied ? 'is-applied' : 'not-applied'}`}>
                          {alreadyApplied ? 'Applied' : 'Not applied'}
                        </span>
                      </div>

                      <div className="application-candidate-identity">
                        <div className="application-candidate-avatar">
                          {candidate.full_name?.charAt(0).toUpperCase() || 'C'}
                        </div>

                        <div>
                          <h3>{candidate.full_name || 'Unnamed candidate'}</h3>
                          <span>Candidate ID: {candidateId}</span>
                        </div>
                      </div>

                      <div className="application-match-panel">
                        <div>
                          <span>AI match score</span>
                          <strong>{formatScore(candidate.match_score)}</strong>
                        </div>
                        <div className="application-match-track">
                          <div
                            style={{
                              width: `${Math.min(100, Math.max(0, Number(candidate.match_score) || 0))}%`,
                            }}
                          />
                        </div>
                      </div>

                      <div className="application-score-details">
                        <div>
                          <span>TF-IDF similarity</span>
                          <strong>{formatScore(candidate.tfidf_similarity_score)}</strong>
                        </div>
                        <div>
                          <span>SBERT similarity</span>
                          <strong>{formatScore(candidate.sbert_similarity_score)}</strong>
                        </div>
                      </div>

                      <div className="application-skills-block">
                        <span className="application-detail-label">MATCHED SKILLS</span>
                        <div className="application-skill-chips">
                          {(candidate.matched_skills || []).length > 0
                            ? candidate.matched_skills.map((skill) => (
                                <span className="matched-skill-chip" key={skill}>
                                  {skill}
                                </span>
                              ))
                            : <span className="application-muted">None identified</span>}
                        </div>
                      </div>

                      <div className="application-skills-block missing-skills-block">
                        <span className="application-detail-label">SKILL GAPS</span>
                        <div className="application-skill-chips">
                          {(candidate.missing_skills || []).length > 0
                            ? candidate.missing_skills.map((skill) => (
                                <span className="missing-skill-chip" key={skill}>
                                  {skill}
                                </span>
                              ))
                            : <span className="application-muted">No identified gaps</span>}
                        </div>
                      </div>

                      <label className="premium-comparison-select">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleCandidateSelection(candidateId)}
                        />
                        <span>Select for comparison</span>
                      </label>
                    </article>
                  )
                })}
              </div>
            )}

            {/* COMPARE ACTION */}
            <div className="premium-comparison-toolbar">
              <div>
                <strong>{selectedCandidates.length} of 5 selected</strong>
                <span>Select 2–5 candidates to compare their profiles.</span>
              </div>

              <button
                className="premium-compare-button"
                onClick={handleCompareCandidates}
                disabled={comparing || selectedCandidates.length < 2}
              >
                {comparing ? 'Comparing profiles...' : 'Compare candidates →'}
              </button>
            </div>

            {/* COMPARISON RESULTS */}
            {comparison.length > 0 && (
              <div className="premium-comparison-results">
                <div className="application-section-heading comparison-heading">
                  <div>
                    <span className="application-section-kicker">SIDE-BY-SIDE REVIEW</span>
                    <h2>Candidate comparison</h2>
                    <p>Review the selected candidates across key criteria.</p>
                  </div>
                </div>

                <div className="premium-application-table-wrapper">
                  <table className="premium-application-table">
                    <thead>
                      <tr>
                        <th>Criteria</th>
                        {comparison.map((candidate) => (
                          <th key={candidate.candidate_id}>
                            {candidate.full_name}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {[
                        ['AI Match Score', (c) => formatScore(c.match_score)],
                        ['Text Similarity', (c) => formatScore(c.text_similarity_score)],
                        ['Skill Match', (c) => formatScore(c.skill_match_score)],
                        ['TF-IDF Similarity', (c) => formatScore(c.tfidf_similarity_score)],
                        ['SBERT Similarity', (c) => formatScore(c.sbert_similarity_score)],
                        ['Experience Match', (c) => c.experience_match_score ?? 'Unavailable'],
                        ['Matched Skills', (c) => (c.matched_skills || []).join(', ') || 'None'],
                        ['Missing Skills', (c) => (c.missing_skills || []).join(', ') || 'None'],
                        ['Education', (c) => (c.education || []).join(', ') || 'Not available'],
                        ['Application Status', (c) => c.application_status || 'Not applied'],
                      ].map(([label, getValue]) => (
                        <tr key={label}>
                          <td>{label}</td>
                          {comparison.map((candidate) => (
                            <td key={candidate.candidate_id}>
                              {getValue(candidate)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>

          {/* APPLICATION TRACKING */}
          <section className="application-content-section tracking-section">
            <div className="application-section-heading">
              <div>
                <span className="application-section-kicker">RECRUITMENT PIPELINE</span>
                <h2>Application tracking</h2>
                <p>Monitor applicant progress and update recruitment status.</p>
              </div>

              <span className="application-count-badge">
                {applications.length} applications
              </span>
            </div>

            {loading ? (
              <div className="application-empty-state">
                <p>Loading applications...</p>
              </div>
            ) : applications.length === 0 ? (
              <div className="application-empty-state">
                <div className="application-empty-icon">▤</div>
                <h3>No applications yet</h3>
                <p>Applications submitted for this job will appear here.</p>
              </div>
            ) : (
              <div className="premium-application-table-wrapper">
                <table className="premium-application-table">
                  <thead>
                    <tr>
                      <th>Candidate</th>
                      <th>Match score</th>
                      <th>Skill gaps</th>
                      <th>Application status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {applications.map((application) => (
                      <tr key={application.application_id}>
                        <td>
                          <div className="tracking-candidate-name">
                            <span className="tracking-avatar">
                              {application.candidate_name?.charAt(0).toUpperCase() || 'C'}
                            </span>
                            <strong>{application.candidate_name}</strong>
                          </div>
                        </td>

                        <td>
                          <span className="tracking-match-score">
                            {formatScore(application.match_score)}
                          </span>
                        </td>

                        <td>
                          <div className="tracking-skill-gaps">
                            {(application.skill_gaps || []).join(', ') || 'None'}
                          </div>
                        </td>

                        <td>
                          <select
                            className={`application-status-select status-${String(application.status || 'pending').toLowerCase()}`}
                            value={application.status}
                            onChange={(event) =>
                              handleStatusChange(
                                application.application_id,
                                event.target.value
                              )
                            }
                          >
                            {statuses.map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}

export default Applications
