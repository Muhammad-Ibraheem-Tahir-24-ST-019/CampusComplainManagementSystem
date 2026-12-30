import axios from 'axios'
import { localRequest } from './localDemoApi'

const http = axios.create({ baseURL: '/api', headers: { 'Content-Type': 'application/json' }, timeout: import.meta.env.PROD ? 10000 : 1200 })
let apiUnavailableUntil = 0
async function request(method, path, body) {
  if (import.meta.env.MODE === 'hosted' || Date.now() < apiUnavailableUntil) return { ...localRequest(method.toUpperCase(), path, body), fallback: true }
  try {
    const response = await http.request({ method, url: path, data: body })
    return response
  } catch (error) {
    // Development may fall back to sample data. In full-stack production, surface outages
    // rather than silently switching a shared workspace to browser storage.
    const status = error.response?.status
    const proxyUnavailable = !error.response || [502, 503, 504].includes(status) || (status === 500 && typeof error.response.data === 'string')
    if (!proxyUnavailable || import.meta.env.PROD) throw error
    apiUnavailableUntil = Date.now() + 60000
    const response = localRequest(method.toUpperCase(), path, body)
    return { ...response, fallback: true }
  }
}
// Keep review writes in the workspace where the meeting was created.
export const reviewClient = offline => offline ? {
  get: path => localRequest('GET', path),
  post: (path, body) => localRequest('POST', path, body),
  put: (path, body) => localRequest('PUT', path, body),
  delete: path => localRequest('DELETE', path),
} : http

const client = {
  get: (path, config = {}) => request('get', config.params ? `${path}?${new URLSearchParams(config.params)}` : path),
  post: (path, body) => request('post', path, body),
  put: (path, body) => request('put', path, body),
  delete: path => request('delete', path),
}
export default client


