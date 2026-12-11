import { useEffect, useState } from 'react'
import Andamento from './Andamento.jsx'
import Categorie from './Categorie.jsx'
import Flusso from './Flusso.jsx'

const ALL = {
  vive: 'Spese vive',
  categorie: 'Per categoria',
  flussi: 'Entrate e uscite',
  patrimonio: 'Patrimonio',
}

// Vista scelta dall'indirizzo: #/andamento?vista=categorie. I vecchi indirizzi portano alla vista giusta.
function viewFromHash(views) {
  const h = window.location.hash
  if (h.startsWith('#/categorie')) return 'categorie'
  if ((h.startsWith('#/patrimonio') || h.startsWith('#/conti')) && views.includes('patrimonio')) return 'patrimonio'
  const v = new URLSearchParams(h.split('?')[1] || '').get('vista')
  return views.includes(v) ? v : views[0]
}

/**
 * Andamento: com'è andata, mese per mese, in un posto solo.
 * Spese vive contro il limite, spese per categoria con i budget, entrate e uscite (anche sul conto), e se c'è il patrimonio nel tempo.
 */
export default function AndamentoPage({ views = ['vive', 'categorie', 'flussi'], ...props }) {
  const [view, setView] = useState(() => viewFromHash(views))
  useEffect(() => {
    const on = () => setView(viewFromHash(views))
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [views])
  const pick = (id) => { window.location.hash = id === views[0] ? '/andamento' : `/andamento?vista=${id}` }
  return (
    <>
      <div className="segs an-tabs" role="tablist" aria-label="Vista">
        {views.map((id) => (
          <button key={id} type="button" role="tab" aria-selected={view === id} className={view === id ? 'seg on' : 'seg'} onClick={() => pick(id)}>{ALL[id]}</button>
        ))}
      </div>
      {view === 'vive' && <Andamento part="vive" {...props} />}
      {view === 'categorie' && <Categorie {...props} />}
      {view === 'flussi' && (
        <>
          <Andamento part="flows" {...props} />
          <Flusso {...props} show="past" />
        </>
      )}
      {view === 'patrimonio' && <Andamento part="worth" {...props} />}
    </>
  )
}
