// Avisos de la clase: mensajes sin leer y próximas reuniones.
import { safeMeetUrl } from '../cloud/classMeetings.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { Button, Row, Rows, Sheet } from '../ui/kit.jsx';

function cuando(valor, language) {
  const fecha = new Date(valor);
  if (!Number.isFinite(fecha.getTime())) return valor;
  return new Intl.DateTimeFormat(language === 'es' ? 'es-PY' : 'gn-PY', { dateStyle: 'medium', timeStyle: 'short' }).format(fecha);
}

function Reunion({ reunion }) {
  const { t, language } = useTranslation();
  const enlace = safeMeetUrl(reunion.meet_url);
  return <li className="pf-reunion">
    <b>{reunion.title}</b>
    <span className="pf-chico">{reunion.classTitle} · {cuando(reunion.starts_at, language)}</span>
    {reunion.description && <p>{reunion.description}</p>}
    {enlace && <div><Button kind="secondary" href={enlace} target="_blank" rel="noopener noreferrer">{t('notifications.joinMeet')}</Button></div>}
  </li>;
}

export default function NotificationsCenter({ open, onClose, onOpenMessages, messageNotifications = [], upcomingMeetings = [] }) {
  const { t } = useTranslation();
  const verMensajes = () => { onClose(); onOpenMessages(); };
  return <Sheet open={open} onClose={onClose} title={t('notifications.title')}>
    <section aria-labelledby="avisos-mensajes">
      <h3 id="avisos-mensajes" className="pf-h3">{t('notifications.messages')}</h3>
      {messageNotifications.length > 0
        ? <Rows>{messageNotifications.map(item => <Row key={item.classId} onClick={verMensajes} icon="mensajes" title={item.title} text={t('notifications.unreadMessages', { n: item.count })} />)}</Rows>
        : <p>{t('notifications.noMessages')}</p>}
    </section>
    <section aria-labelledby="avisos-reuniones">
      <h3 id="avisos-reuniones" className="pf-h3">{t('notifications.meetings')}</h3>
      {upcomingMeetings.length > 0
        ? <ul className="pf-filas">{upcomingMeetings.map(item => <Reunion key={item.id} reunion={item} />)}</ul>
        : <p>{t('notifications.noMeetings')}</p>}
    </section>
  </Sheet>;
}
