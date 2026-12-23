// Crear un grupo (en la nube o con código local), elegir los contenidos que va a
// ver y administrar los grupos creados. Viene de la antigua pantalla docente y
// guarda igual que antes.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CardPicker, CustomCardForm } from './TeacherCards.jsx';
import { buildClassContent, createCloudClass, deleteCloudClass, listTeacherClasses } from '../cloud/classCloud.js';
import { getTeacherTopics, setTeacherTopics } from '../curriculum/progress.js';
import { STATIONS, contentById, resolveContentId } from '../curriculum/route.js';
import { pickLang } from '../curriculum/topics/recorrido.js';
import { exercises as catalogExercises, flashcards as flashcardsData, quizBank } from '../data/catalogs.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { getFlagState, withFlags } from '../pedagogy/flags.js';
import { useApp } from '../ui/AppContext.jsx';
import { Button, Plate } from '../ui/kit.jsx';
import { encodeClassConfig } from '../utils/classCode.js';
import { registerClassCode } from '../utils/classroom.js';
import { getOwnCustomExercises } from '../utils/customExercises.js';
import { deleteCustomFlashcard, getCustomFlashcards } from '../utils/customFlashcards.js';

// Situaciones de práctica (nombres visibles en messages.js: scenario.<id>).
const SUBTEMAS = ['dron', 'basketball', 'wall'];

function TopicButtons({ selected, onToggle }) {
  const { t } = useTranslation();
  return <div className="teacher-topic-options">{SUBTEMAS.map(id => <button key={id} type="button" aria-pressed={selected.includes(id)} className={selected.includes(id) ? 'is-selected' : ''} onClick={() => onToggle(id)}>{t(`scenario.${id}`)}</button>)}</div>;
}

/** Contenidos que el grupo ve en «Mi clase». */
function ContentPicker({ selected, onChange }) {
  const { t, language } = useTranslation();
  const toggle = id => onChange(selected.includes(id) ? selected.filter(item => item !== id) : [...selected, id]);
  return <details className="teacher-block te-contenidos">
    <summary>{selected.length ? t('te.grupo.contenidos', { n: selected.length }) : t('te.grupo.contenidosNinguno')}</summary>
    <p className="field-help">{t('te.grupo.contenidosAyuda')}</p>
    <div className="te-contenidos-estaciones">
      {STATIONS.map(station => <fieldset key={station.id} data-tono={station.tone}>
        <legend><Plate station={station} /></legend>
        {station.contents.map(id => <label key={id}>
          <input type="checkbox" checked={selected.includes(id)} onChange={() => toggle(id)} />
          <span>{pickLang(contentById(id).short, language)}</span>
        </label>)}
      </fieldset>)}
    </div>
  </details>;
}

export function CloudClassSetup({ teacher }) {
  const { t } = useTranslation();
  const { go } = useApp();
  const [customExercises] = useState(getOwnCustomExercises);
  const allExercises = useMemo(() => [...catalogExercises, ...customExercises], [customExercises]);
  const [customCards, setCustomCards] = useState(getCustomFlashcards);
  const allCards = useMemo(() => [...flashcardsData, ...customCards], [customCards]);
  const customIds = useMemo(() => new Set(customCards.map(card => card.id)), [customCards]);
  const [title, setTitle] = useState('');
  const [topics, setTopics] = useState(() => [...new Set(getTeacherTopics().map(resolveContentId).filter(Boolean))]);
  const [subtopics, setSubtopics] = useState(SUBTEMAS);
  const [selectedCards, setSelectedCards] = useState(() => flashcardsData.map(card => card.id));
  const [selectedExercises, setSelectedExercises] = useState(() => customExercises.map(item => item.id));
  const [exerciseCount, setExerciseCount] = useState(Math.min(3, allExercises.length));
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const eligibleExercises = allExercises.filter(item => subtopics.includes(item.scenario) && (!item.custom || selectedExercises.includes(item.id)));
  const exerciseLimit = Math.min(10, eligibleExercises.length);
  const valid = title.trim().length > 0 && subtopics.length > 0 && selectedCards.length >= 5
    && Number.isInteger(Number(exerciseCount)) && Number(exerciseCount) >= 1 && Number(exerciseCount) <= exerciseLimit;
  const toggleTopic = id => { setSubtopics(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]); setCreated(null); };
  const toggleExercise = id => { setSelectedExercises(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]); setCreated(null); };
  const chooseContents = ids => { setTopics(ids); setTeacherTopics(ids); setCreated(null); };

  const submit = async event => {
    event.preventDefault();
    if (!valid || busy) return;
    setBusy(true); setError(''); setCopied(false);
    try {
      const cards = allCards.filter(card => selectedCards.includes(card.id));
      const sharedExercises = customExercises.filter(item => selectedExercises.includes(item.id) && subtopics.includes(item.scenario));
      const content = buildClassContent({
        config: { subtemas: subtopics, ejercicios: Number(exerciseCount), flashcards: cards.length, topics },
        cards,
        // Ejercicios propios del docente (con su banderita) viajan con la clase.
        exercises: withFlags(sharedExercises, getFlagState().byExercise),
        flags: getFlagState(),
      });
      const result = await createCloudClass({ title: title.trim(), teacherName: teacher.name, teacherAvatar: teacher.avatar, teacherPhone: teacher.phone, teacherEmail: teacher.email, content });
      setCreated(result);
      window.dispatchEvent(new Event('teacher-classes-changed'));
    } catch (failure) {
      setError(failure.offline ? t('teacher.createOffline') : t('teacher.createError', { msg: failure.message }));
    } finally { setBusy(false); }
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(created.code); setCopied(true); } catch { setError(t('teacher.copyError')); }
  };

  return <form className="teacher-block class-setup-form" onSubmit={submit}>
    <label className="teacher-field">{t('teacher.s1')}<input className="quiz-input" value={title} onChange={event => { setTitle(event.target.value); setCreated(null); }} maxLength={80} /></label>
    <ContentPicker selected={topics} onChange={chooseContents} />
    <fieldset className="teacher-topic-picker"><legend>{t('teacher.s2')}</legend>
      <TopicButtons selected={subtopics} onToggle={toggleTopic} />
    </fieldset>
    <div className="class-setup-step"><h4>{t('teacher.s3')}</h4>
      <CardPicker cards={allCards} selected={selectedCards} onChange={ids => { setSelectedCards(ids); setCreated(null); }} customIds={customIds} onDeleteCustom={id => { deleteCustomFlashcard(id); setCustomCards(getCustomFlashcards()); setSelectedCards(current => current.filter(item => item !== id)); setCreated(null); }} />
      <CustomCardForm onCreated={card => { setCustomCards(getCustomFlashcards()); setSelectedCards(current => [...current, card.id]); setCreated(null); }} />
      {selectedCards.length < 5 && <p className="field-error">{t('teacher.min5')}</p>}
    </div>
    <div className="class-setup-step"><h4>{t('teacher.s4')}</h4>
      <label className="teacher-field">{t('teacher.exerciseCount', { n: exerciseLimit })}<input className="quiz-input" type="number" min="1" max={Math.max(1, exerciseLimit)} step="1" value={exerciseCount} onChange={event => { setExerciseCount(event.target.value); setCreated(null); }} /></label>
      {customExercises.length > 0 && <fieldset className="card-picker"><legend>{t('teacher.includeOwn')}</legend><ul className="card-picker-list">{customExercises.map(item => <li key={item.id}>
        <label><input type="checkbox" checked={selectedExercises.includes(item.id)} onChange={() => toggleExercise(item.id)} /><span><strong>{item.question}</strong><small>{t(`scenario.${item.scenario}`)}{!subtopics.includes(item.scenario) ? t('teacher.notChosen') : ''}</small></span></label>
      </li>)}</ul></fieldset>}
    </div>
    {!title.trim() && <p className="field-help">{t('teacher.nameHelp')}</p>}
    {!!title.trim() && !subtopics.length && <p className="field-error">{t('teacher.pickOne')}</p>}
    {selectedCards.length >= 5 && (exerciseLimit === 0 || Number(exerciseCount) > exerciseLimit) && <p className="field-error">{t('teacher.checkCounts')}</p>}
    {error && <p className="teacher-error" role="alert">{error}</p>}
    {!created && <button type="submit" className="btn btn-primary" disabled={!valid || busy}>{t(busy ? 'teacher.creating' : 'teacher.s5')}</button>}
    {created && <div className="class-code-result" role="status">
      <span className="panel-eyebrow">{t('teacher.ready')}</span>
      <p className="class-code-display">{t('teacher.classCode')} <strong>{created.code}</strong></p>
      <button type="button" className="btn btn-primary" onClick={copy}>{t(copied ? 'teacher.copied' : 'teacher.copy')}</button>
      <p className="field-help">{t('teacher.cloudHelp')}</p>
      <div className="te-acciones">
        <Button kind="secondary" iconEnd="seguir" onClick={() => go('grupo')}>{t('te.grupo.volver')}</Button>
        <button type="button" className="btn btn-secondary" onClick={() => { setCreated(null); setTitle(''); }}>{t('teacher.another')}</button>
      </div>
    </div>}
  </form>;
}

export function CloudClassList() {
  const { t } = useTranslation();
  const [classes, setClasses] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [confirmId, setConfirmId] = useState(null);
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setClasses(await listTeacherClasses()); }
    catch (failure) { setError(failure.offline ? 'offline' : failure.message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    window.addEventListener('online', load);
    return () => window.removeEventListener('online', load);
  }, [load]);

  return <section className="teacher-block cloud-class-list" aria-label={t('teacher.classesTitle')}>
    <div className="cloud-class-list-head"><h2>{t('teacher.classesTitle')}</h2><button type="button" className="btn btn-secondary" onClick={load} disabled={loading}>{t(loading ? 'teacher.refreshing' : 'teacher.refresh')}</button></div>
    {error && <p className="field-error" role="status">{error === 'offline' ? t('teacher.listOffline') : t('teacher.listError', { msg: error })}</p>}
    {classes && classes.length === 0 && <p className="field-help">{t('teacher.noClasses')}</p>}
    {classes?.map(item => <article key={item.id} className="cloud-class-card">
      <header>
        <div><strong>{item.title}</strong><span className="class-code-display">{t('teacher.code')} <strong>{item.code}</strong></span></div>
        {confirmId === item.id
          ? <span className="cloud-class-delete"><button type="button" className="btn btn-danger" onClick={async () => { try { await deleteCloudClass(item.id); } catch (failure) { setError(failure.message); } setConfirmId(null); load(); window.dispatchEvent(new Event('teacher-classes-changed')); }}>{t('teacher.confirmDelete')}</button><button type="button" className="btn btn-secondary" onClick={() => setConfirmId(null)}>{t('common.cancel')}</button></span>
          : <button type="button" className="btn btn-secondary" onClick={() => setConfirmId(item.id)}>{t('teacher.deleteClass')}</button>}
      </header>
      <p className="field-help">{t('teacher.groupMemberCount', { n: item.class_members?.length ?? 0 })}</p>
    </article>)}
  </section>;
}

/** Sin la nube: código de práctica para aplicar la misma selección en otro aparato. */
export function LocalClassSetup({ teacher }) {
  const { t } = useTranslation();
  const { classData } = useApp();
  const classConfig = classData.localConfig;
  return <>
    <p className="field-help cloud-missing">{t('teacher.cloudMissing')}</p>
    {classConfig ? <div className="teacher-block">
      <p>{t('teacher.savedPractice')}</p>
      <p className="class-code-display">{t('teacher.practiceCode')} <strong>{encodeClassConfig(classConfig)}</strong></p>
      <button type="button" className="btn btn-secondary" onClick={() => classData.joinLocal(null)}>{t('teacher.removeConfig')}</button>
    </div> : <TeacherControls teacherId={teacher.id} />}
  </>;
}

function TeacherControls({ teacherId }) {
  const { t } = useTranslation();
  const [allExercises] = useState(() => [...catalogExercises, ...getOwnCustomExercises()]);
  const totalCards = flashcardsData.length + quizBank.filter(item => item.tipo === 'abierta').length;
  const availableExercises = Math.min(10, allExercises.length);
  const availableCards = Math.min(20, totalCards);
  const [flashcards, setFlashcards] = useState(Math.min(10, availableCards));
  const [exerciseCount, setExerciseCount] = useState(Math.min(3, availableExercises));
  const [subtopics, setSubtopics] = useState(SUBTEMAS);
  const [code, setCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const config = useMemo(() => ({ flashcards: Number(flashcards), ejercicios: Number(exerciseCount), subtemas: subtopics }), [flashcards, exerciseCount, subtopics]);
  const valid = Number.isInteger(config.flashcards) && config.flashcards >= 5 && config.flashcards <= availableCards
    && Number.isInteger(config.ejercicios) && config.ejercicios >= 1 && config.ejercicios <= availableExercises
    && subtopics.length > 0;
  const nextCode = valid ? encodeClassConfig(config) : '';

  const toggle = id => {
    setCode(''); setCopied(false); setError('');
    setSubtopics(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
  };

  const createCode = event => {
    event.preventDefault();
    if (!valid) return;
    setCode(nextCode); setCopied(false); setError('');
    registerClassCode({ teacherId, code: nextCode, config });
  };

  const copyCode = async () => {
    try { await navigator.clipboard.writeText(code); setCopied(true); setError(''); }
    catch { setCopied(false); setError(t('teacher.copyError')); }
  };

  const updateCount = (setter, value) => { setter(value); setCode(''); setCopied(false); };

  return <form className="teacher-block class-setup-form" onSubmit={createCode}>
    <fieldset className="teacher-topic-picker"><legend>{t('teacher.p1')}</legend>
      <TopicButtons selected={subtopics} onToggle={toggle} />
      <small>{t('teacher.p1note')}</small>
    </fieldset>

    <details className="class-quantity-options"><summary>{t('teacher.adjust')}</summary>
      <label className="teacher-field">{t('teacher.cards')}<input className="quiz-input" type="number" min="5" max={availableCards} step="1" value={flashcards} onChange={event => updateCount(setFlashcards, event.target.value)} /></label>
      <label className="teacher-field">{t('teacher.exercises')}<input className="quiz-input" type="number" min="1" max={availableExercises} step="1" value={exerciseCount} onChange={event => updateCount(setExerciseCount, event.target.value)} /></label>
      <small>{t('teacher.keep')}</small>
    </details>

    {!subtopics.length && <p className="field-error">{t('teacher.pickOne')}</p>}
    {!valid && subtopics.length > 0 && <p className="field-error">{t('teacher.checkCounts')}</p>}
    {!code && <button type="submit" className="btn btn-primary" disabled={!valid}>{t('teacher.p2')}</button>}
    {code && <div className="class-code-result" role="status">
      <span className="panel-eyebrow">{t('teacher.ready')}</span>
      <p className="class-code-display">{t('teacher.practiceCode')} <strong>{code}</strong></p>
      <button type="button" className="btn btn-primary" onClick={copyCode}>{t(copied ? 'teacher.copied' : 'teacher.copy')}</button>
      <p className="field-help">{t('teacher.localHelp')}</p>
      <button type="button" className="btn btn-secondary" onClick={() => { setCode(''); setCopied(false); }}>{t('teacher.anotherCode')}</button>
    </div>}
    {error && <p className="teacher-error" role="alert">{error}</p>}
  </form>;
}
