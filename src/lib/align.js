// Correzione a mano di saldo, saldo disponibile e fido di un conto.
// La differenza di saldo diventa un movimento "Allineamento saldo" con la data di oggi: i giorni passati non cambiano
// e la correzione si vede, si modifica e si elimina come ogni altro movimento.
import { cents, fromCents } from './calc.js'

export const ALIGN_NOTE = 'Allineamento saldo'

/** Movimento creato da una correzione del saldo. */
export const isAlignment = (t) => !!t.one_off && (t.note || '').startsWith(ALIGN_NOTE)

/** Importo scritto all'italiana ("5.230,15", "5230,15", "5230.15") in centesimi, senza segno. null se vuoto, NaN se non valido. */
export function parseCents(text) {
  let s = String(text ?? '').replace(/[\s€]/g, '')
  if (s === '') return null
  if (s.includes(',') || /^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '').replace(',', '.')
  return /^\d+(\.\d{0,2})?$/.test(s) ? cents(s) : NaN
}

const nf = new Intl.NumberFormat('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' })
/** Campo da modificare: testo senza segno e segno a parte (la tastiera numerica dell'iPhone non ha il meno). */
const field = (c) => ({ text: nf.format(Math.abs(c) / 100), neg: c < 0 })
const read = (f) => {
  const c = parseCents(f.text)
  return c === null ? NaN : f.neg && c ? -c : c
}

/** Valori iniziali della scheda. */
export function alignForm(balance, overdraft) {
  const b = cents(balance)
  const o = cents(overdraft)
  return { balance: field(b), available: field(b + o), overdraft: field(o) }
}

/**
 * Cambia un campo e tiene d'accordo gli altri: disponibile = saldo + fido.
 * Scrivendo il saldo cambia il disponibile, scrivendo il disponibile cambia il saldo, scrivendo il fido cambia il disponibile.
 */
export function changeForm(f, key, patch) {
  const next = { ...f, [key]: { ...f[key], ...patch } }
  const o = read(next.overdraft)
  if (key === 'available') {
    const a = read(next.available)
    if (!Number.isNaN(a + o)) next.balance = field(a - o)
  } else {
    const b = read(next.balance)
    if (!Number.isNaN(b + o)) next.available = field(b + o)
  }
  return next
}

/** Cosa non va in quello che è stato scritto, oppure null. */
export function alignProblem(f) {
  if (Number.isNaN(read(f.balance))) return 'Il saldo non è un importo valido'
  if (Number.isNaN(read(f.available))) return 'Il saldo disponibile non è un importo valido'
  if (Number.isNaN(read(f.overdraft))) return 'Il fido non è un importo valido'
  return null
}

/** Cosa cambia rispetto a ora: differenza di saldo e fido nuovo (null se resta uguale). */
export function alignChange(f, balance, overdraft) {
  if (alignProblem(f)) return { diff: 0, overdraft: null }
  const o = read(f.overdraft)
  return { diff: fromCents(read(f.balance) - cents(balance)), overdraft: o === cents(overdraft) ? null : fromCents(o) }
}

/**
 * Movimento che porta il saldo a quello scritto. In più: "Altre entrate". In meno: "Altro", oppure "Costi finanziari"
 * sui conti che sono un debito (il Rotativo), dove la differenza non è una spesa di casa.
 */
export function alignTransaction({ diff, accountId, today, categories, debt = false }) {
  const kind = diff > 0 ? 'entrata' : 'spesa'
  const name = diff > 0 ? 'altre entrate' : debt ? 'costi finanziari' : 'altro'
  const cat = categories.find((c) => !c.parent_id && c.kind === kind && c.name.trim().toLowerCase() === name)
  return { kind, date: today, amount: Math.abs(diff), account_id: accountId, to_account_id: null, category_id: cat ? cat.id : null, note: ALIGN_NOTE, planned: false, one_off: true }
}
