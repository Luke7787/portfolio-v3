import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { startAtHome } from './animation/smoothScroll.ts'
import './index.css'
import App from './App.tsx'

startAtHome()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
