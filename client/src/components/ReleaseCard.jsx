import { useState } from 'react'
import { decide, publishRelease } from '../api'

const statusText = {
  blocked: 'Blocked: waiting for owners',
  rejected: 'Blocked: an owner rejected it',
  ready: 'Ready to release',
  released: 'Released',
  outdated: 'Outdated: check it again',
}

function changeText({ field, kind, from, to }) {
  if (kind === 'removed') return `− ${field} (${from}) removed`
  if (kind === 'added') return `+ ${field} (${to}) added`
  return `~ ${field} changed from ${from} to ${to}`
}

export default function ReleaseCard({ release, onChanged }) {
  const [notes, setNotes] = useState({}) // note typed for each affected app
  const [error, setError] = useState('')
  const isOpen = !['released', 'outdated'].includes(release.status)

  async function run(action) {
    setError('')
    try {
      await action()
    } catch (err) {
      setError(err.message)
    }
    onChanged() // refresh even after an error, as someone else may have changed it
  }

  return (
    <li className={`release ${release.status}`}>
      <div className="release-top">
        <h4>{release.summary}</h4>
        <strong className="status">{statusText[release.status]}</strong>
      </div>
      <p className="muted">
        Checked against version {release.fromVersion} on {new Date(release.createdAt).toLocaleString()}
      </p>

      <ul className="diff">
        {release.changes.map((change) => (
          <li key={`${change.kind} ${change.field}`} className={change.kind}>
            {changeText(change)}
          </li>
        ))}
      </ul>

      {release.impacts.length === 0 && <p>No registered app uses the changed fields.</p>}
      {release.impacts.map((impact) => (
        <div key={impact._id} className="impact">
          <p>
            <strong>{impact.name} will break.</strong> It uses <code>{impact.brokenFields.join(', ')}</code>
          </p>
          {impact.decision !== 'pending' && (
            <p>
              {impact.owner} {impact.decision} this{impact.note && `: ${impact.note}`}
            </p>
          )}
          {isOpen && impact.decision === 'pending' && (
            <div className="decision">
              <input
                aria-label={`Note from ${impact.owner}`}
                placeholder="Note (needed to reject)"
                value={notes[impact._id] || ''}
                onChange={(e) => setNotes({ ...notes, [impact._id]: e.target.value })}
              />
              <button
                className="secondary"
                onClick={() => run(() => decide(release._id, impact._id, 'approved', notes[impact._id]))}
              >
                Approve as {impact.owner}
              </button>
              <button
                className="secondary"
                onClick={() => run(() => decide(release._id, impact._id, 'rejected', notes[impact._id]))}
              >
                Reject
              </button>
            </div>
          )}
        </div>
      ))}

      {error && <p className="error" role="alert">{error}</p>}
      {release.status === 'ready' && (
        <button onClick={() => run(() => publishRelease(release._id))}>
          Release as version {release.fromVersion + 1}
        </button>
      )}
    </li>
  )
}
