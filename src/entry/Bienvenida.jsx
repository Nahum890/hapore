// Bienvenida: qué es, para quién y qué tocar ahora. Hay un solo botón naranja:
// el que mueve el colectivo. Todo lo demás espera.
import { useId, useState } from 'react';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { useApp } from '../ui/AppContext.jsx';
import { Button, Icono, linkTo } from '../ui/kit.jsx';
import { PILOT } from '../config/pilot.js';
import ViajeColectivo from './ViajeColectivo.jsx';

export default function Bienvenida() {
  const { t } = useTranslation();
  const { session } = useApp();
  const [docente, setDocente] = useState(false);
  const panel = useId();

  return <div className="en-bienvenida">
    <header className="pf-wrap en-cabeza">
      <h1 className="pf-h1">{t('en.bienvenida.titulo')}</h1>
      <p className="pf-lead">{t('en.bienvenida.lead')}</p>
    </header>

    <ViajeColectivo conVelocidad={false} compacto extras={<Button to={['probar']} iconEnd="seguir">{t('en.viaje.otra')}</Button>} />

    <div className="pf-wrap en-bienvenida-pie">
      <p className="en-nota">{t('en.bienvenida.nota')}</p>
      <div className="en-acciones">
        <Button kind="secondary" to={['entrar']}>{t('en.bienvenida.codigo')}</Button>
      </div>
      <button type="button" className="en-enlace" onClick={() => session.startGuest('alumno', { to: ['camino'] })}>{t('en.probar.temas')}</button>

      <div className="en-docente">
        <button type="button" className="en-enlace" aria-expanded={docente} aria-controls={panel} onClick={() => setDocente(abierto => !abierto)}>
          {t('en.bienvenida.docente')}<Icono name="abajo" size={20} />
        </button>
        <div id={panel} className="en-docente-opciones" hidden={!docente}>
          <Button kind="secondary" onClick={() => session.startGuest('maestro', { to: ['hoy'] })}>{t('en.bienvenida.ejemplo')}</Button>
          <p className="pf-chico">{t('en.bienvenida.ejemploNota')}</p>
          <Button kind="quiet" to={['entrar']}>{t('en.bienvenida.entrarDocente')}</Button>
        </div>
      </div>

      <nav className="en-leer" aria-label={t('en.bienvenida.leer')}>
        <a href={linkTo(['datos'])}>{t('ui.nav.datos')}</a>
        {PILOT.activo && <a href={linkTo(['piloto'])}>{t('ui.nav.piloto')}</a>}
        <a href={linkTo(['guia'])}>{t('ui.nav.guia')}</a>
      </nav>
    </div>
  </div>;
}
