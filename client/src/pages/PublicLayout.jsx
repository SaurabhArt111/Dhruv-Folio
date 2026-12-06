import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Nav from '../components/Nav'
import Footer from '../components/Footer'
import { MessagesProvider } from '../context/MessagesContext'
import { MessagesPanel, ReplyPopup } from '../components/Messages'

export default function PublicLayout() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <MessagesProvider>
      <a href="#main" className="skip">Skip to content</a>
      <Nav />
      <div className="curtain" key={`c${pathname}`} aria-hidden="true" />
      <main id="main" className="page" key={pathname}><Outlet /></main>
      <Footer />
      <ReplyPopup />
      <MessagesPanel />
    </MessagesProvider>
  )
}
