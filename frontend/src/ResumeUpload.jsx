
import { useState } from 'react'
import { uploadResume } from './api'

function ResumeUpload() {
  const [file, setFile] = useState(null)
  const [source, setSource] = useState('Resume Upload')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  async function handleUpload(event) {
    event.preventDefault()

    if (!file) {
      setError('Please select a PDF or DOCX resume.')
      return
    }

    setLoading(true)
    setError('')
    setResult(null)

    try {
      const data = await uploadResume(file, source)
      setResult(data)
      setFile(null)
      event.target.reset()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="resume-upload-container">
      <section className="panel resume-upload-panel">
        <div className="panel-heading">
          <h3>Upload Candidate Resume</h3>
          <span>PDF / DOCX supported · Maximum 10 MB</span>
        </div>

        <form onSubmit={handleUpload} className="resume-upload-form">
          <label>Select Resume</label>

          <input
            type="file"
            accept=".pdf,.docx"
            onChange={(event) => {
              setFile(event.target.files?.[0] || null)
              setError('')
              setResult(null)
            }}
          />

          {file && (
            <p className="selected-file">
              Selected: {file.name}
            </p>
          )}

          <label>Candidate Source</label>

          <select
            value={source}
            onChange={(event) => setSource(event.target.value)}
          >
            <option value="Resume Upload">Resume Upload</option>
            <option value="LinkedIn">LinkedIn</option>
            <option value="Referral">Referral</option>
            <option value="Company Website">Company Website</option>
            <option value="Other">Other</option>
          </select>

          <button
            type="submit"
            className="primary-button"
            disabled={loading || !file}
          >
            {loading ? 'Processing Resume...' : 'Upload and Process'}
          </button>
        </form>

        {error && (
          <p className="auth-error">{error}</p>
        )}

        {result && (
          <div className="resume-result">
            <h3>Resume Processed Successfully!</h3>

            <p><strong>Candidate ID:</strong> {result.candidate_id}</p>
            <p><strong>Name:</strong> {result.candidate.full_name || 'Not detected'}</p>
            <p><strong>Email:</strong> {result.candidate.email || 'Not detected'}</p>
            <p><strong>Phone:</strong> {result.candidate.phone || 'Not detected'}</p>
            <p><strong>Experience:</strong> {result.candidate.experience_years ?? 'Not detected'}</p>

            <h4>Extracted Skills</h4>
            <div className="skill-tags">
              {result.candidate.skills?.length > 0
                ? result.candidate.skills.map((skill) => (
                    <span key={skill}>{skill}</span>
                  ))
                : 'No skills detected'}
            </div>

            <p>
              <strong>Education:</strong>{' '}
              {result.candidate.education?.join(', ') || 'Not detected'}
            </p>
          </div>
        )}
      </section>
    </div>
  )
}

export default ResumeUpload
