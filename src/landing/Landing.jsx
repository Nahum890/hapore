// La portada (ruta «/»), para familias, direcciones, docentes y jurado. Carga
// aparte de la app: no usa useApp() ni nada de afuera. La app vive en /demo.
import { useEffect, useRef } from 'react';
import '../ui/pyfis.css'; // antes que todo: las hojas propias se apoyan en esta
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { Button, Lamina, LanguageSwitch, ThemeSwitch, Logo } from '../ui/kit.jsx';
import Equipo from '../ui/Equipo.jsx';
import LineMap from '../ui/LineMap.jsx';
import { contentById } from '../curriculum/route.js';
import { PILOT } from '../config/pilot.js';
import { APP_VERSION_LABEL } from '../version.js';
import ViajeColectivo from '../entry/ViajeColectivo.jsx';
import './Landing.css';

export const APK_URL = '/downloads/PyFis-IA-Demo-1.0.apk';
const APK_SIZE = '3,8 MB';
const app = ruta => `/demo#/${ruta}`;
const SIN_CUENTA = '/demo?sin-cuenta#/camino';
// La primera lámina va grande; las otras, en renglones.
const COSAS = ['caida-libre', 'movimiento-circular', 'pascal', 'potencia'];

export default function Landing() {
  const { t, language } = useTranslation();
  const principal = useRef(null);
  useEffect(() => { document.title = 'PyFis · Física en castellano y en jopara'; }, []);

  const texto = par => (language === 'es' ? par.es : par.gn ?? par.es);
  const saltar = () => { principal.current?.focus(); principal.current?.scrollIntoView(); };
  const enClase = [
    [t('en.portada.c1'), t('en.portada.c1t')], [t('en.portada.c2'), t('en.portada.c2t')], [t('en.portada.c3'), t('en.portada.c3t')],
  ];

  return <div className="pf-app ld">
    <button type="button" className="pf-saltar" onClick={saltar}>{t('ui.saltar')}</button>
    <header className="pf-encabezado pf-sobre-noche"><div className="pf-wrap">
      <Logo href="/" />
      <div className="pf-encabezado-fin">
        <a className="ld-entrar" href={app('entrar')}>{t('en.portada.entrar')}</a>
        <LanguageSwitch /><ThemeSwitch />
      </div>
    </div></header>

    <main id="contenido" tabIndex={-1} ref={principal}>
      <section className="ld-primero">
        <div className="pf-wrap ld-titular">
          <h1>{t('en.bienvenida.titulo')}</h1>
          <p className="pf-lead">{t('en.portada.lead')}</p>
          <Button kind="secondary" href={SIN_CUENTA}>{t('en.portada.abrir')}</Button>
        </div>
        <ViajeColectivo extras={<Button kind="secondary" href={SIN_CUENTA} iconEnd="seguir">{t('en.portada.seguir')}</Button>} />
      </section>

      <section className="pf-banda pf-banda-papel" aria-labelledby="ld-linea">
        <div className="pf-wrap ld-pila">
          <h2 id="ld-linea" className="pf-h2">{t('en.portada.lineaT')}</h2>
          <p className="pf-lead">{t('en.portada.lineaLead')}</p>
          <LineMap href={id => app(`camino/${id}`)} label={t('en.portada.lineaT')} />
        </div>
      </section>

      <section className="pf-banda" aria-labelledby="ld-cosas">
        <div className="pf-wrap ld-pila">
          <h2 id="ld-cosas" className="pf-h2">{t('en.portada.cosasT')}</h2>
          <p className="pf-lead">{t('en.portada.cosasLead')}</p>
          <ul className="ld-cosas">
            {COSAS.map(id => {
              const contenido = contentById(id);
              return <li key={id}><a href={app(`camino/${id}`)}>
                <Lamina id={id} />
                <span><small>{texto(contenido.short)}</small><b>{texto(contenido.question)}</b></span>
              </a></li>;
            })}
          </ul>
        </div>
      </section>

      <section className="pf-banda pf-banda-noche" aria-labelledby="ld-clase">
        <div className="pf-wrap ld-dos">
          <div className="ld-pila">
            <h2 id="ld-clase" className="pf-h2">{t('en.portada.claseT')}</h2>
            <p className="pf-lead">{t('en.portada.claseLead')}</p>
          </div>
          <dl className="ld-renglones">
            {enClase.map(([nombre, detalle]) => <div key={nombre}><dt>{nombre}</dt><dd>{detalle}</dd></div>)}
          </dl>
        </div>
      </section>

      <section className="pf-banda pf-banda-arena" aria-labelledby="ld-celular">
        <div className="pf-wrap ld-dos">
          <div className="ld-pila">
            <h2 id="ld-celular" className="pf-h2">{t('en.portada.celularT')}</h2>
            <p>{t('en.portada.sinred')}</p>
            <p>{t('en.portada.apkTexto')}</p>
            <Button kind="secondary" href={APK_URL} download icon="bajar">{t('en.portada.apkBoton')}</Button>
            <p className="pf-chico">{t('en.portada.apkDato', { size: APK_SIZE })}</p>
          </div>
          <div className="ld-pila">
            <h2 className="pf-h2">{t('en.portada.datosT')}</h2>
            <p>{t('en.portada.datos')}</p>
            <a href={app('datos')}>{t('en.portada.datosMas')}</a>
          </div>
        </div>
      </section>
    </main>

    <footer className="pf-banda pf-banda-noche">
      <div className="pf-wrap ld-dos">
        <div className="ld-pila">
          <h2 className="pf-h2">{t('en.portada.equipoT')}</h2>
          <Equipo />
          <p className="pf-chico">{t('ui.creditos')}</p>
        </div>
        <nav className="ld-enlaces" aria-label={t('en.portada.enlaces')}>
          <h2 className="pf-h3">{t('en.portada.enlaces')}</h2>
          {PILOT.activo && <a href={app('piloto')}>{t('ui.nav.piloto')}</a>}
          <a href={app('guia')}>{t('ui.nav.guia')}</a>
          <a href={app('datos')}>{t('ui.nav.datos')}</a>
          <a href={app('acerca')}>{t('ui.nav.acerca')}</a>
          <span>{APP_VERSION_LABEL}</span>
        </nav>
      </div>
    </footer>
  </div>;
}
