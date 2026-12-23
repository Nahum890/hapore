// «Mi grupo»: elegir la clase y compartir su código, ver dónde dar una mano, cómo
// va sobre la línea y la lista. Las herramientas (crear, administrar, reunión)
// viven en #/grupo/<herramienta>. Los datos son para acompañar, no para calificar.
import { useEffect, useMemo, useState } from 'react';
import { CloudClassList, CloudClassSetup, LocalClassSetup } from '../components/TeacherClassSetup.jsx';
import TeacherMeetings from '../components/TeacherMeetings.jsx';
import { isCloudConfigured } from '../cloud/cloudClient.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { useApp } from '../ui/AppContext.jsx';
import { BackLink, Button, Empty, Field, Notice, PageHead, Row, Rows } from '../ui/kit.jsx';
import { compartir, fechaConHora, puedeCompartir, useCopiar } from './comun.js';
import { GRUPO_DE_EJEMPLO } from './grupo/ejemplo.js';
import { miembrosDeEsteAparato } from './grupo/locales.js';
import Resumen from './grupo/Resumen.jsx';
import useClases from './grupo/useClases.js';
import { leerPedido, pedir } from './pedido.js';
import './teacher.css';

const HERRAMIENTAS = new Set(['nueva', 'clases', 'reunion']);

/** Sin cuenta: la misma vista de un grupo, con gente inventada, y cómo crear el propio. */
function Invitado() {
  const { t } = useTranslation();
  return <div className="pf-wrap">
    <PageHead title={t('ui.nav.grupo')} />
    <Notice className="te-ejemplo" title={t('te.grupo.ejemploTitulo')}><p>{t('te.grupo.ejemploTexto')}</p></Notice>
    <Resumen miembros={GRUPO_DE_EJEMPLO} ejemplo />
    <section className="te-seccion te-estrecho" aria-labelledby="te-tu-grupo">
      <h2 id="te-tu-grupo" className="pf-h2">{t('te.grupo.invitadoTitulo')}</h2>
      <p>{t('te.grupo.invitadoTexto')}</p>
      <p><Button to={['entrar']}>{t('te.grupo.invitadoBoton')}</Button></p>
    </section>
  </div>;
}

function Herramienta({ tool }) {
  const { t } = useTranslation();
  const { user } = useApp();
  const nube = isCloudConfigured();
  return <div className="pf-wrap te-herramienta">
    <BackLink to={['grupo']}>{t('te.grupo.volver')}</BackLink>
    {tool === 'nueva' && <>
      <PageHead title={t(nube ? 'teacher.createGroup' : 'teacher.sharePractice')} lead={t(nube ? 'teacher.shareCloudText' : 'teacher.shareLocalText')} />
      {nube ? <CloudClassSetup teacher={user} /> : <LocalClassSetup teacher={user} />}
    </>}
    {tool === 'clases' && <>
      <PageHead title={t('te.grupo.clases')} />
      <div><Button kind="secondary" icon="crear" to={['grupo', 'nueva']}>{t('te.grupo.otra')}</Button></div>
      {nube ? <CloudClassList /> : <LocalClassSetup teacher={user} />}
    </>}
    {tool === 'reunion' && <>
      <PageHead title={t('te.crear.reunion')} lead={t('te.crear.reunionTexto')} />
      <TeacherMeetings />
    </>}
  </div>;
}

/** El código de la clase, grande, para dictarlo o compartirlo. */
function Codigo({ clase }) {
  const { t } = useTranslation();
  const [estado, copiar] = useCopiar();
  const miembros = clase.class_members ?? [];
  const vacia = !miembros.length;
  return <div className="te-codigo pf-sobre-noche">
    <div className="pf-wrap">
      <div className="te-codigo-texto">
        <span>{t('te.grupo.codigo')}</span>
        <strong className="te-codigo-valor">{clase.code}</strong>
        {!vacia && <span>{t('te.grupo.cuantos', { n: miembros.length })}</span>}
      </div>
      <div className="te-acciones">
        <Button kind={vacia && !puedeCompartir() ? 'primary' : 'secondary'} onClick={() => copiar(clase.code)}>{t(estado === 'copiado' ? 'teacher.copied' : 'teacher.copy')}</Button>
        {puedeCompartir() && <Button kind={vacia ? 'primary' : 'secondary'} onClick={() => compartir({ text: t('te.grupo.mensajeCodigo', { code: clase.code }) })}>{t('te.grupo.compartir')}</Button>}
        {estado === 'error' && <p role="status">{t('teacher.copyError')}</p>}
      </div>
    </div>
  </div>;
}

function Atajos({ classId }) {
  const { t } = useTranslation();
  const { notifications } = useApp();
  const nuevos = (notifications.messages ?? []).filter(item => !classId || item.classId === classId).reduce((total, item) => total + item.count, 0);
  return <section className="te-seccion te-estrecho">
    <Rows>
      <Row to={['mensajes']} icon="mensajes" title={t('ui.nav.mensajes')} text={t('te.grupo.mensajesTexto')} end={nuevos ? t('te.grupo.mensajesNuevos', { n: nuevos }) : null} />
      <Row to={['grupo', 'reunion']} icon="clase" title={t('te.crear.reunion')} text={t('te.crear.reunionTexto')} />
      <Row to={['grupo', 'clases']} icon="grupo" title={t('te.grupo.clases')} text={t('te.grupo.clasesTexto')} />
    </Rows>
  </section>;
}

function ResumenNube() {
  const { t } = useTranslation();
  const { cargando, clases, deCopia, error, cargar } = useClases(true);
  const [elegida, setElegida] = useState(() => leerPedido('clase'));
  const clase = clases?.find(item => item.id === elegida) ?? clases?.[0] ?? null;
  const miembros = clase?.class_members ?? [];

  return <>
    <div className="pf-wrap">
      <PageHead title={t('ui.nav.grupo')}>
        {clase && <Button kind="quiet" icon="repetir" disabled={cargando} onClick={cargar}>{t(cargando ? 'teacher.refreshing' : 'te.grupo.actualizar')}</Button>}
        {clase && <Button kind="quiet" icon="crear" to={['grupo', 'nueva']}>{t('te.grupo.otra')}</Button>}
      </PageHead>
      {error && <Notice tone="casi" icon="sinsenal" live>
        <p>{error !== 'offline' ? t('te.grupo.error', { msg: error })
          : clases ? t('te.grupo.sinSenal', { cuando: fechaConHora(deCopia) }) : t('te.grupo.sinSenalNada')}</p>
        {!clases && <div><Button kind="quiet" onClick={cargar}>{t('common.retry')}</Button></div>}
      </Notice>}
      {!clases && cargando && <p className="pf-cargando" role="status">{t('common.loading')}</p>}
      {clases?.length === 0 && <Empty title={t('te.grupo.vacioTitulo')} action={<Button to={['grupo', 'nueva']}>{t('te.grupo.crear')}</Button>}>
        <p>{t('te.grupo.vacioTexto')}</p>
      </Empty>}
      {clases?.length > 1 && <div className="te-clase-elegir">
        <Field label={t('te.grupo.clase')}>{props => <select {...props} value={clase.id} onChange={event => { pedir('clase', event.target.value); setElegida(event.target.value); }}>
          {clases.map(item => <option key={item.id} value={item.id}>{item.title} · {item.code}</option>)}
        </select>}</Field>
      </div>}
      {clases?.length === 1 && <p className="te-dato">{clase.title}</p>}
    </div>
    {clase && <>
      <Codigo clase={clase} />
      <div className="pf-wrap">
        {miembros.length === 0
          ? <section className="te-seccion"><p>{t('te.grupo.sinEstudiantes')}</p></section>
          : <Resumen key={clase.id} miembros={miembros} />}
        <Atajos classId={clase.id} />
      </div>
    </>}
  </>;
}

function ResumenLocal() {
  const { t } = useTranslation();
  const { user } = useApp();
  const miembros = useMemo(() => miembrosDeEsteAparato(user.id), [user.id]);
  return <div className="pf-wrap">
    <PageHead title={t('ui.nav.grupo')} />
    <Notice><p>{t('te.grupo.sinNube')}</p></Notice>
    <p className="te-seccion"><Button kind={miembros.length ? 'secondary' : 'primary'} to={['grupo', 'nueva']}>{t('teacher.sharePractice')}</Button></p>
    {miembros.length > 0 && <Resumen miembros={miembros} />}
  </div>;
}

export default function Grupo() {
  const { route, guest } = useApp();
  useEffect(() => { pedir('dentro', true); }, []);
  if (guest) return <Invitado />;
  if (HERRAMIENTAS.has(route.id)) return <Herramienta tool={route.id} />;
  return isCloudConfigured() ? <ResumenNube /> : <ResumenLocal />;
}
