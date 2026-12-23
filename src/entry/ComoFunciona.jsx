// Cómo funciona: lo esencial para quien estudia y para quien enseña, con
// accesos directos a lo que se menciona.
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { useApp } from '../ui/AppContext.jsx';
import { Button, Row, Rows } from '../ui/kit.jsx';
import { Lectura, Seccion } from './Lectura.jsx';

export default function ComoFunciona() {
  const { t } = useTranslation();
  const { user, guest, go, session } = useApp();
  const verTemas = () => (user ? go('camino') : session.startGuest('alumno', { to: ['camino'] }));

  return <Lectura titulo={t('ui.nav.guia')} lead={t('en.guia.lead')}>
    <Seccion titulo={t('en.guia.estudiante')}>
      <Rows>
        <Row icon="jugar" title={t('en.guia.e1')} text={t('en.guia.e1t')} />
        <Row icon="teoria" title={t('en.guia.e2')} text={t('en.guia.e2t')} />
        <Row icon="pista" title={t('en.guia.e3')} text={t('en.guia.e3t')} />
        <Row icon="camino" title={t('en.guia.e4')} text={t('en.guia.e4t')} />
      </Rows>
      <div className="pf-fila">
        <Button to={['probar']}>{t('en.guia.viaje')}</Button>
        <Button kind="secondary" onClick={verTemas}>{t('en.probar.temas')}</Button>
      </div>
    </Seccion>

    <Seccion titulo={t('en.guia.docente')}>
      <Rows>
        <Row icon="clase" title={t('en.guia.d1')} text={t('en.guia.d1t')} />
        <Row icon="hoy" title={t('en.guia.d2')} text={t('en.guia.d2t')} />
        <Row icon="grupo" title={t('en.guia.d3')} text={t('en.guia.d3t')} />
        <Row icon="biblioteca" title={t('en.guia.d4')} text={t('en.guia.d4t')} />
        <Row icon="sinsenal" title={t('en.guia.d5')} text={t('en.guia.d5t')} />
      </Rows>
      {(!user || guest) && <div className="pf-fila">
        <Button kind="secondary" onClick={() => session.startGuest('maestro', { to: ['hoy'] })}>{t('en.bienvenida.ejemplo')}</Button>
      </div>}
    </Seccion>
  </Lectura>;
}
