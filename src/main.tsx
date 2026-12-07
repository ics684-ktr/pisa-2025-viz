import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import "@/App.css"
import App from './App.tsx'
import { BrowserRouter } from 'react-router'
import { NuqsAdapter } from "nuqs/adapters/react-router/v8";

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <NuqsAdapter>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </NuqsAdapter>
  </StrictMode>,
)
