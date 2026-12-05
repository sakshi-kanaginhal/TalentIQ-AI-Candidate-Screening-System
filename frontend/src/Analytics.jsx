
function Analytics({ analytics }) {
  if (!analytics) {
    return (
      <div className="analytics-loading">
        <div className="analytics-loading-icon">◷</div>
        <h3>Loading recruitment analytics...</h3>
        <p>Preparing your recruitment insights.</p>
      </div>
    )
  }

  const overview = analytics.overview || {}
  const funnel = analytics.funnel?.recruitment_funnel || {}
  const sources = analytics.sourcing?.candidate_sources || {}
  const timeToHire = analytics.timeToHire || {}

  const totalFunnel = Object.values(funnel).reduce(
    (total, count) => total + (Number(count) || 0),
    0
  )

  const sourceEntries = Object.entries(sources)
  const totalSources = sourceEntries.reduce(
    (total, [, count]) => total + (Number(count) || 0),
    0
  )

  const funnelColors = {
    Pending: '#8b91a7',
    Shortlisted: '#7774d8',
    Interview: '#d69a43',
    Hired: '#269b6b',
    Rejected: '#d66d6d',
  }

  const sourceColors = ['#7774d8', '#269b9b', '#d69a43', '#6b9bd4', '#b17bc7']

  const stats = [
    {
      label: 'Total Jobs',
      value: overview.total_jobs ?? 0,
      description: 'Jobs created',
      icon: '▤',
      style: 'analytics-blue',
    },
    {
      label: 'Total Candidates',
      value: overview.total_candidates ?? 0,
      description: 'Registered candidate profiles',
      icon: '♙',
      style: 'analytics-purple',
    },
    {
      label: 'Total Applications',
      value: overview.total_applications ?? 0,
      description: 'Applications received',
      icon: '▣',
      style: 'analytics-orange',
    },
    {
      label: 'Average Match Score',
      value: `${Number(overview.average_match_score || 0).toFixed(2)}%`,
      description: 'AI matching performance',
      icon: '✦',
      style: 'analytics-green',
    },
  ]

  return (
    <div className="talent-analytics-page">

      {/* PAGE HEADING */}
      <div className="analytics-page-heading">
        <div>
          <span className="analytics-eyebrow">DATA & INSIGHTS</span>
          <h1>Recruitment Analytics</h1>
          <p>
            Track hiring performance, recruitment progress and candidate sources.
          </p>
        </div>

        <div className="analytics-heading-badge">
          <span className="analytics-live-dot" />
          Recruitment overview
        </div>
      </div>

      {/* OVERVIEW CARDS */}
      <section className="analytics-overview-grid">
        {stats.map((stat) => (
          <article className="analytics-overview-card" key={stat.label}>
            <div className={`analytics-overview-icon ${stat.style}`}>
              {stat.icon}
            </div>

            <div className="analytics-stat-content">
              <span>{stat.label}</span>
              <strong>{stat.value}</strong>
              <small>{stat.description}</small>
            </div>
          </article>
        ))}
      </section>

      {/* RECRUITMENT FUNNEL */}
      <section className="analytics-content-panel">
        <div className="analytics-section-heading">
          <div>
            <span className="analytics-section-kicker">HIRING PROGRESS</span>
            <h2>Recruitment Funnel</h2>
            <p>Application distribution across recruitment stages.</p>
          </div>

          <span className="analytics-total-badge">
            {totalFunnel} applications
          </span>
        </div>

        {Object.keys(funnel).length > 0 ? (
          <div className="analytics-funnel-content">
            <div className="analytics-funnel-bars">
              {Object.entries(funnel).map(([status, count]) => {
                const percentage =
                  totalFunnel > 0
                    ? (Number(count) / totalFunnel) * 100
                    : 0

                return (
                  <div className="analytics-funnel-row" key={status}>
                    <div className="analytics-funnel-label">
                      <div>
                        <span
                          className="analytics-stage-dot"
                          style={{
                            background: funnelColors[status] || '#7774d8',
                          }}
                        />
                        <span>{status}</span>
                      </div>

                      <strong>
                        {count}
                        <small>{percentage.toFixed(1)}%</small>
                      </strong>
                    </div>

                    <div className="analytics-funnel-track">
                      <div
                        className="analytics-funnel-fill"
                        style={{
                          width: `${percentage}%`,
                          background: funnelColors[status] || '#7774d8',
                        }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="analytics-funnel-summary">
              <span>Total applications</span>
              <strong>{totalFunnel}</strong>
              <p>Applications distributed across the recruitment stages.</p>
            </div>
          </div>
        ) : (
          <div className="analytics-no-data">
            No recruitment funnel data available yet.
          </div>
        )}
      </section>

      {/* SECONDARY ANALYTICS */}
      <section className="analytics-secondary-grid">

        {/* TIME TO HIRE */}
        <article className="analytics-content-panel analytics-time-panel">
          <div className="analytics-section-heading">
            <div>
              <span className="analytics-section-kicker">HIRING EFFICIENCY</span>
              <h2>Time to Hire</h2>
              <p>Average time taken to hire a candidate.</p>
            </div>

            <div className="analytics-mini-icon">◷</div>
          </div>

          <div className="analytics-time-highlight">
            <strong>
              {Number(timeToHire.average_time_to_hire_days || 0).toFixed(1)}
            </strong>
            <span>days</span>
          </div>

          <div className="analytics-hired-summary">
            <div>
              <span className="analytics-hired-dot" />
              <span>Hired applications</span>
            </div>

            <strong>{timeToHire.total_hired_applications ?? 0}</strong>
          </div>

          <p className="analytics-time-note">
            Average duration between application and hiring.
          </p>
        </article>

        {/* CANDIDATE SOURCES */}
        <article className="analytics-content-panel analytics-sources-panel">
          <div className="analytics-section-heading">
            <div>
              <span className="analytics-section-kicker">SOURCING EFFICIENCY</span>
              <h2>Candidate Sources</h2>
              <p>Where candidate profiles are coming from.</p>
            </div>

            <div className="analytics-mini-icon">◎</div>
          </div>

          {sourceEntries.length > 0 ? (
            <>
              <div className="analytics-source-total">
                <strong>{totalSources}</strong>
                <span>Total sourced candidates</span>
              </div>

              <div className="analytics-source-list">
                {sourceEntries.map(([source, count], index) => {
                  const percentage =
                    totalSources > 0
                      ? (Number(count) / totalSources) * 100
                      : 0

                  return (
                    <div className="analytics-source-item" key={source}>
                      <div className="analytics-source-label">
                        <div>
                          <span
                            className="analytics-source-dot"
                            style={{
                              background: sourceColors[index % sourceColors.length],
                            }}
                          />
                          <span>{source}</span>
                        </div>

                        <strong>{count}</strong>
                      </div>

                      <div className="analytics-source-track">
                        <div
                          style={{
                            width: `${percentage}%`,
                            background: sourceColors[index % sourceColors.length],
                          }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          ) : (
            <div className="analytics-no-data">
              No candidate source data available yet.
            </div>
          )}
        </article>
      </section>
    </div>
  )
}

export default Analytics
