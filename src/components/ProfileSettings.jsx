// «Avatar y clave»: la ventana de la cuenta. La ayuda en línea se elige en Perfil.
import { useRef, useState } from 'react';
import { changePassword, contactRequired, updateProfile } from '../auth/localAccounts.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { localizeError } from '../i18n/messages.js';
import { Button, Field, Icono, Notice, Sheet } from '../ui/kit.jsx';
import { imageFileToDataUrl } from '../utils/imageData.js';
import Avatar, { AVATAR_OPTIONS, LETTER_AVATAR, isPhotoAvatar } from './Avatars.jsx';

const FALLA_DE_CLAVE = {
  PASSWORD_CURRENT_INVALID: 'ui.cuenta.claveNoCoincide',
  PASSWORD_TOO_SHORT: 'ui.cuenta.claveCorta',
  PASSWORD_UNAVAILABLE: 'ui.cuenta.claveNoSePuede',
  PASSWORD_NEEDS_INTERNET: 'ui.cuenta.claveSinRed',
  PASSWORD_SESSION_EXPIRED: 'ui.cuenta.claveVencida',
};

function Dibujos({ nombre, avatar, onElegir, onFalla }) {
  const { t } = useTranslation();
  const archivo = useRef(null);
  const [preparando, setPreparando] = useState(false);

  const elegirFoto = async evento => {
    const foto = evento.target.files?.[0];
    evento.target.value = '';
    if (!foto) return;
    setPreparando(true);
    try { onElegir(await imageFileToDataUrl(foto, { maxSize: 256, square: true, maxChars: 190_000 })); }
    catch (falla) { onFalla(falla.message); }
    finally { setPreparando(false); }
  };

  const opcion = (valor, etiqueta, dibujo) => <label key={valor || 'inicial'} className="pf-dibujo">
    <input type="radio" name="avatar" checked={(avatar || LETTER_AVATAR) === valor} onChange={() => onElegir(valor)} aria-label={etiqueta} />
    <Avatar id={dibujo} name={nombre} size={52} />
  </label>;

  return <fieldset className="pf-dibujos">
    <legend>{t('ui.cuenta.dibujo')}</legend>
    <div className="pf-dibujos-opciones">
      {isPhotoAvatar(avatar) && opcion(avatar, t('ui.cuenta.foto'), avatar)}
      {opcion(LETTER_AVATAR, t('ui.cuenta.inicial'), null)}
      {AVATAR_OPTIONS.map(id => opcion(id, t(`ui.cuenta.dibujo.${id}`), id))}
    </div>
    <input ref={archivo} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={elegirFoto} />
    <div><Button kind="quiet" onClick={() => archivo.current?.click()} disabled={preparando}>{t(preparando ? 'ui.cuenta.preparando' : 'ui.cuenta.subir')}</Button></div>
    <p className="pf-chico">{t('ui.cuenta.fotoNota')}</p>
  </fieldset>;
}

function CambiarClave({ user }) {
  const { t } = useTranslation();
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [visible, setVisible] = useState(false);
  const [aviso, setAviso] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  const cambiar = async evento => {
    evento.preventDefault();
    if (ocupado) return;
    setAviso(null); setOcupado(true);
    try {
      await changePassword(user.id, { currentPassword: actual, newPassword: nueva });
      setActual(''); setNueva(''); setVisible(false);
      setAviso({ tono: 'bien', texto: 'ui.cuenta.claveLista' });
    } catch (falla) {
      setAviso({ tono: 'casi', texto: FALLA_DE_CLAVE[falla.message] ?? 'ui.cuenta.claveFallo' });
    } finally { setOcupado(false); }
  };

  const tipo = visible ? 'text' : 'password';
  return <details className="pf-plegable">
    <summary>{t('ui.cuenta.clave')}<Icono name="abajo" size={20} /></summary>
    <form className="pf-pila" onSubmit={cambiar} noValidate>
      <p>{t(user.cloud ? 'ui.cuenta.claveNube' : 'ui.cuenta.claveLocal')}</p>
      <Field label={t('ui.cuenta.claveActual')}>{props => <input {...props} type={tipo} autoComplete="current-password" value={actual} onChange={evento => setActual(evento.target.value)} />}</Field>
      <Field label={t('ui.cuenta.claveNueva')} help={t('en.crear.claveAyuda')} id="cuenta-clave-nueva">{props => <div className="pf-entrada-con-boton">
        <input {...props} type={tipo} autoComplete="new-password" value={nueva} onChange={evento => setNueva(evento.target.value)} />
        <button type="button" aria-controls="cuenta-clave-nueva" onClick={() => setVisible(valor => !valor)}>{t(visible ? 'en.entrar.ocultar' : 'en.entrar.mostrar')}</button>
      </div>}</Field>
      {aviso && <Notice tone={aviso.tono} live>{t(aviso.texto)}</Notice>}
      <div><Button type="submit" kind="secondary" disabled={!actual || !nueva || ocupado}>{t('ui.cuenta.claveGuardar')}</Button></div>
    </form>
  </details>;
}

/**
 * `required`: docentes con cuentas de antes de que el teléfono y el correo fueran
 * obligatorios. La ventana no se cierra hasta completarlos.
 */
export default function ProfileSettings({ open, user, onClose, onSaved, required = false }) {
  const { t, language } = useTranslation();
  const [telefono, setTelefono] = useState(user?.phone ?? '');
  const [correo, setCorreo] = useState(user?.email ?? '');
  const [avatar, setAvatar] = useState(user?.avatar ?? LETTER_AVATAR);
  const [aviso, setAviso] = useState(null);

  const docente = contactRequired(user?.role);
  // A estudiantes no se les pide contacto. Si una cuenta vieja lo guardó, se
  // muestra para que lo puedan ver y borrar.
  const [conTelefono] = useState(docente || Boolean(user?.phone));
  const [conCorreo] = useState(docente || Boolean(user?.email));

  const guardar = evento => {
    evento.preventDefault();
    setAviso(null);
    try {
      onSaved?.(updateProfile(user.id, { phone: telefono, email: correo, avatar }));
      setAviso({ tono: 'bien', texto: t('common.saved') });
      if (required) onClose();
    } catch (falla) {
      setAviso({ tono: 'casi', texto: falla.message ? localizeError(language, falla.message) : t('ui.cuenta.fallo') });
    }
  };

  return <Sheet open={open} fixed={required} onClose={onClose} title={t(required ? 'ui.cuenta.falta' : 'ui.cuenta.titulo')}>
    <form className="pf-pila" onSubmit={guardar} noValidate>
      {!required && <Dibujos nombre={user?.name} avatar={avatar} onElegir={valor => { setAvatar(valor); setAviso(null); }} onFalla={mensaje => setAviso({ tono: 'casi', texto: localizeError(language, mensaje) })} />}
      {(conTelefono || conCorreo) && <p>{t(docente ? 'ui.cuenta.contactoDocente' : 'ui.cuenta.contactoEstudiante')}</p>}
      {conTelefono && <Field label={t('en.crear.telefono')}>{props => <input {...props} type="tel" autoComplete="tel" value={telefono} onChange={evento => setTelefono(evento.target.value)} />}</Field>}
      {conCorreo && <Field label={t('en.crear.correo')}>{props => <input {...props} type="email" autoComplete="email" autoCapitalize="none" value={correo} onChange={evento => setCorreo(evento.target.value)} />}</Field>}
      {aviso && <Notice tone={aviso.tono} live>{aviso.texto}</Notice>}
      <div><Button type="submit">{t('common.save')}</Button></div>
    </form>
    {!required && <CambiarClave user={user} />}
  </Sheet>;
}
