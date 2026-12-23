// «Tu perfil»: para estudiante, docente e invitado. No muestra teléfono ni
// correo; la ayuda en línea se permite (o no) desde acá.
import { useState, useSyncExternalStore } from 'react';
import { getOnlineConsent, setOnlineConsent, subscribeOnlineConsent } from '../ai/onlineConsent.js';
import Avatar from '../components/Avatars.jsx';
import { ROUTE_IDS } from '../curriculum/route.js';
import { daysThisWeek, doneCount } from '../curriculum/steps.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { useApp } from '../ui/AppContext.jsx';
import { Button, Row, Rows, Segmented } from '../ui/kit.jsx';
import { useTema } from '../ui/tema.js';
import useRecorrido from './useRecorrido.js';
import './estudiante.css';

const PAGINAS = [
  { page: 'sin-internet', icon: 'sinsenal', texto: 'st.perfil.sinInternetTexto' },
  { page: 'datos', icon: 'candado', texto: 'st.perfil.datosTexto' },
  { page: 'piloto', icon: 'info', texto: 'st.perfil.pilotoTexto' },
  { page: 'guia', icon: 'pista', texto: 'st.perfil.guiaTexto' },
  { page: 'acerca', icon: 'casa', texto: 'st.perfil.acercaTexto' },
];

function Invitado({ docente }) {
  const { t } = useTranslation();
  const { session } = useApp();
  const [confirmar, setConfirmar] = useState(false);
  return <section className="st-invitado" aria-label={t('st.perfil.sinCuenta')}>
    <p className="st-texto">{t(docente ? 'st.perfil.soloAquiDocente' : 'st.perfil.soloAqui')}</p>
    <div className="st-botones">
      <Button to={['entrar']} iconEnd="seguir">{t('st.perfil.crear')}</Button>
      {!confirmar && <Button kind="quiet" onClick={() => setConfirmar(true)}>{t('st.perfil.borrar')}</Button>}
    </div>
    {confirmar && <div className="st-confirmar" role="group" aria-label={t('st.perfil.borrar')}>
      <p>{t('st.perfil.borrarPregunta')}</p>
      <div className="st-botones">
        <Button kind="secondary" autoFocus onClick={() => session.eraseGuest()}>{t('st.perfil.borrarSi')}</Button>
        <Button kind="quiet" onClick={() => setConfirmar(false)}>{t('common.cancel')}</Button>
      </div>
    </div>}
  </section>;
}

function ComoVoy() {
  const { t } = useTranslation();
  const { learning } = useApp();
  useRecorrido();
  const hechos = doneCount();
  const dias = daysThisWeek();
  return <section className="st-seccion" aria-labelledby="st-como-voy">
    <h2 id="st-como-voy" className="pf-h2">{t('st.perfil.comoVoy')}</h2>
    <p className="st-texto">{hechos > 0 ? t('st.perfil.hechos', { n: hechos, total: ROUTE_IDS.length }) : t('st.perfil.sinHechos')}</p>
    {dias > 0 && <p>{dias === 1 ? t('st.camino.semanaUno') : t('st.camino.semana', { n: dias })}</p>}
    <p className="st-puntos"><b>{t('st.perfil.puntos', { n: learning?.xp ?? 0 })}</b><span>{t('st.perfil.puntosNota')}</span></p>
    <div><Button kind="secondary" to={['camino']} iconEnd="seguir">{t('st.perfil.verCamino')}</Button></div>
  </section>;
}

function AyudaEnLinea() {
  const { t } = useTranslation();
  const consentimiento = useSyncExternalStore(subscribeOnlineConsent, getOnlineConsent);
  return <section className="st-seccion" aria-labelledby="st-ayuda-linea">
    <h2 id="st-ayuda-linea" className="pf-h2">{t('st.perfil.ayuda')}</h2>
    <label className="st-interruptor">
      <input type="checkbox" checked={consentimiento === 'online'} aria-describedby="st-ayuda-explicacion"
        onChange={evento => setOnlineConsent(evento.target.checked ? 'online' : 'local')} />
      <span>{t('st.perfil.ayudaPermitir')}</span>
    </label>
    <p id="st-ayuda-explicacion" className="pf-chico">{t('st.perfil.ayudaExplicacion')}</p>
  </section>;
}

export default function Perfil() {
  const { t, language, setLanguage } = useTranslation();
  const { user, guest, teacher, session, openSettings } = useApp();
  const { elegido, elegirTema } = useTema();

  return <div className="pf-wrap st-perfil">
    <header className="st-perfil-cabeza">
      {!guest && <Avatar id={user?.avatar} name={user?.name} size={64} />}
      <div>
        <h1 className="pf-h1">{guest ? t('ui.nav.perfil') : user?.name}</h1>
        <p className="pf-rotulo">{guest ? t('st.perfil.sinCuenta') : t(teacher ? 'st.perfil.rol.maestro' : 'st.perfil.rol.alumno')}</p>
      </div>
    </header>

    <div className="st-perfil-cuerpo">
      <div className="st-perfil-columna">
        {guest && <Invitado docente={teacher} />}
        {!teacher && <ComoVoy />}
        {!guest && <section className="st-seccion" aria-labelledby="st-cuenta">
          <h2 id="st-cuenta" className="pf-h2">{t('st.perfil.cuenta')}</h2>
          <Rows><Row onClick={openSettings} icon="persona" title={t('st.perfil.avatarClave')} text={t('st.perfil.avatarClaveTexto')} /></Rows>
        </section>}
      </div>
      <div className="st-perfil-columna">
        <section className="st-seccion" aria-labelledby="st-idioma">
          <h2 id="st-idioma" className="pf-h2">{t('st.perfil.idioma')}</h2>
          <Segmented label={t('st.perfil.idioma')} value={language} onChange={setLanguage}
            options={[{ id: 'es', label: 'Español' }, { id: 'gn-jopara', label: 'Jopara' }]} />
        </section>
        <section className="st-seccion" aria-labelledby="st-tema">
          <h2 id="st-tema" className="pf-h2">{t('ui.tema.titulo')}</h2>
          <Segmented label={t('ui.tema.titulo')} value={elegido} onChange={elegirTema}
            options={['claro', 'oscuro', 'auto'].map(id => ({ id, label: t(`ui.tema.${id}`) }))} />
          <p className="pf-chico">{t('ui.tema.nota')}</p>
        </section>
        <AyudaEnLinea />
        <section className="st-seccion" aria-labelledby="st-mas">
          <h2 id="st-mas" className="pf-h2">{t('st.perfil.mas')}</h2>
          <Rows>
            {PAGINAS.map(item => <Row key={item.page} to={[item.page]} icon={item.icon} title={t(`ui.nav.${item.page}`)} text={t(item.texto)} />)}
          </Rows>
        </section>
        <div className="st-salir">
          <Button kind="secondary" icon="salir" onClick={() => session.logout()}>{t(guest ? 'st.perfil.salirInvitado' : 'st.perfil.salir')}</Button>
          {guest && <p className="pf-chico">{t('st.perfil.salirNota')}</p>}
        </div>
      </div>
    </div>
  </div>;
}
