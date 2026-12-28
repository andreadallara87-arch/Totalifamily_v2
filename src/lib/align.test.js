import test from 'node:test'
import assert from 'node:assert/strict'
import { alignChange, alignForm, alignProblem, alignTransaction, changeForm, isAlignment, parseCents } from './align.js'
import { cashAccountIds } from './cashflow.js'

test("importi scritti all'italiana", () => {
  assert.equal(parseCents('5.230,15'), 523015)
  assert.equal(parseCents('5230,1'), 523010)
  assert.equal(parseCents('5230.15'), 523015)
  assert.equal(parseCents('10.000'), 1000000)
  assert.equal(parseCents(''), null)
  assert.ok(Number.isNaN(parseCents('12,345')))
  assert.ok(Number.isNaN(parseCents('abc')))
})

test('saldo, disponibile e fido restano d\'accordo', () => {
  const f = alignForm(-5230.15, 10000)
  assert.deepEqual(f, { balance: { text: '5.230,15', neg: true }, available: { text: '4.769,85', neg: false }, overdraft: { text: '10.000,00', neg: false } })
  assert.deepEqual(alignChange(f, -5230.15, 10000), { diff: 0, overdraft: null })
  const s = changeForm(f, 'balance', { text: '5000' })
  assert.equal(s.available.text, '5.000,00')
  assert.deepEqual(alignChange(s, -5230.15, 10000), { diff: 230.15, overdraft: null })
  const a = changeForm(f, 'available', { text: '4700' })
  assert.deepEqual(a.balance, { text: '5.300,00', neg: true })
  assert.deepEqual(alignChange(a, -5230.15, 10000), { diff: -69.85, overdraft: null })
  const o = changeForm(f, 'overdraft', { text: '8000' })
  assert.equal(o.available.text, '2.769,85')
  assert.deepEqual(alignChange(o, -5230.15, 10000), { diff: 0, overdraft: 8000 })
  // Oltre il fido il disponibile è negativo; con il segno si passa da rosso a positivo.
  assert.equal(changeForm(f, 'balance', { text: '10100' }).available.neg, true)
  assert.equal(alignChange(changeForm(f, 'balance', { neg: false }), -5230.15, 10000).diff, 10460.3)
})

test('un campo vuoto o sbagliato non si salva', () => {
  const f = changeForm(alignForm(-100, 1000), 'balance', { text: '' })
  assert.equal(alignProblem(f), 'Il saldo non è un importo valido')
  assert.equal(alignChange(f, -100, 1000).diff, 0)
})

test('movimento di allineamento e categorie', () => {
  const categories = [{ id: 'e', kind: 'entrata', name: 'Altre entrate' }, { id: 'a', kind: 'spesa', name: 'Altro' }, { id: 'f', kind: 'spesa', name: 'Costi finanziari' }]
  const base = { accountId: 'r', today: '2026-12-28', categories }
  assert.equal(alignTransaction({ ...base, diff: 5 }).category_id, 'e')
  assert.equal(alignTransaction({ ...base, diff: -5 }).category_id, 'a')
  const t = alignTransaction({ ...base, diff: -5, debt: true })
  assert.deepEqual([t.kind, t.amount, t.category_id, t.one_off, isAlignment(t)], ['spesa', 5, 'f', true, true])
})

test('correggere il saldo del Rotativo non lo trasforma in un conto con soldi disponibili', () => {
  const accounts = [{ id: 'r', kind: 'conto', initial_balance: -5530 }]
  const t = alignTransaction({ diff: -5, accountId: 'r', today: '2026-12-28', categories: [], debt: true })
  assert.equal(cashAccountIds(accounts, [t]).has('r'), false)
  assert.equal(cashAccountIds(accounts, [{ ...t, note: 'spesa vera' }]).has('r'), true)
})
