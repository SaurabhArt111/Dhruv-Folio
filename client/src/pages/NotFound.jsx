import Doodle from '../components/Doodle'
import { LinkButton } from '../components/Bits'
import { useDocTitle } from '../lib/hooks'

export default function NotFound({ message = 'That page wandered off the artboard.' }) {
  useDocTitle('Page not found')
  return (
    <section className="sec notfound">
      <div className="wrap">
        <Doodle name="spiral" className="notfound__doodle" />
        <h1 className="notfound__code">404</h1>
        <p className="t-sub notfound__msg">{message}</p>
        <LinkButton to="/">Back home</LinkButton>
      </div>
    </section>
  )
}
