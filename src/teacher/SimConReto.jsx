// El simulador con su reto (challenges.js): dice cuándo se logra, sin contar
// intentos. Las lecturas se miran recién cuando alguien toca el simulador, para
// no felicitar por lo que ya venía puesto. `destino` (opcional) es dónde se
// muestra el resultado: en el proyector, el pie, que siempre está a la vista.
import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import SimLoader from '../components/topics/SimLoader.jsx';
import { pickLang } from '../curriculum/topics/recorrido.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { alCambiar, evaluarReto, esSiONo } from '../student/reto.js';
import { Button } from '../ui/kit.jsx';

const numero = valor => (Math.round(valor * 100) / 100).toLocaleString('es-PY');
const acercar = nodo => nodo?.scrollIntoView({ block: 'nearest' });

export default function SimConReto({ sim, reto, panel = 'te-vista-sim', destino = null }) {
  const { t, language } = useTranslation();
  const [lectura, setLectura] = useState(null);
  const [como, setComo] = useState(false);
  const tocado = useRef(false);
  const tocar = () => { tocado.current = true; };
  const evaluacion = reto ? evaluarReto(reto, lectura) : null;
  const medida = () => {
    const con = valor => `${numero(valor)} ${reto.unit ?? ''}`.trim();
    return t('te.proy.medida', { valor: con(evaluacion.valor), objetivo: con(evaluacion.objetivo) });
  };

  const resultado = reto && <div className="te-proy-estado" role="status">
    {evaluacion?.estado === 'logrado' ? <span className="te-proy-logrado">{pickLang(reto.success, language) || t('te.proy.logrado')}</span>
      : evaluacion?.estado === 'datos' ? t('te.proy.datos', { datos: pickLang(reto.data, language) })
      : evaluacion?.estado === 'cerca' || (evaluacion && esSiONo(reto)) ? pickLang(reto.near, language)
        : evaluacion ? medida() : null}
  </div>;

  return <>
    <div className={panel} onPointerDownCapture={tocar} onKeyDownCapture={tocar} onInputCapture={tocar}>
      <SimLoader sim={sim} simple onReading={reto ? datos => { if (tocado.current) setLectura(previa => datos ?? alCambiar(reto, previa)); } : undefined} />
    </div>
    {resultado && (destino ? createPortal(resultado, destino) : resultado)}
    {reto?.how && <div className="te-acciones">
      <Button kind="quiet" aria-expanded={como} onClick={() => setComo(open => !open)}>{t(como ? 'te.proy.ocultar' : 'te.proy.como')}</Button>
    </div>}
    {como && reto?.how && <p className="te-proy-como" ref={acercar}>{pickLang(reto.how, language)}</p>}
  </>;
}
