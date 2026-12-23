// PyFis: quién entró, dónde está y qué pantalla se muestra. Las pantallas viven
// en src/entry (sin cuenta), src/student y src/teacher, y leen todo de useApp().
import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import './ui/pyfis.css';
import { endGuest, getGuest, guestProfileId, moveGuestProgress, startGuest } from './auth/guest.js';
import { contactRequired, getSession, hasContactInfo, logout } from './auth/localAccounts.js';
import { queueAllTeacherContent } from './cloud/teacherContent.js';
import { contentById } from './curriculum/route.js';
import { pickLang } from './i18n/pickLang.js';
import useClassCloud from './hooks/useClassCloud.js';
import useClassNotifications from './hooks/useClassNotifications.js';
import useOfflineStorage from './hooks/useOfflineStorage.js';
import { useTranslation } from './i18n/LanguageProvider.jsx';
import { AppContext } from './ui/AppContext.jsx';
import ScreenBoundary from './ui/ScreenBoundary.jsx';
import Shell, { OpenShell } from './ui/Shell.jsx';
import { useOnline } from './ui/useOnline.js';
import { useRoute } from './ui/useRoute.js';
import { OPEN_PAGES, TEACHER_PAGES, homeRoute } from './utils/appRoute.js';
import { deleteCustomExercisesOf, moveCustomExercises } from './utils/customExercises.js';
import { olvidarTodo } from './utils/memoria.js';
import { setActiveProfile } from './utils/storage.js';

const NotificationsCenter = lazy(() => import('./components/NotificationsCenter.jsx'));
const ProfileSettings = lazy(() => import('./components/ProfileSettings.jsx'));
const QuizProvider = lazy(() => import('./tutor/QuizProvider.jsx'));

const SCREENS = {
  // Sin cuenta
  bienvenida: lazy(() => import('./entry/Bienvenida.jsx')),
  entrar: lazy(() => import('./entry/Entrar.jsx')),
  probar: lazy(() => import('./entry/PrimerViaje.jsx')),
  guia: lazy(() => import('./entry/ComoFunciona.jsx')),
  piloto: lazy(() => import('./entry/Piloto.jsx')),
  datos: lazy(() => import('./entry/Datos.jsx')),
  acerca: lazy(() => import('./entry/Acerca.jsx')),
  // Estudiante
  camino: lazy(() => import('./student/Camino.jsx')),
  contenido: lazy(() => import('./student/Contenido.jsx')),
  mochila: lazy(() => import('./student/Mochila.jsx')),
  clase: lazy(() => import('./student/MiClase.jsx')),
  // Docente
  hoy: lazy(() => import('./teacher/Hoy.jsx')),
  grupo: lazy(() => import('./teacher/Grupo.jsx')),
  biblioteca: lazy(() => import('./teacher/Biblioteca.jsx')),
  crear: lazy(() => import('./teacher/Crear.jsx')),
  proyectar: lazy(() => import('./teacher/Proyectar.jsx')),
  mensajes: lazy(() => import('./teacher/Mensajes.jsx')),
  // Las dos partes
  ayuda: lazy(() => import('./tutor/SinChat.jsx').then(sin => (sin.puedeChatear() ? import('./tutor/TutorChat.jsx') : sin))),
  perfil: lazy(() => import('./student/Perfil.jsx')),
  'sin-internet': lazy(() => import('./student/SinInternet.jsx')),
};

const screenFor = route => SCREENS[route.page === 'camino' && route.id ? 'contenido' : route.page];
// Pantallas que comparten la conversación del tutor y el repaso con tarjetas.
const needsQuiz = route => route.page === 'ayuda' || (route.page === 'mochila' && route.id === 'tarjetas');

function Loading() {
  const { t } = useTranslation();
  return <div className="pf-cargando" role="status">{t('ui.cargando')}</div>;
}

/** Título de la pestaña y posición de la página al cambiar de pantalla. */
function useScreenEffects(route) {
  const { t, language } = useTranslation();
  useEffect(() => {
    const content = contentById(route.id);
    const key = `ui.nav.${route.page}`;
    const place = content ? pickLang(content.short, language) : t(key);
    document.title = place && place !== key ? `${place} · PyFis` : 'PyFis';
  }, [route.page, route.id, language, t]);
  useEffect(() => {
    // Dos cuadros: el primero monta la pantalla, el segundo ya tiene su alto.
    let second = 0;
    const first = requestAnimationFrame(() => { second = requestAnimationFrame(() => window.scrollTo(0, route.scroll ?? 0)); });
    return () => { cancelAnimationFrame(first); cancelAnimationFrame(second); };
  }, [route]);
}

/** Quien todavía no entró: bienvenida, primer viaje, entrar y páginas de lectura. */
function Visitor({ session }) {
  const { t, language } = useTranslation();
  const online = useOnline();
  const [parsed, go] = useRoute('alumno');
  const wanted = window.location.hash.replace(/^#\/?/, '').split('/')[0];
  const route = OPEN_PAGES.includes(parsed.page) ? parsed
    : { page: wanted && (TEACHER_PAGES.includes(wanted) || wanted === 'perfil' || wanted === 'clase') ? 'entrar' : 'bienvenida', id: null, moment: null };
  // Un enlace a un contenido, o «Abrir la app, sin cuenta» desde la portada, entra directo.
  const direct = parsed.page === 'camino' && (Boolean(parsed.id) || new URLSearchParams(window.location.search).has('sin-cuenta'));
  useEffect(() => {
    if (!direct) return;
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.hash);
    session.startGuest('alumno', { stay: true });
  }, [direct, session]);
  useScreenEffects(route);
  const app = useMemo(() => ({ user: null, guest: false, teacher: false, route, go, back: () => window.history.back(), online, session }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [route.page, route.scroll, go, online, session, language, t]);
  const Screen = screenFor(route);
  if (direct) return <div className="pf-app"><Loading /></div>;
  return <AppContext.Provider value={app}>
    <OpenShell><ScreenBoundary screen={route.page}><Suspense fallback={<Loading />}><Screen /></Suspense></ScreenBoundary></OpenShell>
  </AppContext.Provider>;
}

/** Con cuenta o probando sin cuenta. */
function Learner({ user, session }) {
  const online = useOnline();
  const [route, go] = useRoute(user.role);
  const learning = useOfflineStorage();
  const classData = useClassCloud(user, learning);
  const notices = useClassNotifications(user, classData.pkg);
  const [showNotices, setShowNotices] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const teacher = user.role === 'maestro';
  useScreenEffects(route);

  // Quien ya entró no vuelve a ver la bienvenida; el invitado sí puede entrar.
  const misplaced = route.page === 'bienvenida' || (route.page === 'entrar' && !user.guest);
  useEffect(() => { if (misplaced) go(homeRoute(user.role).page, null, null, { replace: true }); }, [misplaced, go, user.role]);

  // Docentes con cuentas de antes de que el teléfono y el correo fueran obligatorios.
  const missingContact = !user.guest && contactRequired(user.role) && !hasContactInfo(user);

  // Al cambiar de pantalla no queda una ventana abierta encima.
  useEffect(() => { setShowNotices(false); setShowSettings(false); }, [route.page, route.id]);

  // Atrás en Android (ver main.jsx) cierra primero la ventana abierta.
  useEffect(() => {
    if (!showNotices && !showSettings) return undefined;
    const onBack = event => { event.preventDefault(); setShowNotices(false); setShowSettings(false); };
    window.addEventListener('pyfis:back', onBack);
    return () => window.removeEventListener('pyfis:back', onBack);
  }, [showNotices, showSettings]);

  const notifications = {
    count: user.guest ? 0 : notices.notificationCount,
    messages: notices.messageNotifications,
    meetings: notices.upcomingMeetings,
    refresh: notices.refresh,
    show: () => { notices.refresh(); setShowNotices(true); },
  };
  const app = {
    user, guest: Boolean(user.guest), teacher, route, go, back: () => window.history.back(), online,
    learning, classData, notifications, session, openSettings: () => setShowSettings(true),
  };
  const [quizOn, setQuizOn] = useState(false);
  if (needsQuiz(route) && !quizOn) setQuizOn(true);

  const Screen = screenFor(route);
  const screen = <ScreenBoundary screen={`${route.page}/${route.id ?? ''}`}><Suspense fallback={<Loading />}>
    {route.page === 'ayuda' ? <div className="pf-wrap"><Screen /></div> : <Screen key={route.id ?? route.page} />}
  </Suspense></ScreenBoundary>;
  const content = quizOn ? <Suspense fallback={<Loading />}><QuizProvider>{screen}</QuizProvider></Suspense> : screen;
  // Adentro del marco de la app, para que tomen sus estilos.
  const windows = <Suspense fallback={null}>
    {(showSettings || missingContact) && <ProfileSettings open required={missingContact} user={user} onClose={() => setShowSettings(false)} onSaved={account => { session.saveProfile(account); classData.syncProfile(account); }} />}
    {showNotices && <NotificationsCenter open onClose={() => setShowNotices(false)} onOpenMessages={() => go(teacher ? 'mensajes' : 'clase')} messageNotifications={notifications.messages} upcomingMeetings={notifications.meetings} />}
  </Suspense>;
  return <AppContext.Provider value={app}>
    {route.page === 'proyectar' ? <div className="pf-app">{content}{windows}</div> : <Shell>{content}{windows}</Shell>}
  </AppContext.Provider>;
}

const cleanAddress = () => window.history.replaceState(null, '', window.location.pathname + window.location.search);
const enterAt = role => window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#/${homeRoute(role).page}`);

export default function App() {
  const [user, setUser] = useState(() => getSession() ?? getGuest());
  setActiveProfile(user?.id);

  const enter = useCallback((next, stay) => { setActiveProfile(next.id); if (!stay) enterAt(next.role); setUser(next); }, []);
  const session = useMemo(() => ({
    /** Probar sin cuenta. `to` = [página, id, momento] elige dónde empezar. */
    startGuest: (role = 'alumno', { stay = false, to = null } = {}) => {
      enter(startGuest(role), stay || Boolean(to));
      if (to) window.location.hash = `#/${to.filter(Boolean).join('/')}`;
    },
    /** Entró con una cuenta. `keepGuest` lleva lo que hizo sin cuenta (solo al crearla). */
    signedIn: (account, { keepGuest = false } = {}) => {
      const guest = getGuest();
      olvidarTodo();
      if (keepGuest && guest) {
        moveGuestProgress(account.id, guest.role);
        moveCustomExercises(guest.id, account.id);
      } else endGuest();
      enter(account);
      // Lo que creó probando ahora es de su cuenta: también se respalda.
      if (keepGuest && guest?.role === 'maestro' && account.role === 'maestro') queueAllTeacherContent();
    },
    logout: () => { olvidarTodo(); endGuest(); logout(); setActiveProfile(null); cleanAddress(); setUser(null); },
    eraseGuest: () => {
      olvidarTodo();
      ['alumno', 'maestro'].forEach(role => deleteCustomExercisesOf(guestProfileId(role)));
      endGuest({ erase: true });
      setActiveProfile(null);
      cleanAddress();
      setUser(null);
    },
    saveProfile: account => setUser(account),
  }), [enter]);

  // Cambiar de cuenta en otra pestaña no puede dejar esta escribiendo en el perfil anterior.
  useEffect(() => {
    const sync = event => {
      if (event.key !== 'guarania:session:v1' && event.key !== 'pyfis:guest') return;
      olvidarTodo();
      setUser(getSession() ?? getGuest());
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  return user ? <Learner key={user.id} user={user} session={session} /> : <Visitor session={session} />;
}
