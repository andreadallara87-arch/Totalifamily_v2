import Icon from './Icon.jsx'
import CatChip from './CatChip.jsx'
import { rootCategory } from '../lib/calc.js'
import { euro, relativeDay } from '../lib/format.js'
import { kindVisual } from '../lib/visual.js'

/** Movimenti ricorrenti appena inseriti da controllare: "Va bene" o "Correggi". Non compare se non ce ne sono. */
export default function ChecksCard({ data, today, onEdit, onConfirm }) {
  const { accounts, categories, txs } = data
  const checks = txs.filter((t) => t.to_check && t.date <= today)
  if (!checks.length) return null
  const catsById = new Map(categories.map((c) => [c.id, c]))
  const accName = (id) => accounts.find((a) => a.id === id)?.name || ''
  return (
    <section className="card pad chk-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
        <h2 className="h">Da controllare</h2>
        <span className="sb">movimenti ricorrenti appena inseriti</span>
      </div>
      {checks.map((t) => {
        const cat = t.kind !== 'giroconto' && t.category_id && catsById.get(t.category_id)
        const v = kindVisual(t.kind)
        const s = t.kind === 'entrata' ? 1 : -1
        return (
          <div className="row" key={t.id}>
            {cat ? <CatChip cat={cat} root={rootCategory(catsById, cat.id)} /> : <div className={`chip ${v.chip}`}><Icon name={v.icon} /></div>}
            <div className="txt"><div className="nm">{t.note || cat?.name || 'Movimento'}</div><div className="sb">{relativeDay(t.date, today)} · {t.kind === 'giroconto' ? `${accName(t.account_id)} → ${accName(t.to_account_id)}` : accName(t.account_id)}</div></div>
            <div className="am" style={s > 0 ? { color: 'var(--pos)' } : undefined}>{euro(s * t.amount, { sign: s > 0 })}</div>
            <div className="chk-acts">
              <button type="button" className="btn small ghost" onClick={() => onEdit(t)}>Correggi</button>
              <button type="button" className="btn small" onClick={() => onConfirm(t)}><Icon name="check" size={16} />Va bene</button>
            </div>
          </div>
        )
      })}
    </section>
  )
}
