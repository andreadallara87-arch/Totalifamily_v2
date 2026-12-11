import { useEffect, useState } from 'react'
import Flusso from './Flusso.jsx'
import Ricorrenti from './Ricorrenti.jsx'

const VIEWS = [
  ['previsione', 'Previsione'],
  ['ricorrenti', 'Ricorrenti'],
]

// Vista scelta dall'indirizzo: #/flusso oppure #/flusso?vista=ricorrenti (anche il vecchio #/ricorrenti).
function viewFromHash() {
  const h = window.location.hash
  if (h.startsWith('#/ricorrenti')) return 'ricorrenti'
  const v = new URLSearchParams(h.split('?')[1] || '').get('vista')
  return VIEWS.some(([id]) => id === v) ? v : 'previsione'
}

/** Sul telefono Flusso di cassa ha due viste: la previsione e i movimenti ricorrenti che la alimentano. */
export default function FlussoCassa({ onRuleSaved, onRuleDeleted, onIgnored, ...props }) {
  const [view, setView] = useState(viewFromHash)
  useEffect(() => {
    const on = () => setView(viewFromHash())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const pick = (id) => { window.location.hash = id === 'previsione' ? '/flusso' : `/flusso?vista=${id}` }
  return (
    <>
      <div className="segs an-tabs" role="tablist" aria-label="Vista">
        {VIEWS.map(([id, l]) => (
          <button key={id} type="button" role="tab" aria-selected={view === id} className={view === id ? 'seg on' : 'seg'} onClick={() => pick(id)}>{l}</button>
        ))}
      </div>
      {view === 'previsione' && <Flusso {...props} />}
      {view === 'ricorrenti' && <Ricorrenti data={props.data} today={props.today} onRuleSaved={onRuleSaved} onRuleDeleted={onRuleDeleted} onIgnored={onIgnored} />}
    </>
  )
}
