// Carga los simuladores aparte (no pesan en la primera pantalla de la app).
// `onReading` recibe las lecturas al terminar una corrida o al cambiar un
// resultado; `simple` (por defecto en los del recorrido) deja a la vista solo
// los controles principales.
import { lazy, Suspense } from 'react';
import { useTranslation } from '../../i18n/LanguageProvider.jsx';

const Registry = lazy(() => import('../../sims/index.js').then(module => ({
  default: ({ type, mode, onReading, simple }) => {
    const Component = module.SIMULATORS[type];
    return Component ? <Component key={`${type}-${mode ?? ''}`} mode={mode} onReading={onReading} simple={simple} /> : null;
  },
})));

export default function SimLoader({ sim, onReading, simple }) {
  const { t } = useTranslation();
  if (!sim) return null;
  return <Suspense fallback={<p className="topics-loading">{t('topics.loadingSim')}</p>}><Registry type={sim.type} mode={sim.mode} onReading={onReading} simple={simple} /></Suspense>;
}
