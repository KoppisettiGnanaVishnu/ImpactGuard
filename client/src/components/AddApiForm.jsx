import { useState } from 'react'
import { createApi } from '../api'

const example = {
  name: 'Orders API',
  description: 'Returns one customer order',
  response: JSON.stringify(
    { id: 101, total: 499, customer: { name: 'Asha', phone: '9000000000' }, items: [{ name: 'Rice', price: 60 }] },
    null,
    2,
  ),
}

export default function AddApiForm({ onCreated }) {
  const [form, setForm] = useState({ name: '', description: '', response: '' })
  const [error, setError] = useState('')

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    try {
      onCreated(await createApi(form))
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <form className="stack narrow" onSubmit={handleSubmit}>
      <h2>Add an API</h2>
      <label>
        Name
        <input name="name" value={form.name} onChange={update} required />
      </label>
      <label>
        What does it return? (optional)
        <input name="description" value={form.description} onChange={update} />
      </label>
      <label>
        Sample of the current response (JSON)
        <textarea name="response" rows="12" value={form.response} onChange={update} spellCheck="false" required />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="buttons">
        <button>Save API</button>
        <button type="button" className="secondary" onClick={() => setForm(example)}>
          Fill in an example
        </button>
      </div>
    </form>
  )
}
