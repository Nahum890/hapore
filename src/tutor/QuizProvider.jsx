// Estado compartido por el chat del tutor y el repaso con tarjetas: la
// conversación sigue ahí al cambiar de pantalla. Se carga la primera vez que
// hace falta (ver App.jsx), así el inicio de la app queda liviano.
import { createContext, useContext, useMemo, useState } from 'react';
import { flashcards } from '../data/catalogs.js';
import { useQuiz } from '../hooks/useQuiz.js';
import { useApp } from '../ui/AppContext.jsx';

const QuizContext = createContext(null);

export function useQuizSession() {
  const session = useContext(QuizContext);
  if (!session) throw new Error('useQuizSession debe usarse dentro de QuizProvider');
  return session;
}

export default function QuizProvider({ children }) {
  const { classData, learning, go } = useApp();
  const [reviewMode, setReviewMode] = useState('tarjetas');
  // La clase del docente puede traer su propio mazo.
  const classCards = classData.pkg?.content?.cards;
  const quiz = useQuiz(classCards?.length ? classCards : flashcards, {
    onMoveToQuiz: () => { setReviewMode('cuestionario'); go('mochila', 'tarjetas'); },
    onQuizAnswer: learning.onQuizAnswer,
    classConfig: classData.config,
    includeTheory: !classData.pkg,
  });
  const value = useMemo(() => ({ quiz, reviewMode, setReviewMode }), [quiz, reviewMode]);
  return <QuizContext.Provider value={value}>{children}</QuizContext.Provider>;
}
