// Créditos, versión, fuentes y licencias.
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { FORMULA_NOTE, SOURCES } from '../curriculum/sources.js';
import Equipo from '../ui/Equipo.jsx';
import { linkTo } from '../ui/kit.jsx';
import { APP_VERSION_LABEL } from '../version.js';
import { Lectura, Seccion } from './Lectura.jsx';

export default function Acerca() {
  const { t, language } = useTranslation();
  return <Lectura titulo={t('ui.nav.acerca')} lead={t('en.acerca.lead')}>
    <div className="en-creditos">
      <p><b>{t('ui.creditos')}</b></p>
      <Equipo />
      <p className="pf-chico">{t('en.acerca.version', { v: APP_VERSION_LABEL })}</p>
    </div>

    <Seccion titulo={t('en.acerca.fuentes')}>
      <p>{t('en.acerca.fuentesTexto')}</p>
      <ul className="en-fuentes">
        {Object.values(SOURCES).map(fuente => <li key={fuente.id}>
          <b>{fuente.title}</b>
          {fuente.resolution && <span>{fuente.resolution}</span>}
        </li>)}
      </ul>
      <p className="pf-chico">{language === 'es' ? FORMULA_NOTE.es : FORMULA_NOTE.gn}</p>
    </Seccion>

    <Seccion titulo={t('en.acerca.licencias')}>
      <p>{t('en.acerca.codigo')}</p>
      <p>{t('en.acerca.letras')}</p>
    </Seccion>

    <p className="en-mas">
      <a href={linkTo(['guia'])}>{t('ui.nav.guia')}</a>
      <a href={linkTo(['datos'])}>{t('ui.nav.datos')}</a>
      <a href={linkTo(['piloto'])}>{t('ui.nav.piloto')}</a>
    </p>
  </Lectura>;
}
