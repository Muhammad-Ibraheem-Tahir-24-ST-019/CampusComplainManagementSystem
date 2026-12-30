import React, { useEffect, useState } from 'react'

export default function SpeechPlayer({ text, label = 'Listen to meeting' }) {
  const [playing, setPlaying] = useState(false)
  const [paused, setPaused] = useState(false)
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window

  useEffect(() => () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.cancel()
  }, [])

  const stop = () => {
    window.speechSynthesis.cancel()
    setPlaying(false)
    setPaused(false)
  }
  const play = () => {
    if (!supported || !text?.trim()) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text.trim())
    utterance.lang = 'en-US'
    utterance.rate = 1
    utterance.onstart = () => { setPlaying(true); setPaused(false) }
    utterance.onend = () => { setPlaying(false); setPaused(false) }
    utterance.onerror = () => { setPlaying(false); setPaused(false) }
    window.speechSynthesis.speak(utterance)
  }
  const togglePause = () => {
    if (!playing) return
    if (paused) { window.speechSynthesis.resume(); setPaused(false) }
    else { window.speechSynthesis.pause(); setPaused(true) }
  }

  if (!supported) return <p className="speech-unavailable">Speech playback isn’t available in this browser.</p>
  return <div className="speech-player">
    <span className="speech-icon" aria-hidden="true">♫</span>
    <div className="speech-copy"><strong>{playing ? (paused ? 'Playback paused' : 'Reading meeting notes') : label}</strong><small>Text to speech · English</small></div>
    {playing && <button type="button" className="speech-control" onClick={togglePause} aria-label={paused ? 'Resume speech' : 'Pause speech'}>{paused ? '▶' : 'Ⅱ'}</button>}
    <button type="button" className="speech-play" onClick={playing ? stop : play} disabled={!text?.trim()} aria-label={playing ? 'Stop speech' : label}>{playing ? '■ Stop' : '▶ Listen'}</button>
  </div>
}
