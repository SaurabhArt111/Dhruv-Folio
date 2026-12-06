import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useSite } from '../context/SiteContext'
import { useDocTitle } from '../lib/hooks'
import { renderSection } from '../components/sections'
import NotFound from './NotFound'

export default function PublicPage({ slug: fixed }) {
  const params = useParams()
  const slug = fixed || params.slug
  const { settings } = useSite()
  const [page, setPage] = useState(null)
  const [missing, setMissing] = useState(false)

  useEffect(() => {
    let live = true
    setPage(null); setMissing(false)
    api(`/api/pages/${slug}`).then((p) => live && setPage(p)).catch(() => live && setMissing(true))
    return () => { live = false }
  }, [slug])

  useDocTitle(page ? (slug === 'home' ? settings.seo?.title || settings.siteName : `${page.title} — ${settings.siteName}`) : undefined, page ? (page.description || settings.seo?.description) : undefined)
  if (missing) return <NotFound />
  if (!page) return <div className="page-loading"><span className="boot__dot" /></div>
  return <>{page.sections.map((s, i) => renderSection(s, i, page))}</>
}
