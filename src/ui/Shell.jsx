// Estructura común: encabezado, lugares (arriba en computadora, abajo en el
// celular), aviso de sin internet y pie. Pocas puertas: tres lugares y Ayuda
// para el estudiante; cuatro y Ayuda para el docente.
import { useEffect, useRef } from 'react';
import Avatar from '../components/Avatars.jsx';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { homeRoute } from '../utils/appRoute.js';
import { useApp } from './AppContext.jsx';
import { Icono, LanguageSwitch, ThemeSwitch, Logo, linkTo } from './kit.jsx';

const PLACES = {
  alumno: [{ page: 'camino' }, { page: 'mochila' }, { page: 'clase' }],
  maestro: [{ page: 'hoy' }, { page: 'grupo', also: ['mensajes'] }, { page: 'biblioteca' }, { page: 'crear' }],
};

const isHere = (place, page) => place.page === page || place.also?.includes(page);

function Places({ places, page, t }) {
  return places.map(place => <a key={place.page} href={linkTo([place.page])} aria-current={isHere(place, page) ? 'page' : undefined}>
    <Icono name={place.page} /><span>{t(`ui.nav.${place.page}`)}</span>
  </a>);
}

export function Footer() {
  const { t } = useTranslation();
  return <footer className="pf-pie"><div className="pf-wrap"><span>{t('ui.creditos')}</span><a href={linkTo(['acerca'])}>{t('ui.acerca')}</a></div></footer>;
}

function OfflineNote() {
  const { t } = useTranslation();
  const { online, route } = useApp();
  if (online || route.page === 'sin-internet') return null;
  return <div className="pf-sin-senal" role="status"><div className="pf-wrap"><Icono name="sinsenal" size={20} /><p>{t('ui.sinSenal')} <a href={linkTo(['sin-internet'])}>{t('ui.sinSenalMas')}</a></p></div></div>;
}

/** Lleva el foco al contenido cuando cambia la pantalla (lectores de pantalla y teclado). */
function Main({ children }) {
  const { route } = useApp();
  const ref = useRef(null);
  const first = useRef(true);
  const screen = `${route.page}/${route.id ?? ''}`;
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    ref.current?.focus({ preventScroll: true });
  }, [screen]);
  return <main id="contenido" className="pf-main" ref={ref} tabIndex={-1}>{children}</main>;
}

export default function Shell({ children }) {
  const { t } = useTranslation();
  const { user, route, notifications } = useApp();
  const places = PLACES[user.role] ?? PLACES.alumno;
  const news = notifications.count;
  const skip = () => { const main = document.getElementById('contenido'); main?.focus(); main?.scrollIntoView(); };
  return <div className="pf-app has-barra">
    <button type="button" className="pf-saltar" onClick={skip}>{t('ui.saltar')}</button>
    <header className="pf-encabezado pf-sobre-noche"><div className="pf-wrap">
      <Logo href={linkTo([homeRoute(user.role).page])} />
      <nav className="pf-lugares" aria-label={t('ui.lugares')}><Places places={places} page={route.page} t={t} /></nav>
      <div className="pf-encabezado-fin">
        <a className="pf-ayuda-boton" href={linkTo(['ayuda'])} aria-current={route.page === 'ayuda' ? 'page' : undefined}><Icono name="ayuda" size={20} />{t('ui.nav.ayuda')}</a>
        {news > 0 && <button type="button" className="pf-icono-boton" onClick={notifications.show} aria-label={t('ui.avisos', { n: news })}><Icono name="aviso" /><span className="pf-punto" /></button>}
        <LanguageSwitch /><ThemeSwitch />
        <a className="pf-avatar-boton" href={linkTo(['perfil'])} aria-label={t('ui.nav.perfil')} aria-current={route.page === 'perfil' ? 'page' : undefined}>
          {user.guest ? <Icono name="persona" /> : <Avatar id={user.avatar} name={user.name} size={36} />}
        </a>
      </div>
    </div></header>
    <OfflineNote />
    <Main>{children}</Main>
    <Footer />
    <nav className="pf-barra" aria-label={t('ui.lugares')}>
      <Places places={places} page={route.page} t={t} />
      <a className="is-ayuda" href={linkTo(['ayuda'])} aria-current={route.page === 'ayuda' ? 'page' : undefined}><Icono name="ayuda" /><span>{t('ui.nav.ayuda')}</span></a>
    </nav>
  </div>;
}

/** Antes de entrar: solo la marca y el idioma. `actions` va a la derecha. */
export function OpenShell({ children, actions }) {
  const { t } = useTranslation();
  const skip = () => { const main = document.getElementById('contenido'); main?.focus(); main?.scrollIntoView(); };
  return <div className="pf-app">
    <button type="button" className="pf-saltar" onClick={skip}>{t('ui.saltar')}</button>
    <header className="pf-encabezado pf-sobre-noche"><div className="pf-wrap">
      <Logo href={linkTo(['bienvenida'])} />
      <div className="pf-encabezado-fin">{actions}<LanguageSwitch /><ThemeSwitch /></div>
    </div></header>
    <OfflineNote />
    <Main>{children}</Main>
    <Footer />
  </div>;
}
