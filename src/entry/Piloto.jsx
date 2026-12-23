// «Qué es el piloto». Se configura en src/config/pilot.js. Quien entra como
// docente ve además cuántas actividades lleva.
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { avanceDelPiloto } from '../teacher/piloto.js';
import { useRegistro } from '../teacher/registro.js';
import { useApp } from '../ui/AppContext.jsx';
import { Row, Rows, linkTo } from '../ui/kit.jsx';
import { PILOT } from '../config/pilot.js';
import { Lectura, Seccion } from './Lectura.jsx';

export default function Piloto() {
  const { t } = useTranslation();
  const { teacher } = useApp();
  const { registro } = useRegistro();
  if (!PILOT.activo) return <Lectura titulo={t('ui.nav.piloto')} lead={t('en.piloto.inactivo')} />;

  return <Lectura titulo={t('ui.nav.piloto')} lead={t('en.piloto.lead')}>
    <Rows>
      <Row icon="hoy" title={t('en.piloto.actividades', { n: PILOT.actividades })} text={t('en.piloto.actividadesT')} />
      <Row icon="bien" title={t('en.piloto.nota')} text={t('en.piloto.notaT')} />
      <Row icon="salir" title={t('en.piloto.dejar')} text={t('en.piloto.dejarT')} />
      <Row icon="camino" title={t('en.piloto.app')} text={t('en.piloto.appT')} />
    </Rows>
    <Seccion titulo={t('en.piloto.docente')}>
      <p>{t('en.piloto.docenteT')}</p>
      {teacher && <p><b>{t(...avanceDelPiloto(registro))}</b></p>}
    </Seccion>
    <p><a href={linkTo(['datos'])}>{t('ui.nav.datos')}</a></p>
  </Lectura>;
}
