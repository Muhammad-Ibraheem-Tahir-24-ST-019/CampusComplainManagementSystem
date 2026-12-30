import React, {useEffect, useState} from 'react'
import {reviewClient} from '../api/client'

export default function MeetingSummary({meeting}) {
  const [digest,setDigest] = useState(meeting.digest)
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const path = '/meetings/' + meeting.id + '/summary'
  useEffect(() => {
    let stopped = false
    let timer
    const poll = async () => {
      try {
        const {data} = await reviewClient(false).get(path)
        if (stopped) return
        if (data.state === 'running') {
          setBusy(true)
          timer = setTimeout(poll,600)
          return
        }
        if (data.digest) setDigest(data.digest)
        setBusy(false)
        if (busy && !data.digest) setError('Summary unavailable. Try again.')
      } catch {
        if (!stopped) {
          if (busy) setError('Could not check the summary. Reload to check again.')
          setBusy(false)
        }
      }
    }
    poll()
    return () => { stopped = true; clearTimeout(timer) }
  },[path,busy])
  async function generate(e) {
    const button = e.currentTarget
    button.disabled = true
    setError('')
    try {
      await reviewClient(false).post(path)
      setBusy(true)
    } catch (err) {
      setError(err.response?.data?.message || 'Start the API server and open a server meeting to generate a summary.')
    } finally {button.disabled = false}
  }
  return <section className="review-tools">
    <div className="tools-row"><strong>Meeting summary</strong>
      <button className="button button-outline" disabled={busy} onClick={generate}>
        {busy ? 'Preparing summary…' : digest ? 'Refresh summary' : 'Generate summary'}
      </button>
    </div>
    <small>When configured, generating a summary sends the transcript to Google Gemini. Otherwise the server uses local notes.</small>
    {error && <p role="alert">{error}</p>}
    {digest && <div role="status"><b>{digest.source==='gemini'?'Gemini summary':'Local recap'}</b> {digest.reason}
      <p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{digest.text}</p></div>}
  </section>
}

