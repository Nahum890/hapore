// Práctica de tiro parabólico que ya existía: ejercicios con simulador, dibujo
// de la trayectoria, minijuego y laboratorio. Se abre desde «Practicá» en
// Movimiento parabólico (movida desde App.jsx; las pistas siguen siendo del tutor).
import { useEffect, useMemo, useState } from 'react';
import '../components/TutorModes.css';
import ExerciseCard from '../components/ExerciseCard.jsx';
import Icon from '../components/Icon.jsx';
import TrajectoryDrawingPractice from '../components/TrajectoryDrawingPractice.jsx';
import TutorCard from '../components/TutorCard.jsx';
import { exercises as builtInExercises, localizeCatalogItem } from '../data/catalogs.js';
import { useMission } from '../hooks/useMission.js';
import { useTutor } from '../hooks/useTutor.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { recommendExercise } from '../pedagogy/progression.js';
import CanvasSimulator from '../simulator/CanvasSimulator.jsx';
import ExplorationLab from '../simulator/ExplorationLab.jsx';
import PredictLaunchGame from '../simulator/PredictLaunchGame.jsx';
import { useApp } from '../ui/AppContext.jsx';
import { selectClassExercises } from '../utils/classCode.js';
import { getCustomExercises } from '../utils/customExercises.js';

// Tres situaciones con el mismo motor físico (nombres en messages.js: scenario.*).
const SCENARIOS = [{ id: 'dron', icon: 'launch' }, { id: 'basketball', icon: 'ball' }, { id: 'wall', icon: 'wall' }];

function handlePracticeTabKeyDown(event) {
  const tabs = [...event.currentTarget.parentElement.querySelectorAll('[role="tab"]')];
  const current = tabs.indexOf(event.currentTarget);
  const target = event.key === 'ArrowRight' ? (current + 1) % tabs.length
    : event.key === 'ArrowLeft' ? (current - 1 + tabs.length) % tabs.length
      : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : -1;
  if (target < 0) return;
  event.preventDefault();
  tabs[target].focus();
  tabs[target].click();
}

export default function ParabolicPractice({ topicName }) {
  const { t, language } = useTranslation();
  const { user, learning, classData } = useApp();
  const { tutor, ask } = useTutor();
  const [practiceMode, setPracticeMode] = useState('ejercicio');
  const [simulationSubmission, setSimulationSubmission] = useState(null);
  const visibleExercises = useMemo(() => {
    const pool = [...builtInExercises, ...getCustomExercises(), ...(classData.pkg?.content?.exercises ?? [])];
    const unique = [...new Map(pool.map(item => [item.id, item])).values()];
    return selectClassExercises(unique, classData.config).map(item => localizeCatalogItem(item, language));
  }, [classData.config, classData.pkg, language]);
  const { mission, currentExercise, index, next, prev } = useMission(visibleExercises, learning.currentExercise, learning.onSelectExercise);
  useEffect(() => {
    ask({ type: 'section', section: 'simulador', role: user.role, topic: topicName, exerciseId: 'movimiento-parabolico' });
  }, [ask, topicName, user.role]);
  const availableScenarios = SCENARIOS.filter(scenario => visibleExercises.some(item => item.scenario === scenario.id));
  const recommendation = recommendExercise(visibleExercises, currentExercise?.id, learning.attemptLog);
  const selectScenario = scenarioId => {
    const first = visibleExercises.find(item => item.scenario === scenarioId);
    if (first) { learning.onSelectExercise(first.id); setSimulationSubmission(null); }
  };

  return <>
      <div className="tutor-mode-tabs practice-mode-tabs" role="tablist" aria-label={t('practice.tabsLabel')}>
        {[['ejercicio', 'practice.exercises'], ['dibujo', 'practice.drawing'], ['minijuego', 'practice.game'], ['laboratorio', 'practice.lab']].map(([mode, key]) => (
          <button key={mode} id={`practice-tab-${mode}`} type="button" role="tab" aria-controls="practice-panel" aria-selected={practiceMode === mode} tabIndex={practiceMode === mode ? 0 : -1} className={practiceMode === mode ? 'is-active' : ''} onKeyDown={handlePracticeTabKeyDown} onClick={() => setPracticeMode(mode)}>{t(key)}</button>
        ))}
      </div>
      <div id="practice-panel" role="tabpanel" aria-labelledby={`practice-tab-${practiceMode}`} tabIndex={0} className="legacy-practice-panel">
      {practiceMode === 'dibujo' ? <TrajectoryDrawingPractice /> : practiceMode === 'minijuego' ? <div className="pf-claro pf-hoja"><PredictLaunchGame /></div> : practiceMode === 'laboratorio' ? <div className="pf-claro pf-hoja"><ExplorationLab /></div> : <>
      <section className="topic-picker card" aria-label={t('practice.pickLabel')}>
        <div><span className="panel-eyebrow">{t('practice.topicEyebrow')}</span><h2>{t('practice.pickTitle')}</h2></div>
        <div className="scenario-options">{availableScenarios.map(scenario => <button key={scenario.id} type="button" className={'scenario-option' + (currentExercise?.scenario === scenario.id ? ' is-active' : '')} aria-pressed={currentExercise?.scenario === scenario.id} onClick={() => selectScenario(scenario.id)}><Icon name={scenario.icon} size={22} /><span><strong>{t(`scenario.${scenario.id}`)}</strong><small>{t(`scenario.${scenario.id}Lead`)}</small></span></button>)}</div>
      </section>
      {currentExercise && <div className="practice-workspace">
        <ExerciseCard
          exercise={currentExercise}
          onResult={learning.onExerciseResult}
          onAskHint={ask}
          onSimulationCheck={submission => setSimulationSubmission(previous => ({ ...submission, id: (previous?.id ?? 0) + 1 }))}
          onSimulationClear={() => setSimulationSubmission(null)}
          hintsUsed={learning.hintsUsed}
          onIncrementHint={learning.incrementHints}
        />
        <CanvasSimulator mission={mission} submission={simulationSubmission} />
      </div>}
      {recommendation && <div className="practice-recommendation" role="status"><div><strong>{t('reco.title')}</strong><p>{recommendation.reasonKey ? t(recommendation.reasonKey) : recommendation.reason}</p></div>{recommendation.exercise.id !== currentExercise?.id && <button className="btn btn-secondary" type="button" onClick={() => { learning.onSelectExercise(recommendation.exercise.id); setSimulationSubmission(null); }}>{t('reco.go')}</button>}</div>}
      <div className="mission-nav">
        <button type="button" className="btn btn-secondary" onClick={prev} disabled={index === 0}>{t('common.previous')}</button>
        <button type="button" className="btn btn-secondary" onClick={next}>{t('practice.nextExercise')}</button>
      </div>
      </>}
      </div>
    <div className="pf-tutor"><TutorCard tutor={tutor} /></div>
  </>;
}
