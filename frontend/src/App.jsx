
import { useEffect, useState } from 'react'

import {
  loginRecruiter,
  registerRecruiter,
  registerCandidate,
  getCurrentUser,
  logoutRecruiter,
  apiRequest,
  getAvailableJobs,
  uploadMyResume,
  applyToJob,
  getMyApplications,
} from './api'

import Jobs from './Jobs'
import Candidates from './Candidates'
import Applications from './Applications'
import Analytics from './Analytics'
import Chatbot from './Chatbot'
import './App.css'

const recruiterMenu = [
  { name: 'Dashboard', icon: 'grid' },
  { name: 'Jobs', icon: 'briefcase' },
  { name: 'Candidates', icon: 'users' },
  { name: 'Applications', icon: 'file' },
  { name: 'Analytics', icon: 'chart' },
  { name: 'AI Assistant', icon: 'ai' },
]

const candidateMenu = [
  { name: 'Dashboard', icon: 'grid' },
  { name: 'Browse Jobs', icon: 'briefcase' },
  { name: 'My Applications', icon: 'file' },
  { name: 'My Resume', icon: 'upload' },
  { name: 'Profile', icon: 'user' },
  { name: 'AI Assistant', icon: 'ai' },
]

const icons = {
  grid: '▦',
  briefcase: '▣',
  users: '♧',
  file: '▤',
  chart: '▥',
  upload: '↑',
  user: '♙',
  logout: '↪',
  search: '⌕',
  ai: '✧',
}

function Icon({ name }) {
  return <span className="nav-icon">{icons[name]}</span>
}

function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activePage, setActivePage] = useState('Dashboard')
  const [isRegister, setIsRegister] = useState(false)

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    role: 'recruiter',
  })

  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [analytics, setAnalytics] = useState(null)

  const [availableJobs, setAvailableJobs] = useState([])
  const [myApplications, setMyApplications] = useState([])
  const [candidateLoading, setCandidateLoading] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [candidateActionId, setCandidateActionId] = useState(null)
  const [candidateMessage, setCandidateMessage] = useState('')

  const isCandidate = user?.role === 'candidate'
  const menuItems = isCandidate ? candidateMenu : recruiterMenu

  useEffect(() => {
    async function checkLogin() {
      if (!localStorage.getItem('access_token')) {
        setLoading(false)
        return
      }

      try {
        const profile = await getCurrentUser()
        setUser(profile)
      } catch {
        await logoutRecruiter()
      } finally {
        setLoading(false)
      }
    }

    checkLogin()
  }, [])

  useEffect(() => {
    if (!user || user.role !== 'recruiter') {
      setAnalytics(null)
      return
    }

    async function loadAnalytics() {
      try {
        const [overview, funnel, timeToHire, sourcing] =
          await Promise.all([
            apiRequest('/analytics/overview'),
            apiRequest('/analytics/recruitment-funnel'),
            apiRequest('/analytics/time-to-hire'),
            apiRequest('/analytics/sourcing'),
          ])

        setAnalytics({ overview, funnel, timeToHire, sourcing })
      } catch (err) {
        setError(err.message)
      }
    }

    loadAnalytics()
  }, [user])

  useEffect(() => {
    if (!isCandidate) return

    async function loadCandidateData() {
      setCandidateLoading(true)
      setError('')

      try {
        if (activePage === 'Browse Jobs') {
          const data = await getAvailableJobs()
          setAvailableJobs(Array.isArray(data) ? data : data.jobs || [])
        }

        if (
          activePage === 'My Applications' ||
          activePage === 'Dashboard' ||
          activePage === 'Browse Jobs'
        ) {
          const data = await getMyApplications()
          setMyApplications(
            Array.isArray(data) ? data : data.applications || []
          )
        }
      } catch (err) {
        setError(err.message)
      } finally {
        setCandidateLoading(false)
      }
    }

    loadCandidateData()
  }, [isCandidate, activePage])

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      if (isRegister) {
        if (form.role === 'candidate') {
          await registerCandidate(form)
        } else {
          await registerRecruiter(form)
        }
      }

      await loginRecruiter({
        email: form.email,
        password: form.password,
      })

      const profile = await getCurrentUser()
      setUser(profile)
      setActivePage('Dashboard')
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleLogout() {
    await logoutRecruiter()

    setUser(null)
    setAnalytics(null)
    setAvailableJobs([])
    setMyApplications([])
    setSelectedFile(null)
    setCandidateMessage('')
    setCandidateActionId(null)
    setActivePage('Dashboard')
    setIsRegister(false)
    setError('')

    setForm({
      full_name: '',
      email: '',
      password: '',
      role: 'recruiter',
    })
  }

  async function handleResumeUpload(event) {
    event.preventDefault()

    if (!selectedFile) {
      setError('Please select a resume first.')
      return
    }

    setUploading(true)
    setError('')
    setCandidateMessage('')

    try {
      const result = await uploadMyResume(selectedFile)
      setCandidateMessage(result.message || 'Resume uploaded successfully!')
      setSelectedFile(null)
      event.target.reset()
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
    }
  }

  async function handleApply(jobId) {
    setCandidateActionId(jobId)
    setError('')
    setCandidateMessage('')

    try {
      const result = await applyToJob(jobId)

      setCandidateMessage(
        `Application submitted successfully. AI Match Score: ${result.match_score}%`
      )

      const data = await getMyApplications()
      setMyApplications(
        Array.isArray(data) ? data : data.applications || []
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setCandidateActionId(null)
    }
  }

  if (loading) {
    return (
      <div className="app-loading-screen">
        <div className="loading-brand">T</div>
        <h2>TalentIQ</h2>
        <p>Preparing your workspace...</p>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="auth-container auth-redesign">
        <div className="auth-showcase">
          <div className="auth-showcase-brand">
            <div className="brand-icon">T</div>
            <span>TalentIQ</span>
          </div>

          <div className="auth-showcase-content">
            <span className="auth-overline">INTELLIGENT RECRUITMENT</span>
            <h1>Find the right talent. Make smarter decisions.</h1>
            <p>
              An AI-powered recruitment workspace connecting candidates
              and recruiters through intelligent resume screening.
            </p>
          </div>

          <div className="auth-showcase-footer">
            AI-assisted candidate screening platform
          </div>
        </div>

        <div className="auth-form-side">
          <form className="auth-card auth-redesign-card" onSubmit={handleSubmit}>
            <div className="auth-mobile-brand">
              <div className="brand-icon">T</div>
              <strong>TalentIQ</strong>
            </div>

            <span className="auth-overline">
              {isRegister ? 'GET STARTED' : 'WELCOME BACK'}
            </span>

            <h2>{isRegister ? 'Create your account' : 'Sign in to TalentIQ'}</h2>

            <p className="auth-subtitle">
              {isRegister
                ? 'Set up your account to continue.'
                : 'Enter your credentials to access your workspace.'}
            </p>

            {isRegister && (
              <>
                <label>Full name</label>
                <input
                  name="full_name"
                  placeholder="Your full name"
                  value={form.full_name}
                  onChange={handleChange}
                  minLength="2"
                  maxLength="100"
                  required
                />

                <label>Account type</label>
                <select
                  name="role"
                  value={form.role}
                  onChange={handleChange}
                  required
                >
                  <option value="recruiter">Recruiter</option>
                  <option value="candidate">Candidate</option>
                </select>
              </>
            )}

            <label>Email address</label>
            <input
              type="email"
              name="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              required
            />

            <label>Password</label>
            <input
              type="password"
              name="password"
              placeholder="Enter your password"
              value={form.password}
              onChange={handleChange}
              minLength={isRegister ? 8 : undefined}
              required
            />

            {error && <p className="auth-error">{error}</p>}

            <button className="auth-button auth-submit" disabled={submitting}>
              {submitting
                ? 'Please wait...'
                : isRegister
                  ? 'Create account'
                  : 'Sign in'}
            </button>

            <p className="auth-switch">
              {isRegister ? 'Already have an account?' : "New to TalentIQ?"}
              <button
                type="button"
                onClick={() => {
                  setIsRegister(!isRegister)
                  setError('')
                }}
              >
                {isRegister ? 'Sign in' : 'Create account'}
              </button>
            </p>
          </form>
        </div>
      </div>
    )
  }

  const applicationCount = myApplications.length
  const pendingCount = myApplications.filter(
    (app) => app.status === 'Pending'
  ).length
  const shortlistedCount = myApplications.filter(
    (app) => app.status === 'Shortlisted'
  ).length
  const hiredCount = myApplications.filter(
    (app) => app.status === 'Hired'
  ).length

  const recruitmentFunnel = analytics?.funnel?.recruitment_funnel || {}
  const candidateSources = analytics?.sourcing?.candidate_sources || {}
  const timeToHire = analytics?.timeToHire || {}

  const funnelTotal = Object.values(recruitmentFunnel).reduce(
    (sum, value) => sum + (Number(value) || 0),
    0
  )

  return (
    <div className="app-layout app-redesign">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">T</div>
          <div>
            <h2>TalentIQ</h2>
            <span>Intelligent Hiring</span>
          </div>
        </div>

        <div className="sidebar-workspace">
          <span className="workspace-label">WORKSPACE</span>
          <div className="workspace-name">
            <span className="workspace-avatar">
              {user.full_name?.charAt(0).toUpperCase()}
            </span>
            <span>{isCandidate ? 'Candidate Space' : 'Recruiter Space'}</span>
          </div>
        </div>

        <p className="menu-label">MENU</p>

        <nav className="app-navigation">
          {menuItems.map((item) => (
            <button
              key={item.name}
              className={`nav-item ${
                activePage === item.name ? 'active' : ''
              }`}
              onClick={() => {
                setActivePage(item.name)
                setError('')
                setCandidateMessage('')
              }}
            >
              <Icon name={item.icon} />
              <span>{item.name}</span>
              {activePage === item.name && <span className="nav-indicator" />}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="profile-avatar">
            {user.full_name?.charAt(0).toUpperCase()}
          </div>
          <div className="sidebar-user-details">
            <strong>{user.full_name}</strong>
            <span>{user.role}</span>
          </div>
          <button
            className="sidebar-logout"
            onClick={handleLogout}
            title="Logout"
          >
            <Icon name="logout" />
          </button>
        </div>
      </aside>

      <main className="main-content app-main">
        <header className="topbar app-topbar">
          <div className="topbar-title">
            <p className="breadcrumb">
              Workspace <span>/</span> {activePage}
            </p>
            <h1>{activePage}</h1>
          </div>

          <div className="topbar-right app-user-chip">
            <span className="status-dot" />
            <span className="online-label">Online</span>
            <div className="topbar-divider" />
            <div className="topbar-avatar">
              {user.full_name?.charAt(0).toUpperCase()}
            </div>
            <div className="topbar-user">
              <strong>{user.full_name}</strong>
              <span>{user.role}</span>
            </div>
          </div>
        </header>

        {!isCandidate && activePage === 'Dashboard' && (
          <div className="page-content">
            <section className="welcome-section app-welcome">
              <div>
                <span className="section-eyebrow">OVERVIEW</span>
                <h2>Welcome back, {user.full_name}</h2>
                <p>Here's what's happening across your recruitment workspace.</p>
              </div>
            </section>

            <section className="stats-grid app-stats-grid">
              {[
                ['Total Jobs', analytics?.overview?.total_jobs, 'briefcase'],
                ['Candidates', analytics?.overview?.total_candidates, 'users'],
                ['Applications', analytics?.overview?.total_applications, 'file'],
                ['Average Match', analytics?.overview?.average_match_score, 'chart'],
              ].map(([title, value, icon]) => (
                <article className="stat-card app-stat-card" key={title}>
                  <div className="stat-card-top">
                    <span>{title}</span>
                    <span className="stat-icon">
                      <Icon name={icon} />
                    </span>
                  </div>
                  <h2>
                    {value === undefined
                      ? '—'
                      : title === 'Average Match'
                        ? `${value}%`
                        : value}
                  </h2>
                  <span className="stat-caption">Recruitment overview</span>
                </article>
              ))}
            </section>

            <section className="dashboard-grid app-dashboard-grid">
              <article className="panel app-panel dashboard-funnel-panel">
                <div className="panel-heading">
                  <div>
                    <span className="section-eyebrow">APPLICATIONS</span>
                    <h3>Recruitment Funnel</h3>
                  </div>
                  <span className="live-label">Live data</span>
                </div>

                {analytics ? (
                  Object.keys(recruitmentFunnel).length > 0 ? (
                    <div className="funnel-list">
                      {Object.entries(recruitmentFunnel).map(([status, count]) => {
                        const percentage =
                          funnelTotal > 0
                            ? (Number(count) / funnelTotal) * 100
                            : 0

                        return (
                          <div className="funnel-item" key={status}>
                            <div className="funnel-row">
                              <span>{status}</span>
                              <strong>{count}</strong>
                            </div>
                            <div className="funnel-track">
                              <div
                                className="funnel-fill"
                                style={{ width: `${percentage}%` }}
                              />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="dashboard-empty-message">
                      No recruitment funnel data available yet.
                    </div>
                  )
                ) : (
                  <p>Loading recruitment data...</p>
                )}
              </article>

              <article className="panel app-panel dashboard-insights-panel">
                <div className="panel-heading">
                  <div>
                    <span className="section-eyebrow">PERFORMANCE</span>
                    <h3>Recruitment Insights</h3>
                  </div>
                  <span className="insights-badge">Live overview</span>
                </div>

                {analytics ? (
                  <>
                    <div className="dashboard-insight-metrics">
                      <div className="dashboard-insight-metric">
                        <span>Average time to hire</span>
                        <div>
                          <strong>
                            {timeToHire.average_time_to_hire_days ?? '—'}
                          </strong>
                          <small>days</small>
                        </div>
                      </div>

                      <div className="dashboard-insight-metric hired-metric">
                        <span>Hired applications</span>
                        <strong>
                          {timeToHire.total_hired_applications ?? 0}
                        </strong>
                      </div>
                    </div>

                    <div className="insight-sources">
                      <h4>Candidate Sources</h4>

                      {Object.entries(candidateSources).length > 0 ? (
                        Object.entries(candidateSources).map(([source, count]) => (
                          <div className="source-row" key={source}>
                            <span>{source}</span>
                            <strong>{count}</strong>
                          </div>
                        ))
                      ) : (
                        <p className="dashboard-empty-message">
                          No candidate source data available yet.
                        </p>
                      )}
                    </div>
                  </>
                ) : (
                  <p>Loading recruitment insights...</p>
                )}
              </article>
            </section>
          </div>
        )}

        {isCandidate && activePage === 'Dashboard' && (
          <div className="page-content">
            <section className="welcome-section app-welcome">
              <div>
                <span className="section-eyebrow">CANDIDATE OVERVIEW</span>
                <h2>Welcome back, {user.full_name}</h2>
                <p>
                  Keep track of your applications and discover new opportunities.
                </p>
              </div>
              <button
                className="primary-button"
                onClick={() => setActivePage('Browse Jobs')}
              >
                Explore jobs →
              </button>
            </section>

            <section className="stats-grid app-stats-grid">
              {[
                ['Applications submitted', applicationCount],
                ['Pending applications', pendingCount],
                ['Shortlisted', shortlistedCount],
                ['Hired', hiredCount],
              ].map(([title, value]) => (
                <article className="stat-card app-stat-card" key={title}>
                  <div className="stat-card-top">
                    <span>{title}</span>
                    <span className="stat-icon">
                      <Icon name="file" />
                    </span>
                  </div>
                  <h2>{value}</h2>
                  <span className="stat-caption">Your application activity</span>
                </article>
              ))}
            </section>

            <section className="panel app-panel candidate-welcome-panel">
              <span className="section-eyebrow">NEXT STEP</span>
              <h3>Make your next career move</h3>
              <p>Browse opportunities that match your skills and experience.</p>
              <button
                className="primary-button"
                onClick={() => setActivePage('Browse Jobs')}
              >
                Browse available jobs →
              </button>
            </section>
          </div>
        )}

        {!isCandidate && activePage === 'Jobs' && <Jobs />}
        {!isCandidate && activePage === 'Candidates' && <Candidates />}
        {!isCandidate && activePage === 'Applications' && <Applications />}
        {!isCandidate && activePage === 'Analytics' && (
          <Analytics analytics={analytics} />
        )}
        {activePage === 'AI Assistant' && <Chatbot />}
        

        {isCandidate && activePage === 'Browse Jobs' && (
          <div className="page-content">
            <section className="page-intro">
              <span className="section-eyebrow">OPPORTUNITIES</span>
              <h2>Explore open positions</h2>
              <p>
                Find roles posted by recruiters and apply to opportunities that suit your profile.
              </p>
            </section>

            {candidateLoading && <p>Loading available positions...</p>}

            {!candidateLoading && availableJobs.length === 0 && (
              <div className="panel app-empty-state">
                <h3>No open positions available</h3>
                <p>Check back later for new opportunities.</p>
              </div>
            )}

            <div className="candidate-jobs-list">
              {availableJobs.map((job) => {
                const alreadyApplied = myApplications.some(
                  (app) => Number(app.job_id) === Number(job.id)
                )

                const skills = Array.isArray(job.required_skills)
                  ? job.required_skills
                  : (job.required_skills || '').split(',').filter(Boolean)

                return (
                  <article className="panel candidate-job-card" key={job.id}>
                    <div className="candidate-job-heading">
                      <div className="job-card-icon">JD</div>
                      <div>
                        <h3>{job.title}</h3>
                        <span>{job.location || 'Location not specified'}</span>
                      </div>
                    </div>

                    <p className="candidate-job-description">
                      {job.description}
                    </p>

                    <div className="candidate-job-meta">
                      <span>
                        Experience: {job.experience || 'Not specified'}
                      </span>
                    </div>

                    <div className="job-skill-tags">
                      {skills.map((skill, index) => (
                        <span key={`${skill}-${index}`}>{skill.trim()}</span>
                      ))}
                    </div>

                    <button
                      className="primary-button"
                      disabled={alreadyApplied || candidateActionId === job.id}
                      onClick={() => handleApply(job.id)}
                    >
                      {candidateActionId === job.id
                        ? 'Submitting...'
                        : alreadyApplied
                          ? '✓ Applied'
                          : 'Apply for this position'}
                    </button>
                  </article>
                )
              })}
            </div>
          </div>
        )}

        {isCandidate && activePage === 'My Applications' && (
          <div className="page-content">
            <section className="page-intro">
              <span className="section-eyebrow">YOUR ACTIVITY</span>
              <h2>My applications</h2>
              <p>
                Review your submitted applications and their current status.
              </p>
            </section>

            {candidateLoading && <p>Loading applications...</p>}

            {!candidateLoading && myApplications.length === 0 && (
              <div className="panel app-empty-state">
                <h3>No applications yet</h3>
                <p>When you apply for a position, it will appear here.</p>
                <button
                  className="primary-button"
                  onClick={() => setActivePage('Browse Jobs')}
                >
                  Explore jobs
                </button>
              </div>
            )}

            <div className="candidate-applications-list">
              {myApplications.map((app) => (
                <article
                className="panel candidate-application-card"
                key={app.application_id}
              >
                <div>
                  <span className="section-eyebrow">
                    APPLICATION #{app.application_id}
                  </span>
                  <h3>{app.job_title}</h3>
                  <p>
                    Applied:{' '}
                    {app.applied_at
                      ? new Date(app.applied_at).toLocaleDateString()
                      : '—'}
                  </p>
                </div>
              
                <div className="candidate-application-details">
                  <strong>{app.match_score ?? '—'}%</strong>
                  <span>AI match score</span>
                  <span
                    className={`application-status status-${(
                      app.status || 'pending'
                    ).toLowerCase()}`}
                  >
                    {app.status}
                  </span>
                </div>
              
                <div className="candidate-skill-gaps">
                  <h4>Skills to improve</h4>
              
                  {app.skill_gaps?.length > 0 ? (
                    <div className="skill-gap-list">
                      {app.skill_gaps.map((skill, index) => (
                        <span className="skill-gap-tag" key={index}>
                          {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p>No missing skills identified.</p>
                  )}
                </div>
              </article>
            
              ))}
            </div>
          </div>
        )}

        {isCandidate && activePage === 'My Resume' && (
          <div className="page-content">
            <section className="page-intro">
              <span className="section-eyebrow">PROFILE DOCUMENTS</span>
              <h2>My resume</h2>
              <p>Upload your latest resume to update your candidate profile.</p>
            </section>

            <section className="panel resume-upload-container resume-redesign-panel">
              <div className="resume-upload-visual">↑</div>
              <h3>Upload your resume</h3>
              <p>Supported formats: PDF and DOCX. Maximum file size: 10 MB.</p>

              <form onSubmit={handleResumeUpload}>
                <label className="resume-drop-area">
                  <span>Choose a resume file</span>
                  <span>Click to browse your device</span>
                  <input
                    type="file"
                    accept=".pdf,.docx"
                    onChange={(event) =>
                      setSelectedFile(event.target.files?.[0] || null)
                    }
                    required
                  />
                </label>

                {selectedFile && (
                  <p className="selected-file">
                    Selected: {selectedFile.name}
                  </p>
                )}

                <button
                  className="primary-button"
                  disabled={uploading || !selectedFile}
                >
                  {uploading ? 'Uploading...' : 'Upload resume'}
                </button>
              </form>
            </section>
          </div>
        )}

        {isCandidate && activePage === 'Profile' && (
          <div className="page-content">
            <section className="page-intro">
              <span className="section-eyebrow">ACCOUNT SETTINGS</span>
              <h2>My profile</h2>
              <p>Your account information.</p>
            </section>

            <section className="panel profile-details-panel">
              <div className="profile-large-avatar">
                {user.full_name?.charAt(0).toUpperCase()}
              </div>
              <h3>{user.full_name}</h3>
              <span className="profile-role-label">Candidate account</span>

              <div className="profile-info-row">
                <span>Full name</span>
                <strong>{user.full_name}</strong>
              </div>
              <div className="profile-info-row">
                <span>Email address</span>
                <strong>{user.email}</strong>
              </div>
              <div className="profile-info-row">
                <span>Account type</span>
                <strong>{user.role}</strong>
              </div>
            </section>
          </div>
        )}

        {candidateMessage && (
          <div className="app-feedback success-feedback">
            {candidateMessage}
          </div>
        )}

        {error && (
          <div className="app-feedback error-feedback">{error}</div>
        )}
      </main>
    </div>
  )
}

export default App
