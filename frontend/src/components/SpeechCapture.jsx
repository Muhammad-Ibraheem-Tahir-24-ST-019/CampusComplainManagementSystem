import React, { useEffect, useRef, useState } from 'react'

const getRecognition = () => typeof window === 'undefined' ? null : (window.SpeechRecognition || window.webkitSpeechRecognition || null)
export default function SpeechCapture({ text, onText, onRecording }) {
  const [recording, setRecording] = useState(false)
  const [message, setMessage] = useState('')
  const recognitionRef = useRef(null)
  const [preview, setPreview] = useState('')
  const baseRef = useRef('')
  const supported = Boolean(getRecognition())
  useEffect(() => () => {
    const active = recognitionRef.current
    if (active) {
      active.onresult = active.onerror = active.onend = null
      active.abort()
    }
  }, [])

  const start = () => {
    const Recognition = getRecognition()
    if (!Recognition) return
    setMessage('')
    baseRef.current = text.trim()
    const recognition = new Recognition()
    recognition.lang = 'en-US'
    recognition.continuous = true
    recognition.interimResults = true
    recognition.onresult = event => {
      const finalText = []
      const interimText = []
      for (const result of Array.from(event.results)) {
        const phrase = result[0]?.transcript?.trim()
        if (!phrase) continue
        if (result.isFinal) finalText.push(phrase)
        else interimText.push(phrase)
      }
      setPreview(interimText.join(' '))
      const captured = finalText.join('\n')
      if (captured) onText([baseRef.current, captured].filter(Boolean).join('\n'))
    }
    recognition.onerror = event => {
      setPreview('')
      setMessage(event.error === 'not-allowed' ? 'Allow microphone access in your browser to capture speech.' : 'Speech capture stopped. Try again or type the transcript.')
    }
    recognition.onend = () => {
      recognitionRef.current = null
      setPreview('')
      setRecording(false)
      onRecording(false)
    }
    recognitionRef.current = recognition
    try { recognition.start(); setRecording(true); onRecording(true) }
    catch { setMessage('Could not start the microphone. Check browser permissions and try again.') }
  }
  const stop = () => { recognitionRef.current?.stop() }

  if (!supported) return <p className="capture-note">Live speech-to-text is not supported by this browser. You can still paste or type meeting notes.</p>
  return <div className={`speech-capture ${recording ? 'is-recording' : ''}`}>
    <button type="button" className="record-button" onClick={recording ? stop : start}><span className="record-dot"/>{recording ? 'Stop recording' : 'Record meeting speech'}</button>
    <span className="capture-hint">{recording ? 'Listening… speak naturally; transcript appears below.' : 'Speak into your microphone to create a transcript.'}</span>
    {preview && <span className="capture-hint" aria-live="polite">Hearing: {preview}</span>}
    {message && <span className="capture-message">{message}</span>}
  </div>
}

