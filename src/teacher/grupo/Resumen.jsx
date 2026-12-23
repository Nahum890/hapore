// Lo que se ve de un grupo: dónde dar una mano, cómo va sobre la línea, las
// banderitas y la lista (por código o nombre, sin puestos, notas ni porcentajes).
import Avatar from '../../components/Avatars.jsx';
import { contentById, ROUTE_IDS } from '../../curriculum/route.js';
import { pickLang, topicById } from '../../curriculum/topics/recorrido.js';
import { exercises as catalogExercises, localizeCatalogItem } from '../../data/catalogs.js';
import { useTranslation } from '../../i18n/LanguageProvider.jsx';
import { allFlags } from '../../pedagogy/flags.js';
import { Button, Icono } from '../../ui/kit.jsx';
import LineMap from '../../ui/LineMap.jsx';
import { formatRoute } from '../../utils/appRoute.js';
import { whatsappLink } from '../../utils/contact.js';
import { getOwnCustomExercises } from '../../utils/customExercises.js';
import { fechaConHora, minuscula } from '../comun.js';
import { avanceDelGrupo, banderasDelGrupo, dondeAyudar, estadoDeParada, estudianteDe, porNombre } from '../logica.js';

const MOTIVOS_DE_PRACTICA = new Set(['unidades', 'signo', 'calculo']);
const mayuscula = texto => texto.charAt(0).toUpperCase() + texto.slice(1);
// Después de dos puntos va en minúscula, salvo las siglas (MRU).
const trasDosPuntos = texto => (/^.[a-záéíóúñ’\s]/.test(texto) ? minuscula(texto) : texto);

/** Nombres visibles de contenidos y banderitas (de tema o propias). */
function useNombres() {
  const { t, language } = useTranslation();
  const banderas = allFlags();
  const contenido = id => pickLang(contentById(id).short, language);
  const bandera = clave => {
    const flag = banderas.find(item => item.id === clave);
    if (!flag) return { nombre: t('te.grupo.banderaOtra'), color: 'var(--pf-texto-2)' };
    return { nombre: flag.builtin ? t(`dash.topic.${flag.id}`) : flag.name, color: flag.color };
  };
  const orden = claves => [...claves].sort((a, b) => {
    const lugar = clave => { const i = banderas.findIndex(item => item.id === clave); return i < 0 ? banderas.length : i; };
    return lugar(a) - lugar(b);
  });
  return { contenido, bandera, orden, de: clave => (contentById(clave) ? contenido(clave) : bandera(clave).nombre) };
}

function DondeAyudar({ miembros }) {
  const { t, language } = useTranslation();
  const { contenido } = useNombres();
  const ayuda = dondeAyudar(miembros);
  // La primera es la que más conviene: su botón es la acción principal.
  const proyectar = (id, primera) => <Button kind={primera ? 'primary' : 'secondary'} icon="proyectar" to={['proyectar', id]}>{t('te.grupo.proyectar', { name: contenido(id) })}</Button>;
  return <section className="te-seccion" aria-labelledby="te-ayuda">
    <h2 id="te-ayuda" className="pf-h2">{t('te.grupo.ayuda')}</h2>
    {!ayuda.listo ? <p>{t('te.grupo.ayudaPoco')}</p>
      : !ayuda.errores.length && !ayuda.contenidos.length ? <p>{t('te.grupo.ayudaNada')}</p>
        : <ul className="te-manos">
          {ayuda.errores.map((item, i) => <li key={item.key}>
            <h3 className="pf-h3">{mayuscula(t(`error.${item.key}`))}</h3>
            <p className="te-dato">{t('teacher.challengeCount', { n: item.cantidad })}</p>
            <p>{t(`te.grupo.hacer.${item.key}`)}</p>
            {proyectar(item.contentId, i === 0)}
          </li>)}
          {ayuda.contenidos.map((item, i) => <li key={item.contentId}>
            <h3 className="pf-h3">{t('te.grupo.costo', { name: contenido(item.contentId), n: item.cantidad })}</h3>
            <p>{t('te.grupo.costoHacer', { ojo: trasDosPuntos(pickLang(topicById(item.contentId).mistake, language)) })}</p>
            {proyectar(item.contentId, i === 0 && !ayuda.errores.length)}
          </li>)}
        </ul>}
  </section>;
}

function Avance({ estudiantes }) {
  const { t } = useTranslation();
  const avance = avanceDelGrupo(estudiantes);
  return <section className="te-seccion" aria-labelledby="te-avance">
    <h2 id="te-avance" className="pf-h2">{t('te.grupo.linea')}</h2>
    {avance.hayPorContenido ? <>
      <p className="te-dato">{t('te.grupo.lineaNota', { total: avance.conDatos })}</p>
      <LineMap label={t('te.grupo.linea')} href={id => formatRoute({ page: 'biblioteca', id })}
        states={Object.fromEntries(ROUTE_IDS.map(id => [id, estadoDeParada(avance.porContenido[id], avance.conDatos)]))}
        data={id => (avance.porContenido[id] ? t('te.grupo.lineaDato', { n: avance.porContenido[id], total: avance.conDatos }) : null)} />
    </> : <p>{t('te.grupo.lineaSoloTiro')}</p>}
  </section>;
}

function Banderas({ estudiantes }) {
  const { t } = useTranslation();
  const { bandera, orden } = useNombres();
  const datos = banderasDelGrupo(estudiantes);
  if (!Object.keys(datos).length) return null;
  return <section className="te-seccion" aria-labelledby="te-banderas">
    <h2 id="te-banderas" className="pf-h2">{t('te.grupo.banderas')}</h2>
    <p className="te-dato">{t('te.grupo.banderasNota')}</p>
    <ul className="te-banderas">
      {orden(Object.keys(datos)).map(clave => {
        const { nombre, color } = bandera(clave);
        return <li key={clave}>
          <span className="te-bandera-color" style={{ background: color }} aria-hidden="true" />
          <b>{nombre}</b>
          <span className="te-dato">{t('te.grupo.practicaron', { n: datos[clave].practicaron })}{datos[clave].cuesta > 0 && ` · ${t('te.grupo.conDificultad', { n: datos[clave].cuesta })}`}</span>
        </li>;
      })}
    </ul>
  </section>;
}

function Contacto({ persona }) {
  const { t } = useTranslation();
  if (!persona.phone && !persona.email) return <p className="te-dato">{t('contact.missing')}</p>;
  const wa = whatsappLink(persona.phone);
  return <p className="te-contactos">
    {persona.phone && <a href={`tel:${persona.phone.replace(/[^\d+]/g, '')}`}>{persona.phone}</a>}
    {wa && <a href={wa} target="_blank" rel="noreferrer">WhatsApp</a>}
    {persona.email && <a href={`mailto:${persona.email}`}>{persona.email}</a>}
  </p>;
}

/** Los últimos ejercicios (solo de quienes usan este mismo aparato). */
function Ultimos({ lista }) {
  const { t, language } = useTranslation();
  const { contenido } = useNombres();
  const porId = new Map([...catalogExercises, ...getOwnCustomExercises()].map(item => [item.id, item]));
  const titulo = item => {
    const ejercicio = porId.get(item.ejercicio);
    if (ejercicio) return localizeCatalogItem(ejercicio, language).question;
    return item.contenido ? contenido(item.contenido) : t('te.grupo.ejercicio');
  };
  const motivo = clave => (MOTIVOS_DE_PRACTICA.has(clave) ? t(`te.grupo.motivo.${clave}`) : t(`error.${clave}`));
  return <>
    <h4>{t('te.grupo.ultimos')}</h4>
    <ol className="te-ultimos">
      {lista.map((item, i) => <li key={i}>
        <span>{titulo(item)}</span>
        <span className="te-dato">{item.bien ? t('te.grupo.salio') : item.motivo ? `${t('te.grupo.revisar')}: ${motivo(item.motivo)}` : t('te.grupo.revisar')}</span>
      </li>)}
    </ol>
  </>;
}

function Lista({ estudiantes, ejemplo }) {
  const { t } = useTranslation();
  const { contenido, de } = useNombres();
  const estado = persona => {
    if (persona.estado === 'sin-datos') return t('te.grupo.sinDatos');
    if (persona.estado === 'sin-actividad') return t('te.grupo.sinActividad');
    if (persona.ultimaSubida) return t('te.grupo.ultima', { cuando: fechaConHora(persona.ultimaSubida) });
    return t(ejemplo ? 'te.grupo.conActividad' : 'te.grupo.enAparato');
  };
  return <section className="te-seccion" aria-labelledby="te-lista">
    <h2 id="te-lista" className="pf-h2">{t('te.grupo.lista')}</h2>
    <p className="te-dato">{t(estudiantes.some(persona => persona.ultimos.length) ? 'te.grupo.notaLocal' : 'te.grupo.nota')}</p>
    <ul className="te-alumnos">
      {estudiantes.map(persona => {
        const temas = ROUTE_IDS.filter(id => persona.practica[id]).map(contenido);
        return <li key={persona.id}>
          <details>
            <summary>
              <Avatar id={persona.avatar} name={persona.nombre} size={40} />
              <b>{persona.nombre}</b>
              <span className="te-alumno-estado">{estado(persona)}</span>
              <Icono name="abajo" size={20} />
            </summary>
            <div className="te-alumno-detalle">
              {persona.estado === 'activo' && <>
                {persona.intentos > 0 && <p>{t('te.grupo.hizo', { n: persona.intentos, k: persona.resueltos })}</p>}
                <p>{temas.length ? t('te.grupo.practico', { temas: temas.join(', ') }) : t('te.grupo.sinTemas')}</p>
                {persona.tarjetas > 0 && <p>{t('te.grupo.tarjetas', { n: persona.tarjetas })}</p>}
                {persona.repasar.length > 0 && <p><b>{t('te.grupo.repasar')}</b> {persona.repasar.map(de).join(', ')}</p>}
                {persona.ultimos.length > 0 && <Ultimos lista={persona.ultimos} />}
              </>}
              {!ejemplo && <Contacto persona={persona} />}
            </div>
          </details>
        </li>;
      })}
    </ul>
  </section>;
}

/** `ejemplo`: grupo inventado (sin cuenta); no hay aparato ni contactos que mostrar. */
export default function Resumen({ miembros, ejemplo = false }) {
  const estudiantes = porNombre(miembros.map(estudianteDe));
  return <>
    <DondeAyudar miembros={miembros} />
    <Avance estudiantes={estudiantes} />
    <Banderas estudiantes={estudiantes} />
    <Lista estudiantes={estudiantes} ejemplo={ejemplo} />
  </>;
}
