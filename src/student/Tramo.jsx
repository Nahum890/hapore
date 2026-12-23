// Pestañas de texto para los cuatro momentos (enlaces) y números para avanzar
// dentro de uno (botones o marcas). Sin círculos: no son niveles de un juego.
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { Icono } from '../ui/kit.jsx';

function Cuerpo({ item, numero, hechoTexto }) {
  return <>
    {item.soloMarca && <span className="st-tramo-numero" aria-hidden="true">{numero}</span>}
    {item.done && <span className="st-tramo-hecho" aria-hidden="true">
      <svg width="14" height="14" viewBox="0 0 14 14" focusable="false"><path d="M2.5 7.3l3 3 6-6.3" fill="none" stroke="currentColor" strokeWidth="2.6" /></svg>
    </span>}
    {item.nota && !item.done && <span className="st-tramo-nota" aria-hidden="true"><Icono name="repetir" size={14} /></span>}
    <span className={item.soloMarca ? 'pf-oculto' : 'st-tramo-nombre'}>{item.label}</span>
    {item.done && <span className="pf-oculto">, {hechoTexto}</span>}
    {item.nota && !item.done && <span className="pf-oculto">, {item.nota}</span>}
  </>;
}

/** items: [{ id, label, done, current, href?, onClick?, soloMarca?, nota? }] */
export default function Tramo({ items, label, className = '' }) {
  const { t } = useTranslation();
  const hechoTexto = t('ui.estado.hecho');
  const Caja = items.some(item => item.href) ? 'nav' : 'div';
  return <Caja className={`st-tramo ${className}`} aria-label={label}>
    <ol>
      {items.map((item, index) => <li key={item.id} data-estado={item.done ? 'hecho' : 'nuevo'} data-actual={item.current ? 'si' : undefined}>
        {item.href ? <a href={item.href} aria-current={item.current ? 'page' : undefined}><Cuerpo item={item} numero={index + 1} hechoTexto={hechoTexto} /></a>
          : item.onClick ? <button type="button" aria-current={item.current ? 'step' : undefined} onClick={item.onClick}><Cuerpo item={item} numero={index + 1} hechoTexto={hechoTexto} /></button>
            : <span className="st-tramo-fijo" aria-current={item.current ? 'step' : undefined}><Cuerpo item={item} numero={index + 1} hechoTexto={hechoTexto} /></span>}
      </li>)}
    </ol>
  </Caja>;
}
