import Andamento from './Andamento.jsx'

/**
 * Situazione patrimoniale: patrimonio netto con i beni, e i debiti uno per uno
 * (toccando una carta si aprono i suoi dati, gli altri aprono i movimenti).
 * Conti e carte con i saldi stanno in Home; entrate e uscite mese per mese in Flusso di cassa.
 */
export default function Patrimonio({ data, today, go, onAssets, showToast, onEditCard }) {
  return <Andamento part="worth" data={data} today={today} go={go} onAssets={onAssets} showToast={showToast} onEditCard={onEditCard} />
}
