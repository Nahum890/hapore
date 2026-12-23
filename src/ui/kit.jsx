// Piezas comunes de PyFis. Los estilos están en ui/pyfis.css (clases .pf-*).
import { useEffect, useId, useRef } from 'react';
import { formatRoute } from '../utils/appRoute.js';
import { stationOf } from '../curriculum/route.js';
import { pickLang } from '../i18n/pickLang.js';
import { useTema } from './tema.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { useSpeechSynthesis } from '../hooks/useSpeech.js';
import { laminaFor } from './laminas.js';

const cx = (...names) => names.filter(Boolean).join(' ');

/* ---------- Íconos de línea (trazo 2, esquinas rectas) ---------- */

const ICONS = {
  camino: <><path d="M4 6h16M4 18h16" /><circle cx="8" cy="6" r="2.4" fill="var(--pf-fondo-icono, none)" /><circle cx="15" cy="18" r="2.4" fill="var(--pf-fondo-icono, none)" /></>,
  mochila: <><path d="M6 20V10a6 6 0 0 1 12 0v10z" /><path d="M9 4.6V3h6v1.6M6 13h12M9.5 13v3h5v-3" /></>,
  clase: <><path d="M3 5h18v11H3z" /><path d="M8 20l2-4M16 20l-2-4M7 12l3-3 2.5 2L17 8" /></>,
  ayuda: <><path d="M4 5h16v11h-8l-4 4v-4H4z" /><path d="M9.8 8.7a2.2 2.2 0 1 1 3 2.1c-.6.3-.8.6-.8 1.2M12 14v.1" /></>,
  hoy: <><path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" /><path d="M8.5 14.5l2.3 2.3 4.4-4.4" /></>,
  grupo: <><circle cx="9" cy="8.5" r="3" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0" /><path d="M15.5 5.9a3 3 0 0 1 0 5.3M17 14.3a5.5 5.5 0 0 1 3.5 4.7" /></>,
  biblioteca: <><path d="M4 5h5v15H4zM9 5h4v15H9z" /><path d="M14.2 6.3l3.9-1 3.4 13.9-3.9 1z" /></>,
  crear: <><path d="M12 5v14M5 12h14" /></>,
  mensajes: <><path d="M3.5 6h17v12h-17z" /><path d="M3.5 7l8.5 6.5L20.5 7" /></>,
  volver: <path d="M19 12H5M11 6l-6 6 6 6" />,
  seguir: <path d="M5 12h14M13 6l6 6-6 6" />,
  jugar: <path d="M8 5l11 7-11 7z" />,
  pausa: <path d="M8 5v14M16 5v14" />,
  repetir: <><path d="M4.5 12a7.5 7.5 0 1 0 2.3-5.4" /><path d="M4 4v4.5h4.5" /></>,
  caso: <><path d="M5 4h14v16H5z" /><path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4" /></>,
  teoria: <><path d="M12 6.5C10 5 7 4.7 3.5 5v13.5c3.5-.3 6.5 0 8.5 1.5 2-1.5 5-1.8 8.5-1.5V5C17 4.7 14 5 12 6.5zM12 6.5V20" /></>,
  ejercicio: <><path d="M4 20l1-4L16 5l3 3L8 19z" /><path d="M13.5 7.5l3 3" /></>,
  comprobar: <><path d="M4 4h16v16H4z" /><path d="M8 12.2l2.7 2.7L16 9.5" /></>,
  tarjetas: <><path d="M4 8h12v12H4z" /><path d="M8 8V4h12v12h-4" /></>,
  bien: <><circle cx="12" cy="12" r="9" /><path d="M7.8 12.4l2.9 2.9 5.5-5.7" /></>,
  casi: <><path d="M12 3.5l9 16H3z" /><path d="M12 10v4.5M12 17v.1" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5.5M12 7.5v.1" /></>,
  pista: <><path d="M9 17.5h6M10 20.5h4" /><path d="M8.8 14.5a6 6 0 1 1 6.4 0v3H8.8z" /></>,
  escuchar: <><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" /><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /></>,
  detener: <path d="M7 7h10v10H7z" />,
  buscar: <><circle cx="10.5" cy="10.5" r="6" /><path d="M15 15l5 5" /></>,
  sinsenal: <><path d="M4 9.5a12 12 0 0 1 16 0M7 12.8a7.5 7.5 0 0 1 10 0M10 16a3 3 0 0 1 4 0M12 19v.1" /><path d="M4 4l16 16" /></>,
  bajar: <path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" />,
  imprimir: <><path d="M7 9V4h10v5M7 17H4V9h16v8h-3" /><path d="M7 14h10v6H7z" /></>,
  proyectar: <><path d="M3 5h18v11H3z" /><path d="M12 16v4M8.5 20h7M10 8.5v4l3.5-2z" /></>,
  casa: <path d="M4 11l8-6.5 8 6.5M6.5 9.5V19.5h11V9.5M10 19.5V14h4v5.5" />,
  sol: <><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" /></>,
  luna: <path d="M20 14.6A8.6 8.6 0 0 1 9.4 4 8.6 8.6 0 1 0 20 14.6z" />,
  candado: <><path d="M5 11h14v9H5z" /><path d="M8 11V8a4 4 0 0 1 8 0v3M12 15v2" /></>,
  persona: <><circle cx="12" cy="8.5" r="3.5" /><path d="M5 20a7 7 0 0 1 14 0" /></>,
  salir: <path d="M14 4.5h5v15h-5M10 8l-4 4 4 4M6 12h9" />,
  cerrar: <path d="M6 6l12 12M18 6L6 18" />,
  abajo: <path d="M6 9.5l6 6 6-6" />,
  aviso: <><path d="M18 9a6 6 0 0 0-12 0c0 7-2.5 7-2.5 9h17c0-2-2.5-2-2.5-9" /><path d="M10 21h4" /></>,
  pantalla: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  elegir: <path d="M5 12.5l4.5 4.5L19 7.5" />,
};

export function Icono({ name, size = 24, className = '' }) {
  return <svg className={cx('pf-icono', className)} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true" focusable="false">{ICONS[name] ?? null}</svg>;
}

/* ---------- Marca ---------- */

/** La pelota al final de su tiro: una parábola de puntos. */
export function LogoMark({ size = 30 }) {
  return <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
    <g fill="var(--logo-puntos, #FFD166)"><circle cx="3.5" cy="25" r="1.7" /><circle cx="7" cy="17.2" r="1.9" /><circle cx="11.8" cy="11.6" r="2.1" /><circle cx="17.6" cy="9.2" r="2.3" /></g>
    <circle cx="25" cy="12.6" r="5.2" fill="#F26B3A" />
  </svg>;
}

export function Logo({ href = '#/', label }) {
  const { t } = useTranslation();
  return <a className="pf-logo" href={href} aria-label={label ?? t('ui.inicio')}><LogoMark />PyFis</a>;
}

export function LanguageSwitch({ claro = false }) {
  const { language, setLanguage, t } = useTranslation();
  return <div className={cx('pf-idioma', claro && 'is-claro')} role="group" aria-label={t('ui.idioma')}>
    <button type="button" lang="es" aria-pressed={language === 'es'} aria-label="Español" onClick={() => setLanguage('es')}>ES</button>
    <button type="button" lang="gn" aria-pressed={language !== 'es'} onClick={() => setLanguage('gn-jopara')}>Jopara</button>
  </div>;
}

/** Sol o luna: cambia entre claro y oscuro. En Perfil se puede volver a «Automático». */
export function ThemeSwitch() {
  const { t } = useTranslation();
  const { oscuro, elegirTema } = useTema();
  const texto = t(oscuro ? 'ui.tema.aClaro' : 'ui.tema.aOscuro');
  return <button type="button" className="pf-icono-boton pf-tema" title={texto} aria-label={texto} onClick={() => elegirTema(oscuro ? 'claro' : 'oscuro')}><Icono name={oscuro ? 'sol' : 'luna'} size={22} /></button>;
}

/* ---------- Botones y navegación ---------- */

/** `to` = [página, id, momento] arma el enlace interno; `href` va tal cual. */
export const linkTo = ([page, id, moment]) => formatRoute({ page, id, moment });

export function Button({ kind = 'primary', to, href, icon, iconEnd, block = false, className, children, type = 'button', ...rest }) {
  const names = cx('pf-btn', `pf-btn-${kind}`, block && 'pf-btn-block', className);
  const body = <>{icon && <Icono name={icon} size={22} />}<span>{children}</span>{iconEnd && <Icono name={iconEnd} size={22} />}</>;
  if (to || href) return <a className={names} href={href ?? linkTo(to)} {...rest}>{body}</a>;
  return <button type={type} className={names} {...rest}>{body}</button>;
}

export function BackLink({ to, href, onClick, children }) {
  const { t } = useTranslation();
  const body = <><Icono name="volver" size={20} />{children ?? t('ui.volver')}</>;
  if (to || href) return <a className="pf-volver" href={href ?? linkTo(to)} onClick={onClick}>{body}</a>;
  return <button type="button" className="pf-volver" onClick={onClick}>{body}</button>;
}

/** Encabezado de página: título, una frase y, si hace falta, acciones. */
export function PageHead({ title, lead, back, children }) {
  return <header className="pf-pagina-cabeza">
    {back && <div>{back}</div>}
    <div className="pf-pagina-cabeza-fila"><h1 className="pf-h1">{title}</h1>{children && <div className="pf-fila">{children}</div>}</div>
    {lead && <p className="pf-lead">{lead}</p>}
  </header>;
}

/* ---------- Estación y estado ---------- */

export function Plate({ station }) {
  const { language } = useTranslation();
  if (!station) return null;
  return <span className="pf-plate" data-tono={station.tone}><b>{station.n}</b><span>{pickLang(station.name, language)}</span></span>;
}

/** Nuevo, en curso o hecho: cambia la forma, no solo el color. */
export function StateMark({ state = 'nuevo', label = true }) {
  const { t } = useTranslation();
  const text = t(`ui.estado.${state}`);
  return <><svg className="pf-marca" viewBox="0 0 22 22" aria-hidden="true" focusable="false">
    <circle cx="11" cy="11" r="8.5" fill={state === 'hecho' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.5" />
    {state === 'en-curso' && <circle cx="11" cy="11" r="3.6" fill="currentColor" />}
    {state === 'hecho' && <path d="M6.8 11.3l2.9 2.9 5.4-5.7" fill="none" stroke="var(--pf-fondo)" strokeWidth="2.3" />}
  </svg><span className={label ? undefined : 'pf-oculto'}>{text}</span></>;
}

/* ---------- Filas ---------- */

export function Rows({ children, className, ...rest }) {
  return <ul className={cx('pf-filas', className)} {...rest}>{children}</ul>;
}

/** Una fila de lista. Con `to`, `href` u `onClick` es un enlace o un botón. */
export function Row({ to, href, onClick, icon, lead, tone, title, text, end, children, ...rest }) {
  const body = <>
    {lead ?? (icon && <span className="pf-renglon-icono" data-tono={tone}><Icono name={icon} /></span>)}
    <span className="pf-renglon-texto"><b>{title}</b>{text && <span>{text}</span>}</span>
    {(end || to || href || onClick) && <span className="pf-renglon-fin">{end}{(to || href || onClick) && <Icono name="seguir" size={20} />}</span>}
  </>;
  return <li>
    {to || href ? <a className="pf-renglon" href={href ?? linkTo(to)} onClick={onClick} {...rest}>{body}</a>
      : onClick ? <button type="button" className="pf-renglon" onClick={onClick} {...rest}>{body}</button>
        : <div className="pf-renglon" {...rest}>{body}</div>}
    {children}
  </li>;
}

/* ---------- Avisos, campos y elecciones ---------- */

const NOTICE_ICON = { casi: 'casi', bien: 'bien', info: 'info' };
/** tone: 'casi' (ámbar), 'bien' (verde), 'info' (celeste). Siempre con ícono y texto. */
export function Notice({ tone = 'info', title, icon, children, live = false, className }) {
  return <div className={cx('pf-aviso', tone !== 'info' && `pf-aviso-${tone}`, className)} role={live ? 'status' : undefined}>
    <Icono name={icon ?? NOTICE_ICON[tone] ?? 'info'} size={26} />
    <div className="pf-aviso-cuerpo">{title && <b>{title}</b>}{children}</div>
  </div>;
}

export function Field({ label, help, id: givenId, children }) {
  const autoId = useId();
  const id = givenId ?? autoId;
  const helpId = help ? `${id}-ayuda` : undefined;
  return <div className="pf-campo"><label htmlFor={id}>{label}</label>{children({ id, 'aria-describedby': helpId, className: 'pf-entrada' })}{help && <p id={helpId} className="pf-campo-ayuda">{help}</p>}</div>;
}

/** options: [{ id, label }]. */
export function Segmented({ label, options, value, onChange, className }) {
  return <div className={cx('pf-segmentos', className)} role="group" aria-label={label}>
    {options.map(option => <button key={option.id} type="button" aria-pressed={value === option.id} onClick={() => onChange(option.id)}>{option.label}</button>)}
  </div>;
}

/** Ventana modal nativa: cierra con Escape, con la X y con «atrás» en Android. Con `fixed` no se cierra. */
export function Sheet({ open, onClose, title, fixed = false, children }) {
  const { t } = useTranslation();
  const ref = useRef(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return undefined;
    if (open && !dialog.open) dialog.showModal?.();
    else if (!open && dialog.open) dialog.close();
    if (!open || fixed) return undefined;
    const onBack = event => { event.preventDefault(); onClose(); };
    window.addEventListener('pyfis:back', onBack);
    return () => window.removeEventListener('pyfis:back', onBack);
  }, [open, onClose, fixed]);
  const close = () => { if (!fixed) onClose(); };
  return <dialog ref={ref} className="pf-ventana" aria-labelledby={titleId} onCancel={event => { event.preventDefault(); close(); }} onClick={event => { if (event.target === ref.current) close(); }}>
    {open && <div className="pf-ventana-cuerpo">
      <div className="pf-ventana-cabeza"><h2 id={titleId} className="pf-h2">{title}</h2>{!fixed && <button type="button" className="pf-icono-boton" onClick={onClose} aria-label={t('ui.cerrar')}><Icono name="cerrar" /></button>}</div>
      {children}
    </div>}
  </dialog>;
}

/** Lugar vacío: qué va acá, para qué sirve y qué hacer ahora. */
export function Empty({ title, children, action }) {
  return <div className="pf-vacio"><h2 className="pf-h2">{title}</h2>{children}{action}</div>;
}

/* ---------- Lámina y lectura en voz alta ---------- */

/**
 * Ilustración de un contenido. `ground` prolonga la tierra colorada de borde a
 * borde de la banda. Es decorativa salvo que se pase `alt`.
 */
export function Lamina({ id, alt = '', ground = false, className, eager = false }) {
  const src = laminaFor(id);
  if (!src) return null;
  const image = <img className={cx('pf-lamina', className)} src={src} alt={alt} width="960" height="640" loading={eager ? 'eager' : 'lazy'} decoding="async" />;
  return ground ? <div className="pf-suelo" data-lamina={id}>{image}</div> : image;
}

/** Lee un texto en voz alta con la voz del aparato (si tiene). */
export function Listen({ text, id }) {
  const { t } = useTranslation();
  const speech = useSpeechSynthesis();
  if (!speech.supported || !text) return null;
  const speaking = speech.speakingId === id;
  return <Button kind="quiet" icon={speaking ? 'detener' : 'escuchar'} aria-pressed={speaking} onClick={() => speech.speak(text, id)}>{t(speaking ? 'ui.dejarDeEscuchar' : 'ui.escuchar')}</Button>;
}

export const stationTone = contentId => stationOf(contentId)?.tone;
