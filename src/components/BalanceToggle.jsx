import { useSyncExternalStore } from 'react'
import { hasOverdraft, shownIds, shownValue, subscribe, toggleShown } from '../lib/shownBalance.js'

/**
 * La cifra di un conto con fido: toccandola passa da saldo a saldo disponibile e viceversa, ovunque nell'app.
 * `children` riceve la cifra da mostrare e se è il disponibile. Per gli altri conti non è un pulsante.
 */
export default function BalanceToggle({ account: a, balance, className = '', children }) {
  const available = useSyncExternalStore(subscribe, shownIds).includes(a.id) && hasOverdraft(a)
  const body = children(shownValue(a, balance, available), available)
  if (!hasOverdraft(a)) return <span className={className}>{body}</span>
  return (
    <button type="button" className={`baltog ${className}`} title={available ? 'Mostra il saldo' : 'Mostra il saldo disponibile'} onClick={() => toggleShown(a.id)}>{body}</button>
  )
}
