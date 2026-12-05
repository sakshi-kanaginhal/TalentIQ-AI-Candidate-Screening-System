
import { useEffect, useMemo, useState } from 'react'
import { getCandidates, getCandidate } from './api'

function Candidates() {
  const [candidates, setCandidates] = useState([])
  const [selectedCandidate, setSelectedCandidate] = useState(null)

  const [filters, setFilters] = useState({
    search: '',
    skill: '',
    education: '',
    min_experience: '',
    max_experience: '',
  })

  const [loading, setLoading] = useState(true)
  const [profileLoading, setProfileLoading] = useState(false)
  const [error, setError] = useState('')

  async function loadCandidates(activeFilters = filters) {
    setLoading(true)
    setError('')

    try {
      const data = await getCandidates(activeFilters)
      setCandidates(Array.isArray(data) ? data : data.candidates || [])
    } catch (err) {
      setError(err.message || 'Unable to load candidates.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCandidates()
  }, [])

  const totalSkills = useMemo(() => {
    const skills = candidates.flatMap((candidate) => candidate.skills || [])
    return new Set(skills.map((skill) => String(skill).toLowerCase())).size
  }, [candidates])

  function handleChange(event) {
    setFilters((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }))
  }

  function handleSearch(event) {
    event.preventDefault()
    setSelectedCandidate(null)
    loadCandidates(filters)
  }

  function clearFilters() {
    const emptyFilters = {
      search: '',
      skill: '',
      education: '',
      min_experience: '',
      max_experience: '',
    }

    setFilters(emptyFilters)
    setSelectedCandidate(null)
    loadCandidates(emptyFilters)
  }

  async function viewCandidate(candidateId) {
    setError('')
    setProfileLoading(true)

    try {
      const data = await getCandidate(candidateId)
      setSelectedCandidate(data)
    } catch (err) {
      setError(err.message || 'Unable to load candidate profile.')
    } finally {
      setProfileLoading(false)
    }
  }

  return (
    <div className="candidates-container talent-candidates-page">

      <div className="page-heading candidates-page-heading">
        <div>
          <span className="page-eyebrow">TALENT ACQUISITION</span>
          <h2>Candidate Directory</h2>
          <p>Discover, search and review candidates in your talent pool.</p>
        </div>

        <button
          type="button"
          className="refresh-button"
          onClick={() => loadCandidates()}
          disabled={loading}
        >
          ↻ {loading ? 'Loading...' : 'Refresh'}
        </button>
      </div>

      <div className="candidate-overview-grid">
        <div className="panel candidate-overview-card">
          <span className="candidate-overview-icon">♙</span>
          <div>
            <span>Total candidates</span>
            <strong>{candidates.length}</strong>
          </div>
        </div>

        <div className="panel candidate-overview-card">
          <span className="candidate-overview-icon">✧</span>
          <div>
            <span>Unique skills</span>
            <strong>{totalSkills}</strong>
          </div>
        </div>

        <div className="panel candidate-overview-card">
          <span className="candidate-overview-icon">⌕</span>
          <div>
            <span>Search results</span>
            <strong>{candidates.length}</strong>
          </div>
        </div>
      </div>

      {error && <div className="app-feedback error-feedback">{error}</div>}

      <section className="panel candidate-filter-panel premium-candidate-filter">
        <div className="candidate-section-heading">
          <div>
            <span className="section-eyebrow">CANDIDATE DISCOVERY</span>
            <h3>Find the right talent</h3>
            <p>Use the filters below to narrow down your candidate search.</p>
          </div>
          <span className="candidate-filter-icon">⌕</span>
        </div>

        <form onSubmit={handleSearch} className="candidate-filters premium-candidate-filters">
          <div className="form-field">
            <label htmlFor="candidate-search">Name or email</label>
            <input
              id="candidate-search"
              name="search"
              placeholder="Search candidates..."
              value={filters.search}
              onChange={handleChange}
            />
          </div>

          <div className="form-field">
            <label htmlFor="candidate-skill">Required skill</label>
            <input
              id="candidate-skill"
              name="skill"
              placeholder="e.g. Python"
              value={filters.skill}
              onChange={handleChange}
            />
          </div>

          <div className="form-field">
            <label htmlFor="candidate-education">Education</label>
            <input
              id="candidate-education"
              name="education"
              placeholder="e.g. Computer Science"
              value={filters.education}
              onChange={handleChange}
            />
          </div>

          <div className="form-two-columns candidate-experience-fields">
            <div className="form-field">
              <label htmlFor="candidate-min-exp">Min. experience</label>
              <input
                id="candidate-min-exp"
                type="number"
                name="min_experience"
                placeholder="0"
                min="0"
                step="0.1"
                value={filters.min_experience}
                onChange={handleChange}
              />
            </div>

            <div className="form-field">
              <label htmlFor="candidate-max-exp">Max. experience</label>
              <input
                id="candidate-max-exp"
                type="number"
                name="max_experience"
                placeholder="10"
                min="0"
                step="0.1"
                value={filters.max_experience}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="candidate-filter-actions">
            <button className="auth-button premium-primary-button" type="submit" disabled={loading}>
              Search Candidates
            </button>
            <button className="cancel-button" type="button" onClick={clearFilters}>
              Clear Filters
            </button>
          </div>
        </form>
      </section>

      {selectedCandidate && (
        <section className="panel candidate-profile premium-candidate-profile">
          <div className="candidate-profile-toolbar">
            <div>
              <span className="section-eyebrow">CANDIDATE DETAILS</span>
              <h3>Profile Overview</h3>
            </div>

            <button
              type="button"
              className="cancel-button"
              onClick={() => setSelectedCandidate(null)}
            >
              Close Profile ✕
            </button>
          </div>

          <div className="candidate-profile-identity">
            <div className="candidate-large-avatar">
              {selectedCandidate.full_name?.charAt(0).toUpperCase() || '?'}
            </div>
            <div>
              <h2>{selectedCandidate.full_name || 'Unnamed candidate'}</h2>
              <p>{selectedCandidate.email || 'Email not available'}</p>
              <span className="candidate-profile-badge">Registered Candidate</span>
            </div>
          </div>

          <div className="candidate-detail-grid">
            <div className="candidate-detail-item">
              <span>Email address</span>
              <strong>{selectedCandidate.email || 'Not available'}</strong>
            </div>
            <div className="candidate-detail-item">
              <span>Phone number</span>
              <strong>{selectedCandidate.phone || 'Not available'}</strong>
            </div>
            <div className="candidate-detail-item">
              <span>Experience</span>
              <strong>
                {selectedCandidate.experience_years ?? 'Not specified'} years
              </strong>
            </div>
            <div className="candidate-detail-item">
              <span>Resume</span>
              <strong>{selectedCandidate.resume_filename || 'Not available'}</strong>
            </div>
          </div>

          <div className="candidate-profile-section">
            <h4>Skills and Expertise</h4>
            <div className="skill-tags premium-skill-tags">
              {selectedCandidate.skills?.length
                ? selectedCandidate.skills.map((skill, index) => (
                    <span key={`${skill}-${index}`}>{skill}</span>
                  ))
                : <span>No skills listed</span>}
            </div>
          </div>

          <div className="candidate-profile-section">
            <h4>Education</h4>
            {selectedCandidate.education?.length ? (
              <ul className="candidate-education-list">
                {selectedCandidate.education.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            ) : (
              <p className="candidate-muted-text">Education details not specified.</p>
            )}
          </div>
        </section>
      )}

      <section className="candidate-list-section premium-candidate-list">
        <div className="candidate-section-heading">
          <div>
            <span className="section-eyebrow">TALENT DATABASE</span>
            <h3>Registered Candidates</h3>
            <p>Candidate profiles with uploaded resumes and extracted information.</p>
          </div>

          <span className="candidate-result-count">
            {candidates.length} profiles
          </span>
        </div>

        {loading ? (
          <div className="panel candidate-empty-state">
            <div className="candidate-state-icon">↻</div>
            <h3>Loading candidates</h3>
            <p>Retrieving candidate profiles...</p>
          </div>
        ) : candidates.length === 0 ? (
          <div className="panel candidate-empty-state">
            <div className="candidate-state-icon">♙</div>
            <h3>No candidates found</h3>
            <p>Try changing your search filters or clearing them.</p>
            <button className="cancel-button" onClick={clearFilters}>
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="candidate-grid premium-candidate-grid">
            {candidates.map((candidate) => (
              <article className="panel candidate-card premium-candidate-card" key={candidate.id}>
                <div className="candidate-card-heading">
                  <div className="profile-avatar candidate-card-avatar">
                    {candidate.full_name?.charAt(0).toUpperCase() || '?'}
                  </div>

                  <div className="candidate-card-name">
                    <h3>{candidate.full_name || 'Unnamed candidate'}</h3>
                    <span>Candidate #{candidate.id}</span>
                  </div>

                  <span className="candidate-registered-dot" title="Registered candidate" />
                </div>

                <p className="candidate-card-email">
                  {candidate.email || 'Email not available'}
                </p>

                <div className="candidate-card-experience">
                  <span>Experience</span>
                  <strong>
                    {candidate.experience_years ?? 'Not specified'}
                    {candidate.experience_years != null ? ' years' : ''}
                  </strong>
                </div>

                <div className="candidate-card-skills">
                  <strong>Skills</strong>
                  <div className="skill-tags premium-skill-tags">
                    {candidate.skills?.length
                      ? candidate.skills.slice(0, 5).map((skill, index) => (
                          <span key={`${skill}-${index}`}>{skill}</span>
                        ))
                      : <span>No skills listed</span>}
                    {candidate.skills?.length > 5 && (
                      <span className="more-skills">
                        +{candidate.skills.length - 5} more
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  className="auth-button view-candidate-button premium-primary-button"
                  onClick={() => viewCandidate(candidate.id)}
                  disabled={profileLoading}
                >
                  {profileLoading ? 'Loading...' : 'View Full Profile →'}
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default Candidates
