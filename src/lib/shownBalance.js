// Quale cifra mostrare per i conti con fido: il saldo o il saldo disponibile (saldo più fido).
// La scelta vale conto per conto, è la stessa in tutta l'app e resta su questo dispositivo.
import { cents, fromCents } from './calc.js'

const KEY = 'totalifamily.disponibile'

/** true se il conto ha un fido, quindi un disponibile diverso dal saldo. */
export const hasOverdraft = (a) => a.kind === 'conto' && Number(a.overdraft) > 0

/** Cifra da mostrare per un conto, dato il suo saldo. */
export function shownValue(a, balance, available) {
  return available && hasOverdraft(a) ? fromCents(cents(balance) + cents(a.overdraft)) : balance
}

/** Aggiunge o toglie un conto da quelli che mostrano il disponibile. */
export const toggleId = (ids, id) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id])

function read() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(v) ? v : []
  } catch { return [] }
}

let ids = read()
const listeners = new Set()

export const shownIds = () => ids
export function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
export function toggleShown(id) {
  ids = toggleId(ids, id)
  try { localStorage.setItem(KEY, JSON.stringify(ids)) } catch { /* non disponibile */ }
  listeners.forEach((fn) => fn())
}
