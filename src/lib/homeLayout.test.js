import { test } from 'node:test'
import assert from 'node:assert/strict'
import { HOME_BLOCKS, dropIndex, hideBlock, moveBlock, normalizeLayout, showBlock, visibleBlocks } from './homeLayout.js'

test('senza layout salvato: ordine di sempre, niente nascosto', () => {
  assert.deepEqual(normalizeLayout(null), { order: HOME_BLOCKS, hidden: [] })
})

test('layout salvato: toglie doppioni e nomi sconosciuti, aggiunge i riquadri nuovi in fondo', () => {
  const l = normalizeLayout({ order: ['spese', 'boh', 'spese', 'grafico'], hidden: ['recenti', 'boh'] })
  assert.deepEqual(l.order, ['mese', 'spese', 'grafico', 'puoi', 'azioni', 'arrivo', 'recenti'])
  assert.deepEqual(l.hidden, ['recenti'])
})

test('Home di prima: "saldo" diventa puoi spendere e pulsanti, conti e finanziamenti non ci sono più', () => {
  const l = normalizeLayout({ order: ['saldo', 'conti', 'grafico', 'spese', 'mese', 'arrivo', 'finanziamenti'], hidden: ['grafico', 'finanziamenti'] })
  assert.deepEqual(l.order, ['puoi', 'azioni', 'grafico', 'spese', 'mese', 'arrivo', 'recenti'])
  assert.deepEqual(l.hidden, ['grafico'])
  assert.deepEqual(normalizeLayout({ order: ['saldo', 'mese'], hidden: ['saldo'] }).hidden, ['puoi', 'azioni'])
})

test('sposta tra i visibili lasciando i nascosti al loro posto', () => {
  const l = { order: ['saldo', 'grafico', 'arrivo', 'conti'], hidden: ['grafico'] }
  const m = moveBlock(l, 'conti', 0)
  assert.deepEqual(visibleBlocks(m), ['conti', 'saldo', 'arrivo'])
  assert.equal(m.order[1], 'grafico')
  assert.deepEqual(visibleBlocks(moveBlock(l, 'saldo', 9)), ['arrivo', 'conti', 'saldo'])
})

test('nascondi e rimetti: torna in fondo', () => {
  const l = normalizeLayout(null)
  const h = hideBlock(l, 'puoi')
  assert.ok(!visibleBlocks(h).includes('puoi'))
  const s = showBlock(h, 'puoi')
  assert.deepEqual(s.hidden, [])
  assert.equal(s.order.at(-1), 'puoi')
})

test('posizione di arrivo trascinando', () => {
  assert.equal(dropIndex(0, 30, 80, 5), 0)
  assert.equal(dropIndex(0, 45, 80, 5), 1)
  assert.equal(dropIndex(2, -170, 80, 5), 0)
  assert.equal(dropIndex(3, 900, 80, 5), 4)
})

test('spese vive: chi aveva un ordine salvato le trova in cima, e restano dove le sposti', () => {
  const l = normalizeLayout({ order: ['puoi', 'grafico', 'spese', 'arrivo'], hidden: ['grafico'] })
  assert.equal(l.order[0], 'mese')
  assert.deepEqual(l.hidden, ['grafico'])
  const moved = normalizeLayout(moveBlock(l, 'mese', 2))
  assert.equal(moved.order.indexOf('mese'), 3)
})
