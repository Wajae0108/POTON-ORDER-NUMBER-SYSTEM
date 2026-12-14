import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { startAutoUpdate } from './autoUpdate'
import { ErrorBoundary } from './components/ErrorBoundary'
// potoncoffee.com과 같은 폰트 (영문 League Spartan, 한글 Noto Sans KR) — 오프라인에서도 보이도록 앱에 포함
import '@fontsource/league-spartan/latin-400.css'
import '@fontsource/league-spartan/latin-600.css'
import '@fontsource/league-spartan/latin-700.css'
import '@fontsource/league-spartan/latin-800.css'
import '@fontsource/league-spartan/latin-900.css'
import '@fontsource/noto-sans-kr/400.css'
import '@fontsource/noto-sans-kr/700.css'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
)

// 새 버전이 배포되면 켜 둔 화면이 스스로 새로고침
if (import.meta.env.PROD) startAutoUpdate()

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
