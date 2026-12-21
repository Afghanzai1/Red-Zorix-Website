import React, { useEffect, useState } from 'react'

// Capture early: the event can fire before React mounts.
let savedPrompt = null
const listeners = new Set()
const setPrompt = (value) => {
  savedPrompt = value
  listeners.forEach((listener) => listener(value))
}
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  setPrompt(event)
})

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true

export default function InstallApp() {
  const [prompt, setLocalPrompt] = useState(savedPrompt)
  const [installed, setInstalled] = useState(isStandalone)

  useEffect(() => {
    const onInstalled = () => setInstalled(true)
    listeners.add(setLocalPrompt)
    setLocalPrompt(savedPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      listeners.delete(setLocalPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (installed) return null

  const install = async () => {
    await prompt.prompt()
    setPrompt(null)
  }

  return (
    <aside
      aria-label="Install RED ZORIX app"
      style={{ background: '#0b1d33', color: '#fff', textAlign: 'center', padding: '20px 16px', fontSize: 15, lineHeight: 1.6 }}
    >
      {prompt && (
        <button
          type="button"
          onClick={install}
          style={{ background: '#fff', color: '#0b1d33', border: 0, borderRadius: 8, padding: '10px 24px', font: 'inherit', fontWeight: 700, cursor: 'pointer' }}
        >
          Install app
        </button>
      )}
      <p style={{ margin: '8px 0 0' }}>iPhone: open in Safari, tap Share, then “Add to Home Screen”.</p>
      {!prompt && <p style={{ margin: '4px 0 0' }}>Android: open the browser menu, then tap “Install app” or “Add to Home screen”.</p>}
    </aside>
  )
}
