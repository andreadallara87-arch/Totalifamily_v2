import Icon from './Icon.jsx'
import Money from './Money.jsx'
import { balancesAt, fromCents, loanEnd } from '../lib/calc.js'
import { euro, monthShortYear } from '../lib/format.js'
import { accountVisual } from '../lib/visual.js'

const pct = (x) => `${Math.round(x * 100)}%`

/** In cima ai movimenti di un conto, il conto stesso (saldo, fido o plafond, dati della carta). */
export default function AccountHeader({ account: a, data, today, onEditCard }) {
  const bal = fromCents(balancesAt([a], data.txs, today).get(a.id) || 0)
  const v = accountVisual(a)
  let line = ''
  let used = null
  if (a.kind === 'conto' && Number(a.overdraft) > 0) {
    used = Math.min(1, Math.max(0, -bal / a.overdraft))
    line = `Fido di ${euro(a.overdraft, { decimals: false })} usato al ${pct(used)}`
  } else if (a.kind === 'carta_revolv') {
    if (Number(a.credit_limit) > 0) used = Math.min(1, Math.max(0, -bal / a.credit_limit))
    line = [Number(a.credit_limit) > 0 ? `Plafond di ${euro(a.credit_limit, { decimals: false })} usato al ${pct(used)}` : 'Carta', a.statement_day ? `estratto conto il ${a.statement_day}` : '', a.instalment_day ? `addebito il ${a.instalment_day}` : ''].filter(Boolean).join(' · ')
  } else if (a.kind === 'finanziamento') {
    const end = loanEnd(-bal, a.tan, a.instalment, today)
    line = [`TAN ${String(a.tan ?? '–').replace('.', ',')}%`, a.instalment ? `rata ${euro(a.instalment, { decimals: false })}` : '', end ? `fino a ${monthShortYear(end.end)}` : ''].filter(Boolean).join(' · ')
  } else line = a.wallet ? 'Borsellino' : 'Conto'
  return (
    <section className="card acc-head">
      <span className={`chip lg ${v.chip}`}><Icon name={v.icon} /></span>
      <div className="acc-head-txt">
        <div className="mute" style={{ fontSize: 14 }}>{a.name}</div>
        <Money className="acc-big" value={bal} />
        <div className="sb">{line}</div>
        {used !== null && <div className="track" style={{ marginTop: 8, maxWidth: 420 }}><i style={{ width: `${used * 100}%` }} /></div>}
      </div>
      {a.kind === 'carta_revolv' && onEditCard && (
        <button type="button" className="btn small ghost" onClick={() => onEditCard(a)}><Icon name="pen" size={16} />Dati della carta</button>
      )}
    </section>
  )
}
