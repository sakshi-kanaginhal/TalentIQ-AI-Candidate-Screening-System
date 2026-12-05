
import { useEffect, useMemo, useState } from 'react'
import {
  getJobs,
  createJob,
  updateJob,
  deleteJob,
} from './api'

const emptyForm = {
  title: '',
  description: '',
  required_skills: '',
  location: '',
  experience: '',
}

function Jobs() {
  const [jobs, setJobs] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function loadJobs() {
    setLoading(true)
    setError('')

    try {
      const data = await getJobs()
      setJobs(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message || 'Unable to load jobs.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadJobs()
  }, [])

  const filteredJobs = useMemo(() => {
    const term = search.trim().toLowerCase()

    if (!term) return jobs

    return jobs.filter((job) =>
      [
        job.title,
        job.description,
        job.required_skills,
        job.location,
        job.experience,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    )
  }, [jobs, search])

  function handleChange(event) {
    const { name, value } = event.target
    setForm((previous) => ({ ...previous, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    setSaving(true)

    const jobData = {
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      required_skills: form.required_skills.trim() || null,
      location: form.location.trim() || null,
      experience: form.experience.trim() || null,
    }

    try {
      if (editingId) {
        await updateJob(editingId, jobData)
        setMessage('Job updated successfully.')
      } else {
        await createJob(jobData)
        setMessage('Job created successfully.')
      }

      setForm(emptyForm)
      setEditingId(null)
      await loadJobs()
    } catch (err) {
      setError(err.message || 'Unable to save this job.')
    } finally {
      setSaving(false)
    }
  }

  function handleEdit(job) {
    setEditingId(job.id)
    setForm({
      title: job.title || '',
      description: job.description || '',
      required_skills: job.required_skills || '',
      location: job.location || '',
      experience: job.experience || '',
    })
    setMessage('')
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleDelete(jobId) {
    if (!window.confirm('Are you sure you want to delete this job?')) return

    setError('')
    setMessage('')

    try {
      await deleteJob(jobId)
      setMessage('Job deleted successfully.')

      if (editingId === jobId) {
        setEditingId(null)
        setForm(emptyForm)
      }

      await loadJobs()
    } catch (err) {
      setError(err.message || 'Unable to delete this job.')
    }
  }

  function cancelEdit() {
    setEditingId(null)
    setForm(emptyForm)
    setError('')
    setMessage('')
  }

  return (
    <div className="jobs-container talent-jobs-page">

      <div className="page-heading jobs-page-heading">
        <div>
          <span className="page-eyebrow">RECRUITMENT MANAGEMENT</span>
          <h2>Job Management</h2>
          <p>Create and manage your organization's job openings.</p>
        </div>

        <div className="jobs-heading-count">
          <span className="jobs-count-number">{jobs.length}</span>
          <span>Total job postings</span>
        </div>
      </div>

      {error && <div className="app-feedback error-feedback">{error}</div>}
      {message && <div className="app-feedback success-feedback">{message}</div>}

      <div className="jobs-management-layout">

        <section className="panel jobs-form-panel premium-job-form">
          <div className="panel-heading">
            <div>
              <span className="section-eyebrow">
                {editingId ? 'UPDATE OPENING' : 'NEW OPPORTUNITY'}
              </span>
              <h3>{editingId ? 'Edit Job Posting' : 'Create a Job'}</h3>
              <p>Enter the details candidates need to know.</p>
            </div>
            <span className="form-heading-icon">＋</span>
          </div>

          <form className="job-form premium-job-form-fields" onSubmit={handleSubmit}>
            <div className="form-field">
              <label htmlFor="job-title">Job title <span>*</span></label>
              <input
                id="job-title"
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="e.g. Machine Learning Engineer"
                minLength={2}
                maxLength={150}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="job-description">Job description <span>*</span></label>
              <textarea
                id="job-description"
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Describe the role, responsibilities and expectations..."
                minLength={10}
                rows={5}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="job-skills">Required skills</label>
              <input
                id="job-skills"
                name="required_skills"
                value={form.required_skills}
                onChange={handleChange}
                placeholder="Python, SQL, Machine Learning"
              />
              <small>Separate skills with commas.</small>
            </div>

            <div className="form-two-columns">
              <div className="form-field">
                <label htmlFor="job-location">Location</label>
                <input
                  id="job-location"
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                  placeholder="Bengaluru / Remote"
                />
              </div>

              <div className="form-field">
                <label htmlFor="job-experience">Experience</label>
                <input
                  id="job-experience"
                  name="experience"
                  value={form.experience}
                  onChange={handleChange}
                  placeholder="0–2 years"
                />
              </div>
            </div>

            <div className="job-form-actions">
              <button className="auth-button premium-primary-button" type="submit" disabled={saving}>
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Save Changes'
                    : '＋ Create Job'}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="cancel-button"
                  onClick={cancelEdit}
                  disabled={saving}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="jobs-list-section premium-jobs-list">
          <div className="jobs-list-toolbar">
            <div>
              <span className="section-eyebrow">YOUR ORGANIZATION</span>
              <h3>All Job Postings</h3>
              <p>Manage your current recruitment opportunities.</p>
            </div>

            <button
              className="refresh-button"
              onClick={loadJobs}
              disabled={loading}
              type="button"
            >
              ↻ Refresh
            </button>
          </div>

          <div className="jobs-search-bar">
            <span>⌕</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by title, skill, location..."
              aria-label="Search job postings"
            />
            {search && (
              <button type="button" onClick={() => setSearch('')}>
                Clear
              </button>
            )}
          </div>

          <div className="jobs-results-info">
            <span>
              Showing <strong>{filteredJobs.length}</strong> of{' '}
              <strong>{jobs.length}</strong> postings
            </span>
          </div>

          {loading ? (
            <div className="panel jobs-empty-state">
              <div className="jobs-state-icon">↻</div>
              <h3>Loading job postings</h3>
              <p>Please wait while we retrieve your jobs.</p>
            </div>
          ) : filteredJobs.length === 0 ? (
            <div className="panel jobs-empty-state">
              <div className="jobs-state-icon">▤</div>
              <h3>{search ? 'No matching jobs found' : 'No jobs created yet'}</h3>
              <p>
                {search
                  ? 'Try another search term.'
                  : 'Create your first job posting using the form.'}
              </p>
              {search && (
                <button className="cancel-button" onClick={() => setSearch('')}>
                  Clear Search
                </button>
              )}
            </div>
          ) : (
            <div className="jobs-grid premium-jobs-grid">
              {filteredJobs.map((job) => (
                <article className="panel job-card premium-job-card" key={job.id}>
                  <div className="job-card-top">
                    <div className="job-card-title-group">
                      <span className="job-card-icon">▣</span>
                      <div>
                        <span className="job-card-label">JOB OPENING</span>
                        <h3>{job.title}</h3>
                      </div>
                    </div>
                    <span className="job-id">#{job.id}</span>
                  </div>

                  <p className="job-description">
                    {job.description}
                  </p>

                  <div className="job-meta">
                    <span>⌖ {job.location || 'Location not specified'}</span>
                    <span>◷ {job.experience || 'Experience not specified'}</span>
                  </div>

                  <div className="job-skills-section">
                    <strong>Required skills</strong>
                    <p>{job.required_skills || 'No specific skills listed'}</p>
                  </div>

                  <div className="job-card-footer">
                    <span className="job-posting-status">
                      <span /> Published
                    </span>

                    <div className="job-actions">
                      <button type="button" onClick={() => handleEdit(job)}>
                        Edit
                      </button>
                      <button
                        type="button"
                        className="delete-button"
                        onClick={() => handleDelete(job.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

export default Jobs
