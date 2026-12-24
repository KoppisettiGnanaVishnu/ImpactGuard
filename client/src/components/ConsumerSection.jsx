import { useState } from 'react'
import { addConsumer } from '../api'

export default function ConsumerSection({ apiId, fields, consumers, onAdded }) {
  const [name, setName] = useState('')
  const [owner, setOwner] = useState('')
  const [selected, setSelected] = useState([])
  const [error, setError] = useState('')

  const toggle = (field) =>
    setSelected(selected.includes(field) ? selected.filter((f) => f !== field) : [...selected, field])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    try {
      await addConsumer(apiId, { name, owner, fields: selected })
      setName('')
      setOwner('')
      setSelected([])
      onAdded()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <section>
      <h3>Apps using this API</h3>
      {consumers.length === 0 && <p className="muted">None yet. Add the apps that depend on it.</p>}
      <ul className="consumers">
        {consumers.map((consumer) => (
          <li key={consumer._id}>
            <strong>{consumer.name}</strong> <span className="muted">owned by {consumer.owner}</span>
            <code>{consumer.fields.join(', ')}</code>
          </li>
        ))}
      </ul>

      <details open={consumers.length === 0}>
        <summary>Add an app</summary>
        <form className="stack" onSubmit={handleSubmit}>
          <label>
            App name
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
          <label>
            Owner
            <input value={owner} onChange={(e) => setOwner(e.target.value)} required />
          </label>
          <fieldset>
            <legend>Fields it uses</legend>
            {fields.map((field) => (
              <label key={field} className="check">
                <input type="checkbox" checked={selected.includes(field)} onChange={() => toggle(field)} />
                <code>{field}</code>
              </label>
            ))}
          </fieldset>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="secondary">Add app</button>
        </form>
      </details>
    </section>
  )
}
