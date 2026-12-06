import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import PublicLayout from './pages/PublicLayout'
import PublicPage from './pages/PublicPage'
import ProjectPage from './pages/ProjectPage'
import NotFound from './pages/NotFound'
import { ADMIN } from './lib/adminPath'

const AdminApp = lazy(() => import('./admin/AdminApp'))

export default function App() {
  return (
    <Routes>
      <Route path={`${ADMIN}/*`} element={<Suspense fallback={<div className="boot"><span className="boot__dot" /></div>}><AdminApp /></Suspense>} />
      <Route element={<PublicLayout />}>
        <Route index element={<PublicPage slug="home" />} />
        <Route path="work/:slug" element={<ProjectPage />} />
        <Route path=":slug" element={<PublicPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
