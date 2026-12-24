// One place for every request to the backend.
async function request(path, method = 'GET', body) {
  let res
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    })
  } catch {
    throw new Error('Cannot reach the server. Check your connection.')
  }

  const data = await res.json().catch(() => null)
  if (!res.ok || data === null) {
    throw new Error(data?.message || 'The server is not responding. Is it running?')
  }
  return data
}

export const getApis = () => request('/apis')
export const getApi = (id) => request(`/apis/${id}`)
export const createApi = (api) => request('/apis', 'POST', api)
export const addConsumer = (apiId, consumer) => request(`/apis/${apiId}/consumers`, 'POST', consumer)
export const checkRelease = (apiId, release) => request(`/apis/${apiId}/releases`, 'POST', release)
export const decide = (releaseId, impactId, decision, note) =>
  request(`/releases/${releaseId}/impacts/${impactId}`, 'PATCH', { decision, note })
export const publishRelease = (id) => request(`/releases/${id}/publish`, 'POST')
