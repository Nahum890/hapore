// Entrar: un solo formulario (código o usuario, y clave). Crear una cuenta es
// otra vista de la misma pantalla (#/entrar?crear). Los errores dicen qué hacer.
import { useState, useSyncExternalStore } from 'react';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { localizeError } from '../i18n/messages.js';
import { listAccounts, login, register } from '../auth/localAccounts.js';
import { isCloudConfigured } from '../cloud/cloudClient.js';
import { useApp } from '../ui/AppContext.jsx';
import { BackLink, Button, Field, Icono, Notice, Segmented } from '../ui/kit.jsx';
import './entry.css';

// Mensajes de las cuentas (localAccounts) y el campo que hay que revisar.
const NO_COINCIDE = 'Usuario o contraseña incorrectos.';
const FALTA_NOMBRE = 'Escribí tu nombre.';
const USUARIO_MAL = 'El usuario debe tener entre 3 y 24 letras, números, puntos, guiones o guiones bajos.';
const CAMPO_DEL_ERROR = {
  [FALTA_NOMBRE]: 'nombre',
  [USUARIO_MAL]: 'usuario',
  'La contraseña debe tener al menos 8 caracteres.': 'clave',
  'Escribí un número de teléfono válido (al menos 7 dígitos).': 'telefono',
  'Escribí un correo válido, por ejemplo nombre@ejemplo.com.': 'correo',
  'Ese nombre de usuario ya existe en este dispositivo.': 'usuario',
  'Ese nombre de usuario ya existe. Elegí otro.': 'usuario',
};

const leerHash = () => window.location.hash;
const alCambiarHash = avisar => {
  window.addEventListener('hashchange', avisar);
  return () => window.removeEventListener('hashchange', avisar);
};
const enfocar = id => requestAnimationFrame(() => document.getElementById(id)?.focus());

/** Un campo del formulario; marca el que hay que revisar y lo une a su mensaje. */
function Campo({ id, etiqueta, ayuda, falla, valor, alCambiar, children, ...rest }) {
  return <Field id={id} label={etiqueta} help={ayuda}>{props => {
    const input = <input {...props} {...rest} name={id} value={valor} onChange={event => alCambiar(event.target.value)}
      aria-invalid={falla || undefined}
      aria-describedby={[props['aria-describedby'], falla && 'en-error'].filter(Boolean).join(' ') || undefined} />;
    return children ? <div className="pf-entrada-con-boton">{input}{children}</div> : input;
  }}</Field>;
}

function CampoClave({ valor, alCambiar, ...rest }) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  return <Campo {...rest} id="clave" valor={valor} alCambiar={alCambiar} etiqueta={t('en.entrar.clave')} type={visible ? 'text' : 'password'}
    autoCapitalize="none" autoCorrect="off" spellCheck={false}>
    <button type="button" aria-controls="clave" onClick={() => setVisible(v => !v)}>{visible ? t('en.entrar.ocultar') : t('en.entrar.mostrar')}</button>
  </Campo>;
}

const Problema = ({ texto }) => (texto ? <div id="en-error"><Notice tone="casi" live>{texto}</Notice></div> : null);

function Ingreso() {
  const { t, language } = useTranslation();
  const { guest, teacher, go, online, session } = useApp();
  const [usuario, setUsuario] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState(null); // { campo, texto }
  const [enviando, setEnviando] = useState(false);

  const fallar = (campo, texto) => { setError({ campo, texto }); enfocar(campo); };

  const enviar = async event => {
    event.preventDefault();
    if (enviando) return;
    if (!usuario.trim()) { fallar('usuario', t('en.entrar.faltaUsuario')); return; }
    if (!clave) { fallar('clave', t('en.entrar.faltaClave')); return; }
    setError(null);
    setEnviando(true);
    try {
      const cuenta = await login({ username: usuario, password: clave });
      session.signedIn(cuenta);
    } catch (problema) {
      setEnviando(false);
      if (problema?.message !== NO_COINCIDE) {
        fallar('usuario', problema?.message ? localizeError(language, problema.message) : t('en.error.general'));
        return;
      }
      const buscado = usuario.trim().toLowerCase();
      const estaAca = listAccounts().some(cuenta => cuenta.username === buscado);
      // Sin internet, una cuenta que nunca entró en este aparato no se puede
      // comprobar: decirlo, en vez de dar a entender que la clave está mal.
      if (isCloudConfigured() && !online && !estaAca) fallar('usuario', t('en.entrar.sinRed'));
      else fallar('usuario', isCloudConfigured() ? t('en.entrar.noCoincide') : `${t('en.entrar.noCoincide')} ${t('en.entrar.otroAparato')}`);
    }
  };

  const seguirSinCuenta = () => (guest ? go(teacher ? 'hoy' : 'camino') : session.startGuest('alumno', { to: ['camino'] }));

  return <div className="pf-wrap en-entrar">
    <div className="en-formulario">
      <header className="en-cabeza">
        <BackLink to={[guest ? 'perfil' : 'bienvenida']} />
        <h1 className="pf-h1">{t('en.entrar.titulo')}</h1>
        <p className="pf-lead">{t('en.entrar.lead')}</p>
      </header>

      {guest && <Notice>
        <p>{t('en.entrar.invitado')}</p>
        <p><a href="#/entrar?crear">{t('en.entrar.crear')}</a></p>
      </Notice>}

      <form className="pf-pila" onSubmit={enviar} noValidate>
        <Campo id="usuario" etiqueta={t('en.entrar.usuario')} ayuda={t('en.entrar.usuarioAyuda')} falla={error?.campo === 'usuario'}
          valor={usuario} alCambiar={setUsuario} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
        <CampoClave valor={clave} alCambiar={setClave} falla={error?.campo === 'clave'} autoComplete="current-password" />
        <Problema texto={error?.texto} />
        <Button type="submit" block aria-disabled={enviando || undefined}>{enviando ? t('en.entrar.entrando') : t('en.entrar.boton')}</Button>
        {guest && <p className="pf-chico">{t('en.entrar.invitadoEntrar')}</p>}
      </form>
    </div>

    <div className="en-ayudas">
      <section aria-labelledby="en-sin-codigo">
        <h2 id="en-sin-codigo" className="pf-h3">{t('en.entrar.sinCodigo')}</h2>
        <div className="pf-fila">
          <Button kind="secondary" onClick={seguirSinCuenta}>{t('en.entrar.seguirSin')}</Button>
          <Button kind="quiet" href="#/entrar?crear">{t('en.entrar.crear')}</Button>
        </div>
      </section>
      <details>
        <summary>{t('en.entrar.olvide')}<Icono name="abajo" size={20} /></summary>
        <p>{t('en.entrar.olvideTexto')}</p>
      </details>
      <section aria-labelledby="en-soy-docente">
        <h2 id="en-soy-docente" className="pf-h3">{t('en.entrar.docente')}</h2>
        <p>{t('en.entrar.docenteTexto')}</p>
        <Button kind="quiet" onClick={() => session.startGuest('maestro', { to: ['hoy'] })}>{t('en.bienvenida.ejemplo')}</Button>
      </section>
    </div>
  </div>;
}

function Alta({ rolInicial }) {
  const { t, language } = useTranslation();
  const { guest, online, session } = useApp();
  const [rol, setRol] = useState(rolInicial);
  const [datos, setDatos] = useState({ nombre: '', usuario: '', clave: '', telefono: '', correo: '' });
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const docente = rol === 'maestro';
  const poner = campo => valor => setDatos(previos => ({ ...previos, [campo]: valor }));

  const enviar = async event => {
    event.preventDefault();
    if (enviando) return;
    setError(null);
    setEnviando(true);
    try {
      // A un estudiante no se le pide nombre: el que registra la cuenta es el usuario.
      const cuenta = await register(docente
        ? { name: datos.nombre, username: datos.usuario, password: datos.clave, role: rol, phone: datos.telefono, email: datos.correo }
        : { name: datos.usuario.trim(), username: datos.usuario, password: datos.clave, role: rol });
      session.signedIn(cuenta, { keepGuest: true });
    } catch (problema) {
      setEnviando(false);
      let mensaje = problema?.message ?? '';
      if (!docente && mensaje === FALTA_NOMBRE) mensaje = USUARIO_MAL;
      const campo = CAMPO_DEL_ERROR[mensaje];
      setError({ campo, texto: mensaje ? localizeError(language, mensaje) : t('en.error.general') });
      if (campo) enfocar(campo);
    }
  };

  const falla = campo => error?.campo === campo;
  const sinRed = isCloudConfigured() && !online;

  return <div className="pf-wrap en-entrar es-alta">
    <div className="en-formulario">
      <header className="en-cabeza">
        <BackLink to={['entrar']} />
        <h1 className="pf-h1">{t('en.crear.titulo')}</h1>
      </header>

      <Segmented label={t('en.crear.quien')} value={rol} onChange={valor => { setRol(valor); setError(null); }}
        options={[{ id: 'alumno', label: t('en.crear.estudiante') }, { id: 'maestro', label: t('en.crear.docente') }]} />
      <p>{docente ? t('en.crear.leadDocente') : t('en.crear.leadEstudiante')}</p>
      {guest && <Notice>{t('en.crear.llevas')}</Notice>}

      <form className="pf-pila" onSubmit={enviar} noValidate>
        {docente && <Campo id="nombre" etiqueta={t('en.crear.nombre')} falla={falla('nombre')} valor={datos.nombre} alCambiar={poner('nombre')} autoComplete="name" />}
        <Campo id="usuario" etiqueta={t('en.crear.usuario')} ayuda={docente ? t('en.crear.usuarioAyudaDocente') : t('en.crear.usuarioAyudaEstudiante')}
          falla={falla('usuario')} valor={datos.usuario} alCambiar={poner('usuario')} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
        <CampoClave valor={datos.clave} alCambiar={poner('clave')} ayuda={t('en.crear.claveAyuda')} falla={falla('clave')} autoComplete="new-password" />
        {docente && <>
          <Campo id="telefono" type="tel" etiqueta={t('en.crear.telefono')} falla={falla('telefono')} valor={datos.telefono} alCambiar={poner('telefono')} autoComplete="tel" />
          <Campo id="correo" type="email" etiqueta={t('en.crear.correo')} falla={falla('correo')} valor={datos.correo} alCambiar={poner('correo')} autoComplete="email" autoCapitalize="none" />
        </>}
        <Problema texto={error?.texto} />
        <p className="pf-chico">{sinRed ? t('en.crear.sinRed') : isCloudConfigured() ? t('en.crear.nube') : t('en.crear.local')} <a href="#/datos">{t('ui.nav.datos')}</a></p>
        <Button type="submit" block aria-disabled={enviando || undefined}>{enviando ? t('en.crear.creando') : t('en.crear.enviar')}</Button>
      </form>
      <Button kind="quiet" href="#/entrar">{t('en.crear.yaTengo')}</Button>
    </div>
  </div>;
}

export default function Entrar() {
  const { guest, teacher } = useApp();
  const consulta = new URLSearchParams(useSyncExternalStore(alCambiarHash, leerHash, () => '').split('?')[1] ?? '');
  if (!consulta.has('crear')) return <Ingreso />;
  const rol = consulta.get('crear') === 'docente' || (guest && teacher) ? 'maestro' : 'alumno';
  return <Alta key={rol} rolInicial={rol} />;
}
