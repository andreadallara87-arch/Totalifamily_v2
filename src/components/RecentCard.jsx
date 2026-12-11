import Icon from './Icon.jsx'
import CatChip from './CatChip.jsx'
import { rootCategory } from '../lib/calc.js'
import { euro, relativeDay } from '../lib/format.js'
import { kindVisual } from '../lib/visual.js'

/** Gli ultimi movimenti già fatti (non quelli previsti): toccandone uno si corregge. */
export default function RecentCard({ data, today, onEdit, count = 6, title = 'Ultimi movimenti' }) {
  const { accounts, categories, txs } = data
  const catsById = new Map(categories.map((c) => [c.id, c]))
  const accById = new Map(accounts.map((a) => [a.id, a]))
  const list = txs.filter((t) => t.date <= today && !t.planned).slice(0, count)
  return (
    <section className="card pad recent">
      <div className="section-title">
        <h2 className="h">{title}</h2>
        <a className="lnk" href="#/movimenti" onClick={() => window.scrollTo(0, 0)}>Tutti i movimenti</a>
      </div>
      {list.length === 0 && <div className="empty">Ancora nessun movimento</div>}
      {list.map((t) => {
        const c = catsById.get(t.category_id)
        const root = rootCategory(catsById, t.category_id)
        const kv = kindVisual(t.kind)
        const acc = accById.get(t.account_id)?.name
        const name = t.kind === 'giroconto' ? `${acc} → ${accById.get(t.to_account_id)?.name}` : t.note || c?.name || (t.kind === 'entrata' ? 'Entrata' : 'Spesa')
        const sub = [relativeDay(t.date, today), t.kind === 'giroconto' ? 'giroconto' : acc].join(' · ')
        const sign = t.kind === 'entrata' ? 1 : t.kind === 'spesa' ? -1 : 0
        return (
          <button type="button" className="row tap" key={t.id} onClick={() => onEdit(t)}>
            {c && t.kind !== 'giroconto' ? <CatChip cat={c} root={root} /> : <div className={`chip ${kv.chip}`}><Icon name={kv.icon} /></div>}
            <div className="txt"><div className="nm">{name}</div><div className="sb">{sub}</div></div>
            <div className="am" style={sign > 0 ? { color: 'var(--pos)' } : sign === 0 ? { color: 'var(--mute)' } : undefined}>{euro(sign === 0 ? t.amount : sign * t.amount, { sign: sign > 0 })}</div>
          </button>
        )
      })}
    </section>
  )
}
