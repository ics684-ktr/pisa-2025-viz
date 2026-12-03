import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import "@/App.css"
import App from './App.tsx'
import { HashRouter } from 'react-router'
import { NuqsAdapter } from "nuqs/adapters/react";

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <NuqsAdapter>
      <HashRouter>
        <App />
      </HashRouter>
    </NuqsAdapter>
  </StrictMode>,
)
