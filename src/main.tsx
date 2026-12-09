import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { ErrorBoundary } from './components/ErrorBoundary'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}

// DID 화면이 절전으로 꺼지지 않도록 화면 켜짐 유지 요청 (지원 브라우저만)
type WakeLockNavigator = Navigator & {
  wakeLock?: { request: (type: 'screen') => Promise<unknown> }
}
function keepScreenOn() {
  const nav = navigator as WakeLockNavigator
  if (!nav.wakeLock || document.visibilityState !== 'visible') return
  nav.wakeLock.request('screen').catch(() => {})
}
keepScreenOn()
document.addEventListener('visibilitychange', keepScreenOn)
