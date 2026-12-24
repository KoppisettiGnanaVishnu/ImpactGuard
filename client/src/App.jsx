import { useEffect, useState } from 'react'
import { getApis } from './api'
import AddApiForm from './components/AddApiForm'
import ApiPage from './components/ApiPage'

export default function App() {
  const [apis, setApis] = useState([])
  const [selectedId, setSelectedId] = useState(null) // null shows the "Add an API" form
  const [error, setError] = useState('')

  useEffect(() => {
    getApis()
      .then(setApis)
      .catch((err) => setError(err.message))
  }, [])

  function handleCreated(api) {
    setApis([...apis, api])
    setSelectedId(api._id)
  }

  return (
    <div className="layout">
      <aside>
        <h1>ImpactGuard</h1>
        <p>See which apps an API change will break, before you release it.</p>
        <nav aria-label="APIs">
          {apis.map((api) => (
            <button
              key={api._id}
              className="nav-item"
              aria-current={api._id === selectedId ? 'page' : undefined}
              onClick={() => setSelectedId(api._id)}
            >
              {api.name}
            </button>
          ))}
        </nav>
        <button className="secondary" onClick={() => setSelectedId(null)}>
          Add an API
        </button>
      </aside>

      <main>
        {error && <p className="error" role="alert">{error}</p>}
        {selectedId ? (
          <ApiPage key={selectedId} apiId={selectedId} />
        ) : (
          <AddApiForm onCreated={handleCreated} />
        )}
      </main>
    </div>
  )
}
