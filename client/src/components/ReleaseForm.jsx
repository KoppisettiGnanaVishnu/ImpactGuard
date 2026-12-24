import { useState } from 'react'
import { checkRelease } from '../api'

export default function ReleaseForm({ api, onChecked }) {
  const [summary, setSummary] = useState('')
  const [response, setResponse] = useState(api.currentResponse)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    try {
      await checkRelease(api._id, { summary, response })
      setSummary('')
      setResponse(api.currentResponse)
      onChecked()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <form className="stack" onSubmit={handleSubmit}>
      <h3>Check a change</h3>
      <label>
        What are you changing?
        <input value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Rename phone to mobile" required />
      </label>
      <label>
        New response (edit the current one below)
        <textarea rows="14" value={response} onChange={(e) => setResponse(e.target.value)} spellCheck="false" required />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button>Check who it affects</button>
    </form>
  )
}
