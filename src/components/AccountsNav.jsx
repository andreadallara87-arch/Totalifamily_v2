import BalanceToggle from './BalanceToggle.jsx'
import Icon from './Icon.jsx'
import { balancesAt, fromCents } from '../lib/calc.js'
import { cashAccountIds } from '../lib/cashflow.js'
import { euro } from '../lib/format.js'
import { accountVisual } from '../lib/visual.js'

const GROUPS = [['conti', 'Conti'], ['carte', 'Carte'], ['debiti', 'Finanziamenti']]

/**
 * I conti sempre a vista nella colonna di sinistra (sul computer), con il saldo.
 * Toccando un conto si aprono i suoi movimenti; toccando la cifra di un conto con fido si passa da saldo
 * a saldo disponibile (i totali restano sui saldi). In fondo il patrimonio netto (beni compresi).
 */
export default function AccountsNav({ data, today, active, netOn }) {
  const { accounts, txs } = data
  const bal = balancesAt(accounts, txs, today)
  const b = (id) => fromCents(bal.get(id) || 0)
  const assets = Array.isArray(data.settings?.assets) ? data.settings.assets : []
  // Un conto in rosso dall'inizio che riceve solo giroconti (il Rotativo) è un debito: sta coi finanziamenti.
  const cash = cashAccountIds(accounts, txs)
  const groupOf = (a) => (a.kind === 'carta_revolv' ? 'carte' : a.kind === 'conto' && (cash.has(a.id) || a.wallet) ? 'conti' : 'debiti')
  const net = accounts.filter((a) => !a.excluded && !a.archived).reduce((s, a) => s + b(a.id), 0) + assets.reduce((s, a) => s + Number(a.value || 0), 0)
  return (
    <div className="accnav">
      {GROUPS.map(([kind, title]) => {
        const list = accounts.filter((a) => groupOf(a) === kind && !a.archived)
        if (!list.length) return null
        const total = list.reduce((s, a) => s + b(a.id), 0)
        return (
          <div key={kind} className="accnav-g">
            <div className="accnav-h"><span>{title}</span><span>{euro(total, { decimals: false })}</span></div>
            {list.map((a) => {
              const v = accountVisual(a)
              const val = b(a.id)
              return (
                <div key={a.id} className={`accnav-i${active === a.id ? ' on' : ''}`}>
                  <a href={`#/movimenti?conto=${a.id}`} onClick={() => window.scrollTo(0, 0)}>
                    <span className={`chip xs ${v.chip}`}><Icon name={v.icon} size={14} /></span>
                    <span className="nm">{a.name}</span>
                  </a>
                  <BalanceToggle account={a} balance={val}>
                    {(value, available) => <><span className={`am${value > 0 ? ' pos' : ''}`}>{euro(value, { decimals: false })}</span>{available && <small className="mute">disponibile</small>}</>}
                  </BalanceToggle>
                </div>
              )
            })}
          </div>
        )
      })}
      <a href="#/andamento?vista=patrimonio" className={`accnav-net${netOn ? ' on' : ''}`}>
        <span>Patrimonio netto<small>beni compresi</small></span>
        <b>{euro(net, { decimals: false })}</b>
      </a>
    </div>
  )
}
