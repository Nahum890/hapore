// Elegir qué dar: la línea con los 13 contenidos en una ventana.
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { Sheet } from '../ui/kit.jsx';
import LineMap from '../ui/LineMap.jsx';

export default function ElegirContenido({ open, onClose, selected, dadas, onElegir }) {
  const { t } = useTranslation();
  const states = Object.fromEntries(dadas.map(id => [id, 'hecho']));
  return <Sheet open={open} onClose={onClose} title={t('te.hoy.elegirTitulo')}>
    <div className="te-ventana-linea">
      <LineMap states={states} selected={selected} data={id => (states[id] ? t('te.hoy.dada') : null)}
        onSelect={id => { onElegir(id); onClose(); }} />
    </div>
  </Sheet>;
}
