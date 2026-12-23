// Mensajes y grupo de la clase: ClassChat con lo que necesita para mostrar los
// ejercicios compartidos y las pistas del tutor.
import { useMemo } from 'react';
import ClassChat from '../components/ClassChat.jsx';
import TutorCard from '../components/TutorCard.jsx';
import { concepts as conceptsData, exercises as builtInExercises, localizeCatalogItem } from '../data/catalogs.js';
import { useTutor } from '../hooks/useTutor.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { useApp } from '../ui/AppContext.jsx';
import { getOwnCustomExercises } from '../utils/customExercises.js';

export default function ClassMessages() {
  const { language } = useTranslation();
  const { user, learning, classData } = useApp();
  const { tutor, ask } = useTutor();
  const exercises = useMemo(() => [...builtInExercises, ...getOwnCustomExercises()].map(item => localizeCatalogItem(item, language)), [language]);
  const concepts = useMemo(() => conceptsData.map(item => localizeCatalogItem(item, language)), [language]);
  return <>
    <ClassChat
      user={user}
      classPackage={classData.pkg}
      exercises={exercises}
      concepts={concepts}
      onExerciseResult={learning.onExerciseResult}
      onAskHint={ask}
      hintsUsed={learning.hintsUsed}
      onIncrementHint={learning.incrementHints}
    />
    <div className="pf-tutor"><TutorCard tutor={tutor} /></div>
  </>;
}
