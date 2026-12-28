import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import Icon from './Icon.jsx'
import { alignChange, alignForm, alignProblem, alignTransaction, changeForm } from '../lib/align.js'
import { balancesAt, fromCents } from '../lib/calc.js'
import { cashAccountIds } from '../lib/cashflow.js'
import { addTransaction, updateAccount } from '../lib/data.js'
import { euro } from '../lib/format.js'
import { accountVisual } from '../lib/visual.js'

/** Scheda per correggere saldo, saldo disponibile e fido di un conto con quelli che mostra la banca. */
export default function BalanceSettings({ account, data, today, onClose, onSaved }) {
  const now = fromCents(balancesAt([account], data.txs, today).get(account.id) || 0)
  const limit = Number(account.overdraft) || 0
  const [f, setF] = useState(() => alignForm(now, limit))
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  const v = accountVisual(account)
  const debt = !cashAccountIds(data.accounts, data.txs).has(account.id)
  const ch = alignChange(f, now, limit)
  const changed = ch.diff !== 0 || ch.overdraft !== null
  const set = (key, patch) => { setF((o) => changeForm(o, key, patch)); setErr(null) }

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); onClose() }
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [onClose])

  async function save(e) {
    e.preventDefault()
    if (busy) return
    const problem = alignProblem(f)
    if (problem) { setErr(problem + '.'); return }
    if (!changed) { onClose(); return }
    setBusy(true); setErr(null)
    let acc = null
    try {
      if (ch.overdraft !== null) acc = await updateAccount(account.id, { overdraft: ch.overdraft })
      const tx = ch.diff ? await addTransaction(alignTransaction({ diff: ch.diff, accountId: account.id, today, categories: data.categories, debt })) : null
      onSaved({ before: account, account: acc, tx })
    } catch (e2) {
      // Se il fido è passato ma il saldo no, rimette il fido di prima: o si salva tutto o niente.
      if (acc) await updateAccount(account.id, { overdraft: limit }).catch(() => {})
      setErr(`Non sono riuscito a salvare: ${e2?.message || 'errore sconosciuto'}.`)
      setBusy(false)
    }
  }

  const money = (key, label, signed) => (
    <span className="ce-money bs-money">
      {signed && (
        <button type="button" className={`bs-sign${f[key].neg ? ' neg' : ''}`} aria-label={`${label}: ${f[key].neg ? 'negativo' : 'positivo'}, tocca per cambiare segno`} onClick={() => set(key, { neg: !f[key].neg })}>{f[key].neg ? '−' : '+'}</button>
      )}
      <input
        type="text" inputMode="decimal" aria-label={label} value={f[key].text}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const t = e.target.value
          // Il segno scritto (o incollato) dalla tastiera del computer passa al pulsante.
          const sign = signed && /[-−]/.test(t) ? { neg: true } : signed && t.includes('+') ? { neg: false } : {}
          set(key, { text: t.replace(/[-−+]/g, ''), ...sign })
        }}
      />€
    </span>
  )

  return createPortal(
    <div className="ce-wrap" role="dialog" aria-modal="true" aria-label={`Saldo di ${account.name}`}>
      <div className="ce-scrim" onClick={onClose} />
      <form className="ce" onSubmit={save}>
        <div className="mv-grab" />
        <div className="ce-head">
          <span className={`chip sm ${v.chip}`} aria-hidden="true"><Icon name={v.icon} size={17} /></span>
          <h2>{account.name}</h2>
          <button type="button" className="hb sm" aria-label="Chiudi" onClick={onClose}><Icon name="close" size={18} /></button>
        </div>
        <div className="ce-body">
          <div className="sb">Scrivi il saldo o il saldo disponibile che vedi in banca: l'altro si aggiorna da solo.</div>
          <div className="ce-row"><span className="cs-l">Saldo</span>{money('balance', 'Saldo', true)}</div>
          <div className="ce-row"><span className="cs-l">Saldo disponibile<small>saldo più fido</small></span>{money('available', 'Saldo disponibile', true)}</div>
          <div className="ce-row"><span className="cs-l">Fido</span>{money('overdraft', 'Fido', false)}</div>
          {ch.diff !== 0 && (
            <div className="bs-diff" role="status">
              <b>{euro(ch.diff, { sign: true })}</b>
              <span>Aggiungo un movimento "Allineamento saldo" di oggi con questa differenza. {ch.diff > 0 ? 'Va in Altre entrate' : debt ? 'Va in Costi finanziari' : 'Va in Altro e conta nelle spese vive'}: lo puoi modificare o eliminare come gli altri.</span>
            </div>
          )}
        </div>
        {err && <div className="mv-hint err ce-err" role="alert"><Icon name="alert" size={15} /><span>{err}</span></div>}
        <div className="ce-foot">
          <button type="submit" className="btn ce-save" disabled={busy || (!changed && !alignProblem(f))}><Icon name="check" size={18} />{busy ? 'Salvo…' : 'Salva'}</button>
        </div>
      </form>
    </div>,
    document.body,
  )
}
