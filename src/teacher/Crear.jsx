// «Crear»: las herramientas del docente en una lista, cada una con para qué
// sirve. #/crear/<herramienta> la abre con «Volver». Todo lo que ya se podía
// hacer sigue acá (o en «Mi grupo»), guardando igual que antes.
import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import CustomExerciseForm from '../components/CustomExerciseForm.jsx';
import ExerciseFlags from '../components/ExerciseFlags.jsx';
import TeacherActivityStudio from '../components/TeacherActivityStudio.jsx';
import { CustomCardForm } from '../components/TeacherCards.jsx';
import TeacherMeetings from '../components/TeacherMeetings.jsx';
import { exercises as catalogExercises } from '../data/catalogs.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { useApp } from '../ui/AppContext.jsx';
import { BackLink, Button, PageHead, Row, Rows } from '../ui/kit.jsx';
import { getOwnCustomExercises } from '../utils/customExercises.js';
import { deleteCustomFlashcard, getCustomFlashcards } from '../utils/customFlashcards.js';
import Desafio from './crear/Desafio.jsx';
import { pedir } from './pedido.js';
import './teacher.css';

const LessonStudio = lazy(() => import('../components/LessonStudio.jsx'));

const HERRAMIENTAS = [
  { id: 'actividad', icon: 'mochila' },
  { id: 'ejercicio', icon: 'ejercicio' },
  { id: 'diapositivas', icon: 'proyectar' },
  { id: 'tarjetas', icon: 'tarjetas' },
  { id: 'reunion', icon: 'clase' },
  { id: 'desafio', icon: 'jugar' },
];

function Tarjetas() {
  const { t } = useTranslation();
  const [tarjetas, setTarjetas] = useState(getCustomFlashcards);
  const actualizar = () => setTarjetas(getCustomFlashcards());
  return <>
    <CustomCardForm principal onCreated={actualizar} />
    <section className="te-seccion" aria-labelledby="te-mis-tarjetas">
      <h2 id="te-mis-tarjetas" className="pf-h3">{t('te.tarjetas.mias')}</h2>
      {tarjetas.length === 0 ? <p>{t('te.tarjetas.ninguna')}</p> : <ul className="te-tarjetas">
        {tarjetas.map(card => {
          const frente = card.frente_es ?? card.front ?? '';
          return <li key={card.id}>
            <b>{frente}</b>
            <button type="button" className="pf-icono-boton" aria-label={t('teacher.customCardDelete', { name: frente })} onClick={() => { deleteCustomFlashcard(card.id); actualizar(); }}>×</button>
            <p>{card.dorso_concepto ?? card.back ?? ''}</p>
          </li>;
        })}
      </ul>}
    </section>
  </>;
}

function Herramienta({ tool }) {
  const { t } = useTranslation();
  const { guest, go } = useApp();
  const [propios, setPropios] = useState(getOwnCustomExercises);
  const todos = useMemo(() => [...catalogExercises, ...propios], [propios]);
  const titulo = tool === 'ejercicio' ? t('teacher.ownTitle') : t(`te.crear.${tool}`);
  const lead = tool === 'ejercicio' ? t('teacher.ownText') : tool === 'tarjetas' ? t('te.tarjetas.lead') : tool === 'desafio' ? t('te.desafio.lead') : t(`te.crear.${tool}Texto`);

  return <div className="pf-wrap te-herramienta">
    <BackLink to={['crear']}>{t('te.crear.volver')}</BackLink>
    <PageHead title={titulo} lead={lead} />
    {tool === 'actividad' && <TeacherActivityStudio exercises={todos} />}
    {tool === 'ejercicio' && <>
      <CustomExerciseForm exercises={propios} onChange={() => setPropios(getOwnCustomExercises())} />
      <ExerciseFlags exercises={todos} />
    </>}
    {tool === 'diapositivas' && <Suspense fallback={<p className="pf-cargando" role="status">{t('teacher.lessonsLoading')}</p>}>
      <LessonStudio exercises={todos} conCuenta={!guest} onCreateGroup={() => go('grupo', 'nueva')} />
    </Suspense>}
    {tool === 'tarjetas' && <Tarjetas />}
    {tool === 'reunion' && (guest
      ? <div className="te-estrecho">
        <p>{t('te.reunion.cuenta')}</p>
        <p className="te-acciones"><Button to={['entrar']}>{t('te.grupo.invitadoBoton')}</Button></p>
      </div>
      : <TeacherMeetings />)}
    {tool === 'desafio' && <Desafio />}
  </div>;
}

export default function Crear() {
  const { t } = useTranslation();
  const { route, guest } = useApp();
  useEffect(() => { pedir('dentro', true); }, []);
  if (HERRAMIENTAS.some(item => item.id === route.id)) return <Herramienta tool={route.id} />;

  return <div className="pf-wrap">
    <PageHead title={t('ui.nav.crear')} lead={t('te.crear.lead')} />
    <div className="te-estrecho">
      <Rows>
        {HERRAMIENTAS.map(({ id, icon }) => <Row key={id} to={['crear', id]} icon={icon} title={t(`te.crear.${id}`)}
          text={guest && id === 'reunion' ? `${t(`te.crear.${id}Texto`)} ${t('te.crear.cuenta')}` : t(`te.crear.${id}Texto`)} />)}
      </Rows>
      <p className="te-dato te-nota">{t('te.crear.guardado')}</p>
    </div>
  </div>;
}
