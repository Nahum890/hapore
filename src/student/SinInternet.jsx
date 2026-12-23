// «Sin internet»: el estado real. Nada de descargas simuladas: mira si la app ya
// quedó guardada (service worker y caché) y qué avance espera para subir.
import { Capacitor } from '@capacitor/core';
import { useCallback, useEffect, useState } from 'react';
import { getPendingProgress } from '../cloud/classCloud.js';
import { pendingTeacherSync } from '../cloud/teacherSyncQueue.js';
import { ROUTE_IDS } from '../curriculum/route.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { useApp } from '../ui/AppContext.jsx';
import { Button, Icono, Notice } from '../ui/kit.jsx';
import { estadoGuardado } from './guardado.js';
import './estudiante.css';

// Para estudiantes y para docentes: solo lo que de verdad anda sin señal.
const LISTAS = {
  alumno: { funciona: ['camino', 'simuladores', 'ejercicios', 'mochila', 'ayuda'], necesita: ['ayuda', 'clase'] },
  maestro: { funciona: ['contenidos', 'simuladores', 'ayuda'], necesita: ['ayuda', 'grupo'] },
};

/** Mira qué hay guardado en este aparato. */
async function revisar() {
  if (Capacitor.isNativePlatform()) return { nativa: true };
  const registro = await navigator.serviceWorker?.getRegistration?.();
  let archivos = 0;
  if (globalThis.caches) {
    for (const nombre of await caches.keys()) {
      if (!/precache/i.test(nombre)) continue;
      archivos += (await (await caches.open(nombre)).keys()).length;
    }
  }
  return { nativa: false, registrado: Boolean(registro), activo: Boolean(registro?.active), instalando: Boolean(registro?.installing || registro?.waiting), archivos };
}

export default function SinInternet() {
  const { t } = useTranslation();
  const { online, teacher, user } = useApp();
  const [datos, setDatos] = useState(null);
  const [pendiente, setPendiente] = useState(null);

  const mirar = useCallback(async () => {
    setDatos(null);
    try { setDatos(await revisar()); }
    catch { setDatos({ nativa: false, error: true }); }
    setPendiente(teacher ? (await Promise.resolve(pendingTeacherSync?.()))?.length > 0 : Boolean(getPendingProgress()));
  }, [teacher]);
  useEffect(() => { mirar(); }, [mirar]);
  // El service worker puede terminar de guardar mientras miramos.
  useEffect(() => {
    const servicio = navigator.serviceWorker;
    servicio?.addEventListener?.('controllerchange', mirar);
    return () => servicio?.removeEventListener?.('controllerchange', mirar);
  }, [mirar]);

  const estado = datos ? estadoGuardado(datos) : 'mirando';
  const { funciona, necesita } = LISTAS[teacher ? 'maestro' : 'alumno'];

  return <div className="pf-wrap st-sinred">
    <header className="st-clase-cabeza">
      <h1 className="pf-h1">{t('ui.nav.sin-internet')}</h1>
      <p className="st-conexion" role="status">
        <Icono name={online ? 'info' : 'sinsenal'} size={22} />
        {t(online ? 'st.sinred.conSenal' : 'st.sinred.sinSenal')}
      </p>
    </header>
    <Notice live tone={estado === 'guardada' || estado === 'nativa' ? 'bien' : estado === 'mirando' ? 'info' : 'casi'}
      title={t(`st.sinred.${estado}Titulo`)}>
      {t(`st.sinred.${estado}`)}
    </Notice>
    {estado !== 'nativa' && <div><Button kind="secondary" icon="repetir" onClick={mirar} disabled={estado === 'mirando'}>{t('st.sinred.revisar')}</Button></div>}

    <div className="st-sinred-listas">
      <section aria-labelledby="st-sin-senal">
        <h2 id="st-sin-senal" className="pf-h2">{t('st.sinred.funcionaTitulo')}</h2>
        <ul className="st-lista-marcada is-claro">{funciona.map(item => <li key={item}><Icono name="bien" size={22} /><span>{t(`st.sinred.funciona.${item}`, { n: ROUTE_IDS.length })}</span></li>)}</ul>
      </section>
      <section aria-labelledby="st-con-senal">
        <h2 id="st-con-senal" className="pf-h2">{t('st.sinred.necesitaTitulo')}</h2>
        <ul className="st-lista-marcada is-repasar">{necesita.map(item => <li key={item}><Icono name="sinsenal" size={22} /><span>{t(`st.sinred.necesita.${item}`)}</span></li>)}</ul>
      </section>
    </div>

    {user && pendiente !== null && <p className="st-pendiente">
      <Icono name={pendiente ? 'repetir' : 'bien'} size={22} />
      {pendiente ? t(teacher ? 'st.sinred.pendienteDocente' : 'st.sinred.pendiente') : t('st.sinred.nadaPendiente')}
    </p>}
  </div>;
}
