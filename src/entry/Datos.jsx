// «Cómo cuidamos tus datos»: solo lo que el programa hace hoy. Los compromisos
// del piloto van aparte y dichos como tales. Si cambia lo que se guarda o lo
// que se envía (cloud/, ai/, auth/, supabase/), hay que revisar esta página.
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { isCloudConfigured } from '../cloud/cloudClient.js';
import { linkTo } from '../ui/kit.jsx';
import { PILOT } from '../config/pilot.js';
import { Lectura, Seccion } from './Lectura.jsx';

export default function Datos() {
  const { t } = useTranslation();
  const nube = isCloudConfigured(); // sin nube no hay clases ni respaldo

  return <Lectura titulo={t('ui.nav.datos')} lead={t('en.datos.lead')}>
    <Seccion titulo={t('en.datos.sinT')}>
      <p>{t('en.datos.sin1')}</p>
      <p>{t('en.datos.sin2')}</p>
    </Seccion>

    <Seccion titulo={t('en.datos.conT')}>
      <p>{t('en.datos.con1')}</p>
      <p>{t('en.datos.con2')}</p>
      <p>{nube ? t('en.datos.conNube') : t('en.datos.conLocal')}</p>
      <p>{t('en.datos.con3')}</p>
    </Seccion>

    {nube && <Seccion titulo={t('en.datos.claseT')}>
      <p>{t('en.datos.clase1')}</p>
      <ul className="en-lista">
        <li>{t('en.datos.ve1')}</li>
        <li>{t('en.datos.ve3')}</li>
        <li>{t('en.datos.ve4')}</li>
        <li>{t('en.datos.ve5')}</li>
        <li>{t('en.datos.ve6')}</li>
      </ul>
      <p>{t('en.datos.clase2')}</p>
      <p>{t('en.datos.clase3')}</p>
      <p>{t('en.datos.clase4')}</p>
    </Seccion>}

    {nube && <Seccion titulo={t('en.datos.docenteT')}>
      <p>{t('en.datos.docente1')}</p>
      <p>{t('en.datos.docente2')}</p>
    </Seccion>}

    <Seccion titulo={t('en.datos.ayudaT')}>
      <p>{t('en.datos.ayuda1')}</p>
      <p>{t('en.datos.ayuda2')}</p>
      <p>{t('en.datos.ayuda3')}</p>
      {nube && <p>{t('en.datos.ayudaSesion')}</p>}
    </Seccion>

    <Seccion titulo={t('en.datos.vozT')}>
      <p>{t('en.datos.voz1')}</p>
    </Seccion>

    <Seccion titulo={t('en.datos.noT')}>
      <p>{t('en.datos.no1')}</p>
    </Seccion>

    <Seccion titulo={t('en.datos.borrarT')}>
      <p>{t('en.datos.borrar1')}</p>
    </Seccion>

    {PILOT.activo && <Seccion titulo={t('en.datos.pilotoT')}>
      <p className="pf-chico">{t('en.datos.pilotoNota')}</p>
      <p>{t('en.datos.piloto1')}</p>
      <p>{t('en.datos.piloto2')}</p>
      <p><a href={linkTo(['piloto'])}>{t('ui.nav.piloto')}</a></p>
    </Seccion>}
  </Lectura>;
}
