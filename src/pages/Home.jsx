import { useMemo, useState } from 'react'
import PhoneHome from '../components/PhoneHome.jsx'
import useWide from '../lib/useWide.js'
import BalanceToggle from '../components/BalanceToggle.jsx'
import { hasOverdraft } from '../lib/shownBalance.js'
import Icon from '../components/Icon.jsx'
import Money from '../components/Money.jsx'
import Donut, { DONUT_COLORS } from '../components/Donut.jsx'
import BalanceChart from '../components/BalanceChart.jsx'
import CatChip from '../components/CatChip.jsx'
import LiveCard from '../components/LiveCard.jsx'
import RecentCard from '../components/RecentCard.jsx'
import ChecksCard from '../components/ChecksCard.jsx'
import { liveMonth, spendingLimit } from '../lib/vive.js'
import { addDays, addMonths, balancesAt, dailySeries, fromCents, lastDayOfMonth, loanEnd, rootCategory, spendingByCategory, ym } from '../lib/calc.js'
import { cashflow } from '../lib/cashflow.js'
import { euro, monthName, relativeDay, dayMonth } from '../lib/format.js'
import { accountVisual } from '../lib/visual.js'

const PERIODS = [
  { id: 'settimana', label: 'Settimana', short: '7 g', days: 7 },
  { id: 'mese', label: 'Mese', short: 'Mese', days: 30 },
  { id: '3mesi', label: '3 mesi', short: '3 mesi', days: 90 },
  { id: 'anno', label: 'Anno', short: 'Anno', days: 365 },
]

/**
 * Home: in alto tre cifre (quanto puoi spendere, spese vive, conto principale), poi il grafico del saldo
 * con quello che arriva sul conto, gli ultimi movimenti e dove vanno le spese.
 * Sul telefono, in cima, i conti da scorrere col dito; i riquadri si spostano e si tolgono (tenendo premuto).
 */
export default function Home({ data, today, go, onNew, onEdit, onConfirm, onLimit, layout, onLayout }) {
  const [period, setPeriod] = useState('mese')
  const wide = useWide()
  const { accounts, categories, txs, settings, recurring: rules } = data

  const m = useMemo(() => {
    const catsById = new Map(categories.map((c) => [c.id, c]))
    const accById = new Map(accounts.map((a) => [a.id, a]))
    const bal = balancesAt(accounts, txs, today)
    const balance = (id) => fromCents(bal.get(id) || 0)
    const main = accById.get(settings?.main_account_id) || accounts.find((a) => a.kind === 'conto')
    const mainBal = main ? balance(main.id) : 0
    const month = ym(today)
    const prevMonth = addMonths(month, -1)
    const prevEnd = `${prevMonth}-${String(lastDayOfMonth(prevMonth)).padStart(2, '0')}`
    const startBal = main ? fromCents(balancesAt([main], txs, prevEnd).get(main.id)) : 0
    const day = Number(today.slice(8, 10))
    // Spese vive: senza la categoria Costi finanziari (interessi, commissioni, bolli).
    const live = liveMonth({ txs, categories, today, limit: spendingLimit(settings) })
    const liveTxs = live.finId ? txs.filter((t) => t.kind !== 'spesa' || rootCategory(catsById, t.category_id)?.id !== live.finId) : txs
    const spend = spendingByCategory(liveTxs, catsById, `${month}-01`, today)
    const prevSpend = spendingByCategory(liveTxs, catsById, `${prevMonth}-01`, `${prevMonth}-${String(Math.min(day, lastDayOfMonth(prevMonth))).padStart(2, '0')}`)
    const top = spend.rows.slice(0, 5)
    const rest = spend.rows.slice(5).reduce((s, r) => s + r.total, 0)
    const parts = top.map((r, i) => ({ label: r.name, value: r.total, color: DONUT_COLORS[i] }))
    if (rest > 0) parts.push({ label: 'Altro', value: rest, color: DONUT_COLORS[5] })
    const loans = accounts.filter((a) => a.kind === 'finanziamento' && !a.archived).map((a) => {
      const residual = -balance(a.id)
      return { ...a, residual, end: loanEnd(residual, a.tan, a.instalment, today)?.end }
    })
    const wallets = accounts.filter((a) => a.kind !== 'finanziamento' && !a.archived)
    return { catsById, accById, balance, main, mainBal, startBal, live, spend, prevSpend, parts, loans, prevMonth, wallets }
  }, [accounts, categories, txs, settings, today])
  // Quanto si può ancora spendere restando dentro il fido, con gli impegni già noti (pagina "Flusso di cassa").
  const skipped = settings?.skipped_forecasts
  const cf = useMemo(() => cashflow({ accounts, categories, txs, today, rules, skipped }), [accounts, categories, txs, today, rules, skipped])
  const flow = cf.budget
  // Gli stessi "prossimi movimenti sul conto" della pagina Flusso di cassa (carte comprese), nei prossimi 30 giorni.
  const next = cf.items.filter((it) => it.date <= addDays(today, 30))
  const liveCard = <LiveCard live={m.live} flow={null} go={go} onLimit={onLimit} wide={false} />

  const p = PERIODS.find((x) => x.id === period)
  const series = useMemo(() => (m.main ? dailySeries(m.main, txs, addDays(today, -p.days), today) : []), [m.main, txs, today, p.days])

  const overdraft = m.main ? Number(m.main.overdraft) || 0 : 0
  const available = m.mainBal + overdraft
  const used = overdraft > 0 ? Math.min(1, Math.max(0, -m.mainBal / overdraft)) : 0
  const diff = m.mainBal - m.startBal

  const spendDiff = m.prevSpend.total - m.spend.total
  const maxBar = Math.max(m.spend.total, m.prevSpend.total) || 1

  const checksBlock = <ChecksCard data={data} today={today} onEdit={onEdit} onConfirm={onConfirm} />
  const chart = (
    <>
    <div style={{ minHeight: 36, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 12 }}>
      <span style={{ fontSize: 15, fontWeight: 600 }}>Saldo del conto</span>
      <div className="segs" role="tablist" aria-label="Periodo">
        {PERIODS.map((x) => (
          <button key={x.id} type="button" role="tab" aria-selected={x.id === period} className={x.id === period ? 'seg on' : 'seg'} onClick={() => setPeriod(x.id)}>
            <span className="desk-only">{x.label}</span><span className="mob-only">{x.short}</span>
          </button>
        ))}
      </div>
    </div>
    <BalanceChart series={series} limit={overdraft > 0 ? -overdraft : null} />
    </>
  )
  const actions = (
    <div className="actions" style={{ display: 'flex', gap: 10 }}>
      <button type="button" className="act c-rosso" onClick={() => onNew('spesa')}><Icon name="down" />Spesa</button>
      <button type="button" className="act c-verde" onClick={() => onNew('entrata')}><Icon name="up" />Entrata</button>
      <button type="button" className="act c-blu" onClick={() => onNew('giroconto')}><Icon name="swap" />Giroconto</button>
    </div>
  )
  const chipFor = (it) => {
    if (it.group === 'entrate') {
      const c = it.rootId && m.catsById.get(it.rootId)
      return c ? <CatChip root={c} /> : <span className="chip c-verde"><Icon name="up" /></span>
    }
    if (it.group === 'spese') return <span className="chip c-rosso"><Icon name="down" /></span>
    const a = m.accById.get(it.accountId)
    const v = a ? accountVisual(a) : { icon: 'bank', chip: 'c-blu' }
    return <span className={`chip ${v.chip}`}><Icon name={v.icon} /></span>
  }
  const arrivo = (
    <section className="card pad">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 className="h">In arrivo sul conto</h2>
        <a className="lnk" href="#/flusso" onClick={() => window.scrollTo(0, 0)}>Flusso di cassa</a>
      </div>
      <div className="sb" style={{ marginBottom: 6 }}>carte comprese, e quanto resta dopo ognuno</div>
      {next.length === 0 && <div className="empty">Nessun movimento atteso</div>}
      {next.slice(0, 5).map((it, i) => (
        <div className="row" key={`${it.date}-${i}`}>
          {chipFor(it)}
          <div className="txt"><div className="nm">{it.label}</div><div className="sb">{relativeDay(it.date, today)} · poi {euro(it.after, { decimals: false })}</div></div>
          <div className="am" style={it.dir === 'in' ? { color: 'var(--pos)' } : undefined}>{it.dir === 'in' ? '+' : '−'}{euro(it.amount, { decimals: false }).replace('−', '')}</div>
        </div>
      ))}
    </section>
  )
  const spese = (
    <section className="card pad">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 className="h">Dove vanno le spese vive</h2>
        <a className="lnk" href="#/andamento?vista=categorie">Per categoria</a>
      </div>
      <div className="sb">per categoria, senza interessi e commissioni, al {Number(today.slice(8, 10))} {monthName(Number(today.slice(5, 7)))}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginTop: 14 }}>
        <Donut parts={m.parts}>
          <div style={{ fontSize: 21, lineHeight: '24px', fontWeight: 700, letterSpacing: '-0.02em' }}>{euro(m.spend.total, { decimals: false })}</div>
          <div style={{ fontSize: 12, color: 'var(--mute)' }}>spesi</div>
        </Donut>
        <div style={{ flex: 1, minWidth: 0 }}>
          {m.parts.length === 0 && <div className="sb">Nessuna spesa questo mese</div>}
          {m.parts.map((x) => (
            <div className="lg" key={x.label}><i style={{ background: x.color }} /><span>{x.label}</span><b>{euro(x.value, { decimals: false })}</b></div>
          ))}
        </div>
      </div>
      <div style={{ marginTop: 18, borderRadius: 18, background: 'var(--soft)', padding: '14px 16px' }}>
        <div style={{ fontSize: 14, fontWeight: 600 }}>
          {spendDiff >= 0 ? `${euro(spendDiff, { decimals: false })} in meno di ${monthName(Number(m.prevMonth.slice(5)))}` : `${euro(-spendDiff, { decimals: false })} in più di ${monthName(Number(m.prevMonth.slice(5)))}`}
        </div>
        <div style={{ fontSize: 12, color: 'var(--mute)', marginTop: 1 }}>confronto allo stesso giorno del mese</div>
        {[[monthName(Number(today.slice(5, 7))).slice(0, 3), m.spend.total, 'var(--acc)'], [monthName(Number(m.prevMonth.slice(5))).slice(0, 3), m.prevSpend.total, 'var(--bar2)']].map(([l, v, c]) => (
          <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8, fontSize: 12 }}>
            <span style={{ width: 28, color: 'var(--mute)' }}>{l}</span>
            <div className="track" style={{ flex: 1 }}><i style={{ width: `${(v / maxBar) * 100}%`, background: c }} /></div>
            <span style={{ width: 56, textAlign: 'right', fontWeight: 600 }}>{euro(v, { decimals: false })}</span>
          </div>
        ))}
      </div>
    </section>
  )
  const flowW = flow.windows[0]
  const big = next.filter((it) => it.dir === 'out' && it.date <= flowW.until).sort((a, b) => b.amount - a.amount)[0]
  const puoi = (
    <a className="card kpi kpi-link" href="#/flusso" onClick={() => window.scrollTo(0, 0)}>
      <div className="kpi-h"><span className="mute">Puoi spendere</span><Icon name="right" size={18} /></div>
      <Money className={`kpi-big${flow.short ? ' warn' : ''}`} value={Math.max(0, flowW.amount)} />
      <div className="kpi-lead">fino al {dayMonth(flowW.until)}, restando dentro il fido</div>
      {big && <div className="kpi-note">Il {dayMonth(big.date)} esce {big.label}: <b>{euro(big.amount)}</b></div>}
      <div className="sb kpi-foot">{flow.short ? `Dal ${dayMonth(flow.short.date)} mancano ${euro(flow.short.amount, { decimals: false })}` : `Disponibile oggi sul conto ${euro(flow.available)}, meno quello che esce fino al ${dayMonth(flowW.until)}`}</div>
    </a>
  )
  const contoTile = m.main && (
    <div className="card kpi kpi-link">
      <a className="kpi-h cover" href={`#/movimenti?conto=${m.main.id}`} onClick={() => window.scrollTo(0, 0)}><span className="mute">{m.main.name}</span><Icon name="right" size={18} /></a>
      <BalanceToggle account={m.main} balance={m.mainBal} className="kpi-tog">
        {(value, available) => (
          <>
            <Money className="kpi-big" value={value} />
            {hasOverdraft(m.main) && <span className="bal-lbl"><Icon name="swap" size={14} />{available ? 'Saldo disponibile' : 'Saldo'}</span>}
          </>
        )}
      </BalanceToggle>
      {overdraft > 0 && <div className="track" style={{ margin: '6px 0 4px' }}><i style={{ width: `${used * 100}%` }} /></div>}
      <div className="kpi-lead">{overdraft > 0 ? `Fido di ${euro(overdraft, { decimals: false })} usato al ${Math.round(used * 100)}%` : 'saldo del conto'}</div>
      <div className="sb kpi-foot">{euro(diff, { sign: true })} sul conto da inizio mese</div>
    </div>
  )
  const recent = <RecentCard data={data} today={today} onEdit={onEdit} count={6} />
  // Prima i conti, poi le carte, poi i debiti (il Rotativo, che riceve solo giroconti, sta coi finanziamenti).
  const cashIds = new Set(cf.cashIds)
  const rank = (a) => (a.kind === 'conto' && (cashIds.has(a.id) || a.wallet) ? 0 : a.kind === 'carta_revolv' ? 1 : 2)
  const carousel = (
    <div className="acc-strip" aria-label="Conti e carte">
      {[...m.wallets].sort((x, y) => rank(x) - rank(y)).concat(m.loans).map((a) => {
        const v = accountVisual(a)
        return (
          <div key={a.id} className="acc-tile">
            <a className="cover" href={`#/movimenti?conto=${a.id}`} onClick={() => window.scrollTo(0, 0)}>
              <span className={`chip sm ${v.chip}`}><Icon name={v.icon} size={18} /></span>
              <span className="nm">{a.name}</span>
            </a>
            <BalanceToggle account={a} balance={m.balance(a.id)}>
              {(value, available) => (
                <>
                  <Money className="am" value={value} />
                  {hasOverdraft(a) && <span className="bal-lbl"><Icon name="swap" size={12} />{available ? 'disponibile' : 'saldo'}</span>}
                </>
              )}
            </BalanceToggle>
          </div>
        )
      })}
    </div>
  )

  if (!wide) {
    const blocks = { puoi, mese: liveCard, azioni: actions, grafico: <section className="chart-col">{chart}</section>, arrivo, recenti: recent, spese }
    const meta = {
      puoi: { title: 'Puoi spendere', sub: `${euro(Math.max(0, flowW.amount), { decimals: false })} fino al ${dayMonth(flowW.until)}`, icon: 'trend', chip: 'c-blu' },
      mese: { title: 'Spese vive del mese', sub: `${euro(m.live.spent, { decimals: false })} di ${euro(m.live.limit, { decimals: false })}`, icon: 'pie', chip: 'c-verde' },
      azioni: { title: 'Pulsanti', sub: 'spesa, entrata, giroconto', icon: 'plus', chip: 'c-arancio' },
      grafico: { title: 'Grafico del saldo', sub: 'andamento del conto', icon: 'trend', chip: 'c-viola' },
      arrivo: { title: 'In arrivo sul conto', sub: `${next.length} movimenti nei prossimi 30 giorni`, icon: 'calendar', chip: 'c-arancio' },
      recenti: { title: 'Ultimi movimenti', sub: 'gli ultimi che hai inserito', icon: 'list', chip: 'c-teal' },
      spese: { title: 'Dove vanno le spese vive', sub: `${euro(m.spend.total, { decimals: false })} spesi`, icon: 'pie', chip: 'c-rosa' },
    }
    return <PhoneHome blocks={blocks} meta={meta} layout={layout} onLayout={onLayout} top={<>{carousel}{checksBlock}</>} />
  }

  return (
    <>
      {checksBlock}
      <div className="grid g-kpi">
        {puoi}
        {liveCard}
        {contoTile}
      </div>
      <div className="grid g-hero">
        <section className="card hero">
          <div className="chart-col" style={{ flex: 1, minWidth: 0 }}>{chart}</div>
          {actions}
        </section>
        {arrivo}
      </div>
      <div className="grid g-home3">
        {recent}
        {spese}
      </div>
    </>
  )
}
