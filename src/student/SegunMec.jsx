// «Según el MEC», plegado: dónde aparece el contenido en el programa oficial.
import { useCallback, useEffect, useRef, useState } from 'react';
import '../components/topics/topics.css';
import MecSources from '../components/topics/MecSources.jsx';
import { SOURCES } from '../curriculum/sources.js';
import { pickLang, topicCurriculum } from '../curriculum/topics/recorrido.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { Button } from '../ui/kit.jsx';

export default function SegunMec({ contentId }) {
  const { t, language } = useTranslation();
  const [abierta, setAbierta] = useState(false);
  const antes = useRef(null);
  const lugares = topicCurriculum(contentId).placements.filter(lugar => lugar.course.base);
  const deTercero = lugares.filter(lugar => lugar.course.id === 'c3e');
  const mostrar = deTercero.length ? deTercero : lugares;
  const texto = valor => pickLang(valor, language);

  const cerrar = useCallback(() => {
    setAbierta(false);
    antes.current?.focus?.();
  }, []);
  // «Atrás» en Android cierra primero la ventana.
  useEffect(() => {
    if (!abierta) return undefined;
    const atras = evento => { evento.preventDefault(); cerrar(); };
    window.addEventListener('pyfis:back', atras);
    return () => window.removeEventListener('pyfis:back', atras);
  }, [abierta, cerrar]);

  return <details className="st-mec">
    <summary>{t('st.mec.titulo')}</summary>
    <div className="st-mec-cuerpo">
      {mostrar.length > 0 ? <ul>
        {mostrar.map(({ course, unit, capacity }) => <li key={`${course.id}-${unit.id}-${capacity.n}`}>
          <b>{texto(course.name)} · {texto(course.planName)} · {texto(unit.name)}</b>
          <p>«{capacity.text}»</p>
          <p className="pf-chico">{SOURCES.A.resolution} · {texto(SOURCES.A.short)}, {course.base.pages}</p>
        </li>)}
      </ul> : <p>{t('st.mec.sinDato')}</p>}
      <Button kind="quiet" onClick={() => { antes.current = document.activeElement; setAbierta(true); }}>{t('st.mec.fuentes')}</Button>
    </div>
    <MecSources open={abierta} onClose={cerrar} />
  </details>;
}
