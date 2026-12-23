// «Mi clase»: unirse con el código del docente, ver lo que eligió, el estado del
// avance y los mensajes del grupo. Sin clase, PyFis funciona igual.
import { Suspense, lazy, useState } from 'react';
import Avatar from '../components/Avatars.jsx';
import { getAccountById } from '../auth/localAccounts.js';
import { CLOUD_CODE_PATTERN, normalizeCloudCode } from '../cloud/classCloud.js';
import { ROUTE_IDS, contentById, resolveContentId } from '../curriculum/route.js';
import { pickLang } from '../curriculum/topics/index.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { useApp } from '../ui/AppContext.jsx';
import { Button, Field, Notice, Row, Rows } from '../ui/kit.jsx';
import { decodeClassConfig, encodeClassConfig } from '../utils/classCode.js';
import { getTeacherLinkForStudent } from '../utils/classroom.js';
import { whatsappLink } from '../utils/contact.js';
import MarcaDeEstado from './MarcaDeEstado.jsx';
import { pedirMasPractica } from './masPractica.js';
import useRecorrido from './useRecorrido.js';
import './estudiante.css';

const ClassMessages = lazy(() => import('../legacy/ClassMessages.jsx'));

/** Código «de aparato» (sin internet) que armó el docente, o null. */
function codigoLocal(texto) {
  const codigo = texto.trim().toUpperCase();
  const config = decodeClassConfig(codigo);
  return config && encodeClassConfig(config) === codigo ? config : null;
}

/** Qué ve el docente y qué no: tal como lo manda la app (ver classCloud). */
function QueVe() {
  const { t } = useTranslation();
  const { user } = useApp();
  return <details className="st-ve">
    <summary>{t('st.clase.ve')}</summary>
    <div className="st-ve-cuerpo">
      <p>{t('st.clase.veLista')}</p>
      {/* Las cuentas anteriores podían guardar contacto: si viaja, se dice. */}
      {(user?.phone || user?.email) && <p>{t('st.clase.veContacto')}</p>}
      <p>{t('st.clase.noVe')}</p>
      <p>{t('st.clase.veGrupo')}</p>
    </div>
  </details>;
}

/** Quién enseña y, si cargó sus datos, cómo escribirle. */
function Docente({ avatar, nombre, telefono, correo }) {
  const { t } = useTranslation();
  const whatsapp = telefono ? whatsappLink(telefono) : null;
  return <div className="st-docente">
    <Avatar id={avatar} name={nombre} size={48} />
    <div>
      <b>{nombre}</b><span className="pf-chico">{t('class.yourTeacher')}</span>
      {(telefono || correo) && <p className="st-docente-contacto">
        {whatsapp ? <a href={whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a> : telefono && <a href={`tel:${telefono.replace(/[^\d+]/g, '')}`}>{telefono}</a>}
        {correo && <a href={`mailto:${correo}`}>{correo}</a>}
      </p>}
    </div>
  </div>;
}

/** Los ejercicios y tarjetas que arma el docente son de tiro parabólico. */
function Actividades({ ejercicios, tarjetas }) {
  const { t } = useTranslation();
  const { go } = useApp();
  const practicar = () => { pedirMasPractica(); go('camino', 'movimiento-parabolico', 'practica'); };
  return <Rows>
    <Row onClick={practicar} icon="ejercicio" tone="ambar" title={t('st.clase.practica')} text={t('st.clase.ejerciciosN', { n: ejercicios })} />
    {tarjetas > 0 && <Row to={['mochila', 'tarjetas']} icon="tarjetas" tone="ambar" title={t('st.clase.tarjetas')} text={t('st.clase.tarjetasN', { n: tarjetas })} />}
  </Rows>;
}

function Temas({ temas }) {
  const { t, language } = useTranslation();
  const ids = [...new Set((temas ?? []).map(resolveContentId).filter(id => ROUTE_IDS.includes(id)))];
  if (!ids.length) return <p>{t('st.clase.sinTemas')}</p>;
  return <Rows>{ids.map(id => <Row key={id} to={['camino', id]} lead={<MarcaDeEstado id={id} />}
    title={pickLang(contentById(id).short, language)} text={pickLang(contentById(id).question, language)} />)}</Rows>;
}

function Salir({ onSalir }) {
  const { t } = useTranslation();
  const [confirmar, setConfirmar] = useState(false);
  if (!confirmar) return <Button kind="quiet" icon="salir" onClick={() => setConfirmar(true)}>{t('class.leave')}</Button>;
  return <div className="st-confirmar" role="group" aria-label={t('class.leave')}>
    <p>{t('st.clase.salirPregunta')}</p>
    <div className="st-botones">
      <Button kind="secondary" autoFocus onClick={onSalir}>{t('class.confirmLeave')}</Button>
      <Button kind="quiet" onClick={() => setConfirmar(false)}>{t('common.cancel')}</Button>
    </div>
  </div>;
}

function ConClase({ pkg }) {
  const { t } = useTranslation();
  const { classData, online } = useApp();
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  useRecorrido();
  const { syncState, topics } = classData;
  const estado = !online ? 'offline' : syncState?.status ?? 'idle';

  const actualizar = async () => {
    setOcupado(true); setError('');
    try { await classData.download(pkg.code); }
    catch (falla) { setError(falla.offline ? t('class.errKeepVersion') : t('class.errDownload', { msg: falla.message })); }
    finally { setOcupado(false); }
  };

  return <div className="pf-wrap st-clase">
    <header className="st-clase-cabeza">
      <p className="pf-rotulo">{t('st.clase.codigoDe', { code: pkg.code })}</p>
      <h1 className="pf-h1">{pkg.title}</h1>
      <Docente avatar={pkg.teacherAvatar} nombre={pkg.teacherName} telefono={pkg.teacherPhone} correo={pkg.teacherEmail} />
    </header>
    <Notice tone={estado === 'synced' ? 'bien' : estado === 'error' || estado === 'offline' || estado === 'pending' ? 'casi' : 'info'} icon={estado === 'offline' ? 'sinsenal' : undefined} live>
      {t(`st.clase.sync.${estado}`)}
    </Notice>
    <div className="st-clase-cuerpo">
      <section aria-labelledby="st-eligio">
        <h2 id="st-eligio" className="pf-h2">{t('st.clase.eligio')}</h2>
        <Temas temas={topics} />
        <Actividades ejercicios={pkg.content?.config?.ejercicios ?? 0} tarjetas={pkg.content?.cards?.length ?? 0} />
      </section>
      <section className="st-clase-mensajes" aria-labelledby="st-mensajes">
        <h2 id="st-mensajes" className="pf-h2">{t('st.clase.mensajes')}</h2>
        <Suspense fallback={<p className="pf-cargando" role="status">{t('ui.cargando')}</p>}><ClassMessages /></Suspense>
      </section>
    </div>
    <QueVe />
    <div className="st-clase-pie">
      <Button kind="secondary" icon="repetir" disabled={ocupado} onClick={actualizar}>{t(ocupado ? 'class.updating' : 'class.update')}</Button>
      <Salir onSalir={() => classData.leave()} />
    </div>
    {error && <Notice tone="casi" live>{error}</Notice>}
  </div>;
}

function ConCodigoLocal({ config }) {
  const { t } = useTranslation();
  const { classData, user } = useApp();
  const vinculo = user?.id ? getTeacherLinkForStudent(user.id) : null;
  const docente = vinculo ? getAccountById(vinculo.teacherId) : null;
  return <div className="pf-wrap st-clase">
    <header className="st-clase-cabeza">
      <h1 className="pf-h1">{t('ui.nav.clase')}</h1>
      {docente && <Docente avatar={docente.avatar} nombre={docente.name} telefono={docente.phone} correo={docente.email} />}
      <p>{t('st.clase.local')}</p>
    </header>
    <section className="st-seccion" aria-labelledby="st-eligio">
      <h2 id="st-eligio" className="pf-h2">{t('st.clase.eligio')}</h2>
      {classData.topics?.length > 0 && <Temas temas={classData.topics} />}
      <Actividades ejercicios={config.ejercicios} tarjetas={config.flashcards} />
    </section>
    <div className="st-clase-pie"><Salir onSalir={() => classData.joinLocal(null)} /></div>
  </div>;
}

function Unirse() {
  const { t } = useTranslation();
  const { classData } = useApp();
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const enviar = async evento => {
    evento.preventDefault();
    setError('');
    const local = codigoLocal(codigo);
    if (local) { classData.joinLocal(local, codigo.trim().toUpperCase()); return; }
    const nube = normalizeCloudCode(codigo);
    if (!classData.cloudEnabled || !CLOUD_CODE_PATTERN.test(nube)) { setError(t('class.errInvalid')); return; }
    setOcupado(true);
    try { await classData.download(nube); }
    catch (falla) {
      setError(falla.offline ? t('class.errOffline') : falla.message?.includes('inexistente') ? t('class.errMissing') : t('class.errDownload', { msg: falla.message }));
    } finally { setOcupado(false); }
  };

  return <div className="pf-wrap st-clase">
    <header className="st-clase-cabeza">
      <h1 className="pf-h1">{t('ui.nav.clase')}</h1>
      <p className="pf-lead">{t('st.clase.para')}</p>
    </header>
    <form className="st-unirse" onSubmit={enviar} noValidate>
      <Field label={t('st.clase.codigo')} help={t('st.clase.codigoAyuda')} id="st-codigo">
        {campo => <input {...campo} type="text" autoComplete="off" autoCapitalize="characters" spellCheck="false" maxLength={8} value={codigo}
          aria-invalid={error ? true : undefined} onChange={evento => { setCodigo(evento.target.value.toUpperCase()); setError(''); }} />}
      </Field>
      {error && <Notice tone="casi" live>{error}</Notice>}
      <Button type="submit" disabled={!codigo.trim() || ocupado}>{t(ocupado ? 'st.clase.uniendo' : 'st.clase.unirme')}</Button>
    </form>
    <p className="st-clase-aparte">{t('st.clase.sinClase')} <Button kind="quiet" to={['camino']}>{t('st.volverCamino')}</Button></p>
    <QueVe />
  </div>;
}

export default function MiClase() {
  const { t } = useTranslation();
  const { guest, classData } = useApp();
  if (guest) {
    return <div className="pf-wrap st-clase">
      <header className="st-clase-cabeza">
        <h1 className="pf-h1">{t('ui.nav.clase')}</h1>
        <p className="pf-lead">{t('st.clase.guest')}</p>
      </header>
      <div><Button to={['entrar']} iconEnd="seguir">{t('st.clase.entrar')}</Button></div>
    </div>;
  }
  if (classData.pkg) return <ConClase pkg={classData.pkg} />;
  if (classData.localConfig) return <ConCodigoLocal config={classData.localConfig} />;
  return <Unirse />;
}
