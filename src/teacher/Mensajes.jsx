// «Mensajes»: la conversación de la clase (la misma de siempre), dentro de la
// nueva estructura. Se entra desde «Mi grupo» y desde los avisos.
import { useEffect } from 'react';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import ClassMessages from '../legacy/ClassMessages.jsx';
import { useApp } from '../ui/AppContext.jsx';
import { BackLink, Button, PageHead } from '../ui/kit.jsx';
import { pedir } from './pedido.js';
import './teacher.css';

export default function Mensajes() {
  const { t } = useTranslation();
  const { guest } = useApp();
  useEffect(() => { pedir('dentro', true); }, []);
  return <div className="pf-wrap te-herramienta">
    <BackLink to={['grupo']}>{t('te.grupo.volver')}</BackLink>
    <PageHead title={t('ui.nav.mensajes')} />
    {guest
      ? <div className="te-estrecho">
        <h2 className="pf-h2">{t('te.msg.invitadoTitulo')}</h2>
        <p className="pf-lead">{t('te.msg.invitadoTexto')}</p>
        <p className="te-acciones"><Button to={['entrar']}>{t('te.grupo.invitadoBoton')}</Button></p>
      </div>
      : <ClassMessages />}
  </div>;
}
