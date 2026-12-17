
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'


export async function apiRequest(endpoint, options = {}) {
    const token = localStorage.getItem('access_token')
    const headers = { ...options.headers }
  
    if (!(options.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json'
    }
  
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }
  
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    })
  
    const data = await response.json().catch(() => ({}))
  
    if (!response.ok) {
      throw new Error(data.detail || 'Something went wrong')
    }
  
    return data
  }
  

  export async function registerUser(userData) {
    return apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    })
  }
  
  export async function registerRecruiter(userData) {
    return registerUser({ ...userData, role: 'recruiter' })
  }
  
  export async function registerCandidate(userData) {
    return registerUser({ ...userData, role: 'candidate' })
  }

export async function loginRecruiter(credentials) {
  const data = await apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  })

  localStorage.setItem('access_token', data.access_token)
  return data
}
export async function loginUser(credentials) {
  return loginRecruiter(credentials)
}
export async function getCurrentUser() {
  return apiRequest('/auth/me')
}

export async function logoutRecruiter() {
  localStorage.removeItem('access_token')
}

export async function getJobs() {
    return apiRequest('/jobs/')
  }
  
  export async function createJob(jobData) {
    return apiRequest('/jobs/', {
      method: 'POST',
      body: JSON.stringify(jobData),
    })
  }
  
  export async function getJob(jobId) {
    return apiRequest(`/jobs/${jobId}`)
  }
  
  export async function updateJob(jobId, jobData) {
    return apiRequest(`/jobs/${jobId}`, {
      method: 'PUT',
      body: JSON.stringify(jobData),
    })
  }
  
  export async function deleteJob(jobId) {
    return apiRequest(`/jobs/${jobId}`, {
      method: 'DELETE',
    })
  }
  
export async function getCandidates(filters = {}) {
    const params = new URLSearchParams()
  
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== '' && value !== null && value !== undefined) {
        params.append(key, value)
      }
    })
  
    const query = params.toString()
  
    return apiRequest(
      `/candidates/${query ? `?${query}` : ''}`
    )
  }
  
  export async function getCandidate(candidateId) {
    return apiRequest(`/candidates/${candidateId}`)
  }
  
export async function createApplication(applicationData) {
    return apiRequest('/applications/', {
      method: 'POST',
      body: JSON.stringify(applicationData),
    })
  }
  
  export async function getJobApplications(jobId) {
    return apiRequest(`/applications/job/${jobId}`)
  }
  
  export async function updateApplicationStatus(applicationId, status) {
    return apiRequest(`/applications/${applicationId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    })
  }

  export async function getMatchedCandidates(jobId) {
    return apiRequest(`/matching/jobs/${jobId}/candidates`)
  }
  
  export async function compareCandidates(jobId, candidateIds) {
    const params = new URLSearchParams()
  
    candidateIds.forEach((id) => {
      params.append('candidate_ids', id)
    })
  
    return apiRequest(
      `/matching/jobs/${jobId}/compare?${params.toString()}`
    )
  }
  

  export async function uploadResume(file, source = 'Resume Upload') {
    const formData = new FormData()
  
    formData.append('file', file)
    formData.append('source', source)
  
    return apiRequest('/resumes/upload', {
      method: 'POST',
      body: formData,
    })
  }
  // Candidate: Browse all available jobs
export async function getAvailableJobs() {
  return apiRequest('/jobs/available')
}

// Candidate: Upload or update own resume
export async function uploadMyResume(file) {
  const formData = new FormData()
  formData.append('file', file)

  return apiRequest('/resumes/me', {
    method: 'POST',
    body: formData,
  })
}

// Candidate: Apply for a job
export async function applyToJob(jobId) {
  return apiRequest(`/applications/apply/${jobId}`, {
    method: 'POST',
  })
}

// Candidate: View own applications
export async function getMyApplications() {
  return apiRequest('/applications/my')
}
// AI Chatbot
export async function sendChatMessage(message, history = []) {
  return apiRequest('/chatbot/chat', {
    method: 'POST',
    body: JSON.stringify({
      message,
      history,
    }),
  })
}