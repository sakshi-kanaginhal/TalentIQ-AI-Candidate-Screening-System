
import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { sendChatMessage } from './api'

function Chatbot() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const userRole = localStorage.getItem('role')?.toLowerCase()
  const isCandidate = userRole === 'candidate'

  const suggestions = isCandidate
    ? [
        'Show my applications and match scores.',
        'What skills am I missing?',
        'How can I improve my resume match score?',
        'What should I learn for my target jobs?',
      ]
    : [
        'Show my recruitment overview.',
        'Show my top candidates.',
        'Compare candidates for my jobs.',
        'What are the common missing skills?',
        'Show my recruitment funnel.',
        'What is my average time to hire?',
      ]

  async function handleSend(event) {
    event.preventDefault()

    const message = input.trim()
    if (!message || loading) return

    const updatedMessages = [
      ...messages,
      { role: 'user', content: message },
    ]

    setMessages(updatedMessages)
    setInput('')
    setLoading(true)
    setError('')

    try {
      const history = messages.slice(-10)
      const result = await sendChatMessage(message, history)

      setMessages([
        ...updatedMessages,
        { role: 'assistant', content: result.response },
      ])
    } catch (err) {
      setError(err.message || 'Unable to contact the AI assistant.')
    } finally {
      setLoading(false)
    }
  }

  function clearChat() {
    setMessages([])
    setError('')
  }

  function useSuggestion(question) {
    setInput(question)
  }

  return (
    <div className="page-content chatbot-page">
      <section className="panel chatbot-container">

        <div className="chatbot-header">
          <div>
            <span className="section-eyebrow">TALENTIQ AI</span>
            <h2>AI Recruitment Assistant</h2>
            <p>
              {isCandidate
                ? 'Ask about your applications, match scores and skills.'
                : 'Ask questions about your recruitment data and candidates.'}
            </p>
          </div>

          <button
            type="button"
            className="chat-clear-button"
            onClick={clearChat}
            disabled={loading || messages.length === 0}
          >
            Clear chat
          </button>
        </div>

        <div className="chatbot-messages">

          {messages.length === 0 && (
            <div className="chatbot-welcome">
              <div className="chatbot-avatar">AI</div>
              <h3>Hello! I'm your TalentIQ AI Assistant.</h3>
              <p>
                {isCandidate
                  ? 'I can help you understand your applications and skill gaps.'
                  : 'I can help you analyze candidates and recruitment performance.'}
              </p>

              <div className="chatbot-suggestions">
                {suggestions.map((question, index) => (
                  <button
                    type="button"
                    key={index}
                    onClick={() => useSuggestion(question)}
                  >
                    {question}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message, index) => (
            <div
              key={index}
              className={`chat-message ${
                message.role === 'user'
                  ? 'user-message'
                  : 'assistant-message'
              }`}
            >
              <div className="chat-message-label">
                {message.role === 'user' ? 'You' : 'TalentIQ AI'}
              </div>

              <div className="chat-message-content">
                {message.role === 'assistant' ? (
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {message.content}
                  </ReactMarkdown>
                ) : (
                  message.content
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="chat-message assistant-message">
              <div className="chat-message-label">TalentIQ AI</div>
              <div className="chat-typing">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          )}
        </div>

        {error && <p className="chatbot-error">{error}</p>}

        <form className="chatbot-input-area" onSubmit={handleSend}>
          <input
            type="text"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask TalentIQ anything..."
            maxLength={2000}
            disabled={loading}
          />

          <button
            type="submit"
            disabled={loading || !input.trim()}
          >
            {loading ? 'Sending...' : 'Send'}
          </button>
        </form>

      </section>
    </div>
  )
}

export default Chatbot
