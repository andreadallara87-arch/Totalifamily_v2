import test from 'node:test'
import assert from 'node:assert/strict'
import { hasOverdraft, shownIds, shownValue, subscribe, toggleId, toggleShown } from './shownBalance.js'

const conto = { id: 'c', kind: 'conto', overdraft: 10000 }

test('saldo o disponibile: solo i conti con fido hanno due cifre', () => {
  assert.equal(shownValue(conto, -5230.15, false), -5230.15)
  assert.equal(shownValue(conto, -5230.15, true), 4769.85)
  assert.equal(shownValue({ ...conto, overdraft: 0 }, 556.9, true), 556.9)
  assert.equal(hasOverdraft({ kind: 'carta_revolv', overdraft: 100 }), false)
})

test('un tocco passa al disponibile, un altro torna al saldo, conto per conto', () => {
  assert.deepEqual(toggleId(['a'], 'c'), ['a', 'c'])
  assert.deepEqual(toggleId(['a', 'c'], 'c'), ['a'])
  let n = 0
  const off = subscribe(() => { n += 1 })
  toggleShown('c')
  assert.deepEqual(shownIds(), ['c'])
  toggleShown('c')
  assert.deepEqual(shownIds(), [])
  off()
  toggleShown('c')
  assert.equal(n, 2)
  toggleShown('c')
})
