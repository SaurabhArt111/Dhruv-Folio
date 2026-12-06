import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react'

const Ctx = createContext(null)
export const useToast = () => useContext(Ctx)

export function ToastProvider({ children }) {
  const [list, setList] = useState([])
  const [ask, setAsk] = useState(null)
  const id = useRef(0)
  const toast = useCallback((message, type = 'ok') => {
    const k = ++id.current
    setList((l) => [...l, { k, message, type }])
    setTimeout(() => setList((l) => l.filter((t) => t.k !== k)), type === 'err' ? 6000 : 3200)
  }, [])
  const confirm = useCallback((message, { confirmLabel = 'Confirm', danger = true } = {}) => new Promise((res) => setAsk({ message, confirmLabel, danger, res })), [])
  const close = (v) => { ask.res(v); setAsk(null) }
  return (
    <Ctx.Provider value={{ toast, confirm }}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {list.map((t) => (
          <div key={t.k} className={`toast toast--${t.type}`}>
            {t.type === 'err' ? <AlertTriangle size={18} /> : t.type === 'info' ? <Info size={18} /> : <CheckCircle2 size={18} />}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
      {ask && (
        <div className="modal" role="alertdialog" aria-modal="true">
          <button className="modal__scrim" onClick={() => close(false)} aria-label="Cancel" tabIndex={-1} />
          <div className="modal__box modal__box--sm">
            <p className="modal__msg">{ask.message}</p>
            <div className="row row--end">
              <button className="abtn" onClick={() => close(false)}>Cancel</button>
              <button className={`abtn ${ask.danger ? 'abtn--danger' : 'abtn--primary'}`} onClick={() => close(true)} autoFocus>{ask.confirmLabel}</button>
            </div>
          </div>
        </div>
      )}
    </Ctx.Provider>
  )
}
