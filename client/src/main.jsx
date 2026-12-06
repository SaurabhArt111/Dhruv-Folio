import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { SiteProvider } from './context/SiteContext'
import './styles/tokens.css'
import './styles/base.css'
import './styles/nav.css'
import './styles/sections.css'
import './styles/ring.css'
import './styles/footer.css'
import './styles/messages.css'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <SiteProvider>
        <App />
      </SiteProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
