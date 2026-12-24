import { useEffect, useState } from 'react'
import { getApi } from '../api'
import ConsumerSection from './ConsumerSection'
import ReleaseCard from './ReleaseCard'
import ReleaseForm from './ReleaseForm'

export default function ApiPage({ apiId }) {
  const [page, setPage] = useState(null)
  const [error, setError] = useState('')
  const [refreshCount, setRefreshCount] = useState(0)

  const refresh = () => setRefreshCount((count) => count + 1)

  // Runs when the page opens, and again after every refresh()
  useEffect(() => {
    let ignore = false
    getApi(apiId)
      .then((data) => {
        if (!ignore) setPage(data)
      })
      .catch((err) => {
        if (!ignore) setError(err.message)
      })
    return () => {
      ignore = true
    }
  }, [apiId, refreshCount])

  if (error) return <p className="error" role="alert">{error}</p>
  if (!page) return <p>Loading…</p>

  const { api, fields, consumers, releases } = page

  return (
    <>
      <div className="page-title">
        <h2>{api.name}</h2>
        <span className="version">Version {api.currentVersion}</span>
      </div>
      {api.description && <p className="muted">{api.description}</p>}

      <div className="columns">
        {/* The key resets the form when a new version is released */}
        <ReleaseForm key={api.currentVersion} api={api} onChecked={refresh} />
        <ConsumerSection apiId={api._id} fields={fields} consumers={consumers} onAdded={refresh} />
      </div>

      <section>
        <h3>Release checks</h3>
        {releases.length === 0 && <p className="muted">No checks yet. Change the response and check who it affects.</p>}
        <ul className="releases">
          {releases.map((release) => (
            <ReleaseCard key={release._id} release={release} onChanged={refresh} />
          ))}
        </ul>
      </section>
    </>
  )
}
