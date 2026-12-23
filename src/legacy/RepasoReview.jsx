// Repaso con tarjetas, teoría y cuestionario conversado (movido desde App.jsx).
import '../components/ChatConversation.css';
import '../components/TutorModes.css';
import Flashcard from '../components/Flashcard.jsx';
import { MathText } from '../components/MathText.jsx';
import TheorySection from '../components/TheorySection.jsx';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { SourceLabel, TypingBubble, useAutoScroll } from '../tutor/TutorChat.jsx';
import { useQuizSession } from '../tutor/QuizProvider.jsx';
import { useApp } from '../ui/AppContext.jsx';

function QuizSelector({ quiz, onReviewStart }) {
  const { t } = useTranslation();
  // Nunca queda vacío: sin tarjetas, estado vacío explicado; con pocas
  // (menos del mínimo de 5), un único botón con todas las disponibles.
  if (quiz.maxAvailable <= 0) {
    return <section className="card deck-empty" role="status">
      <h2>{t('repaso.emptyTitle')}</h2>
      <p className="deck-selector-note">{t('repaso.emptyText')}</p>
    </section>;
  }
  const options = [...new Set([5, 10, 20, quiz.maxAvailable])].filter(count => count <= quiz.maxAvailable).sort((a, b) => a - b);
  const label = count => (count === quiz.maxAvailable ? t('repaso.optFull') : count === 5 ? t('repaso.optQuick') : count === 10 ? t('repaso.optNormal') : t('repaso.optMore'));
  return (
    <section className="card" aria-label={t('repaso.chooseTitle')}>
      <h2>{t('repaso.chooseTitle')}</h2>
      <p className="deck-selector-note">{t('repaso.chooseText', { n: quiz.repasoAvailable })}</p>
      <div className="deck-options">
        {options.map((count) => (
          <button key={count} type="button" className="btn btn-secondary" onClick={() => { quiz.chooseQuantity(count); onReviewStart?.(); }}>
            <strong>{count}</strong><span>{label(count)}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

// El mazo de repaso puede no estar en su fase de tarjetas (el cuestionario
// ya empezó o terminó). Antes la sección quedaba en blanco en ese caso.
function RepasoPhaseNotice({ quiz, onContinue }) {
  const { t } = useTranslation();
  const inQuiz = quiz.step === 'quiz';
  return <section className="card deck-empty" role="status">
    <h2>{t(inQuiz ? 'repaso.inQuizTitle' : 'repaso.doneTitle')}</h2>
    <p className="deck-selector-note">{t(inQuiz ? 'repaso.inQuizText' : 'repaso.doneText')}</p>
    <div className="quiz-actions">
      {inQuiz && <button type="button" className="btn btn-primary" onClick={onContinue}>{t('repaso.continueQuiz')}</button>}
      <button type="button" className={inQuiz ? 'btn btn-secondary' : 'btn btn-primary'} onClick={quiz.restart}>{t('repaso.newReview')}</button>
    </div>
  </section>;
}

function RepasoView({ quiz, onCardConsolidated }) {
  const { t } = useTranslation();
  const card = quiz.currentCard;
  return (
    <section className="deck-view" aria-label={t('repaso.cards')}>
      <p className="deck-counter">{t('repaso.cardsLeft', { left: quiz.deck.length, total: quiz.quantity })}</p>
      {card && (
        <Flashcard
          key={card.id}
          flashcard={{ id: card.id, topic: card.tema, frente_es: card.frente, dorso_concepto: card.dorso, formula: card.formula }}
          consolidated={quiz.consolidatedIds.has(card.id)}
          onConsolidate={onCardConsolidated}
          onReviewLater={quiz.reviewLaterCard}
        />
      )}
      {quiz.seenAll ? (
        <button type="button" className="btn btn-primary" onClick={quiz.skipToQuiz}>{t('repaso.startQuiz')}</button>
      ) : (
        <p className="deck-selector-note" role="status">{t('repaso.vistas', { seen: quiz.seenIds.size, total: quiz.quantity })}</p>
      )}
    </section>
  );
}

// Cierre del cuestionario: resumen + opciones claras, en vez de repetir la
// última pregunta o quedar en un estado ambiguo.
function QuizEnd({ quiz, onNavigate }) {
  const { t } = useTranslation();
  const mistakes = quiz.mistakeCount;
  return <div className="quiz-end" role="status">
    <h3>{t('quiz.endTitle')}</h3>
    <p>{t('quiz.endScore', { c: quiz.score, t: quiz.questions.length })} {t('quiz.endAsk')}</p>
    <div className="quiz-end-actions">
      <button type="button" className="btn btn-primary" onClick={quiz.practiceAgain}>{t('quiz.again')}</button>
      {mistakes > 0 && <button type="button" className="btn btn-secondary" onClick={quiz.retryMistakes}>{t('quiz.retryMistakes', { n: mistakes })}</button>}
      <button type="button" className="btn btn-secondary" onClick={() => onNavigate('simulador')}>{t('quiz.changeTopic')}</button>
      <button type="button" className="btn btn-secondary" onClick={() => onNavigate('chats')}>{t('quiz.freeChat')}</button>
      <button type="button" className="btn btn-text" onClick={() => onNavigate('inicio')}>{t('quiz.menu')}</button>
    </div>
  </div>;
}

function QuizView({ quiz, onNavigate, onCardConsolidated, onReviewStart }) {
  const { t } = useTranslation();
  const logRef = useAutoScroll([quiz.chat.length, quiz.answered, quiz.busy, quiz.streamText, quiz.step]);

  if (quiz.step === 'cantidad') return <section className="repaso-quiz-setup" aria-label={t('quiz.title')}>
    <p className="deck-selector-note">{t('quiz.chooseText')}</p>
    <QuizSelector quiz={quiz} onReviewStart={onReviewStart} />
  </section>;

  if (quiz.step === 'repaso') return <section className="repaso-quiz-prep" aria-label={t('quiz.reviewTitle')}>
    <div className="quiz-head"><div><h2>{t('quiz.reviewTitle')}</h2><p>{t('quiz.reviewText')}</p></div></div>
    <RepasoView quiz={quiz} onCardConsolidated={onCardConsolidated} />
  </section>;

  const finished = quiz.step === 'charla' || quiz.step === 'fin';
  const quizHistory = quiz.history.filter(session => session.tipo !== 'chat-libre');
  const lastQuestion = quiz.questionIndex + 1 >= quiz.questions.length;
  // La pregunta actual se muestra solo mientras no fue respondida: una vez
  // respondida ya queda en el historial del chat (antes aparecía dos veces).
  const showCurrent = quiz.step === 'quiz' && quiz.currentQuestion && !quiz.answered;

  return (
    <section className="quiz-session-view" aria-label={t('quiz.title')}>
      <div className="quiz-head">
        <h2>{t('quiz.title')}</h2>
        {quiz.step === 'quiz' && <>
          <span className="chip">{t('quiz.progress', { n: quiz.questionIndex + 1, total: quiz.questions.length })}</span>
          <span className="chip chip-consolidated">{t('quiz.score', { n: quiz.score })}</span>
        </>}
      </div>

      <div className="chats-scroll" ref={logRef}>
        {quiz.chat.map((entry, position) =>
          entry.closing ? (
            <div key={`closing-${position}`} className="chat-bubble chat-tutor-bubble" role="status">{quiz.closingText(entry)}</div>
          ) : (
            <div key={`quiz-${position}`} className="chat-entry">
              <div className="chat-bubble chat-tutor-bubble"><MathText text={entry.statement} /></div>
              <div className="chat-bubble chat-alumno-bubble">{t('quiz.you', { text: entry.answerKey ? t(entry.answerKey) + (entry.justification ? ` — ${entry.justification}` : '') : entry.studentText })}</div>
              <div className={`chat-bubble ${entry.tutor?.correct ? 'chat-correct' : entry.tutor?.partial ? 'chat-partial' : 'chat-incorrect'}`} role="status">
                <MathText text={entry.tutor?.message} />
                <SourceLabel entry={entry.tutor} />
              </div>
            </div>
          ),
        )}
        {showCurrent && (
          <div className="chat-entry">
            <div className="chat-bubble chat-tutor-bubble">
              <MathText text={quiz.currentQuestion.tipo === 'vf' ? quiz.currentQuestion.enunciado : quiz.currentQuestion.pregunta} />
              {quiz.currentQuestion.tipo === 'vf' && <span className="chip">{t('quiz.vf')}</span>}
            </div>
          </div>
        )}
        {quiz.busy && !quiz.streamText && <TypingBubble />}
        {quiz.streamText && <div className="chat-bubble chat-tutor-bubble chat-streaming" aria-live="off"><MathText text={quiz.streamText} /></div>}
      </div>

      {quiz.step === 'quiz' && quiz.currentQuestion && (
        <div className="chats-input-area">
          {quiz.answered ? (
            <button type="button" className="btn btn-primary quiz-send" onClick={quiz.nextQuestion} disabled={quiz.busy}>
              {t(lastQuestion ? 'quiz.finish' : 'quiz.next')}
            </button>
          ) : quiz.currentQuestion.tipo === 'vf' ? (
            <>
              <div className="quiz-actions">
                <button type="button" className="btn btn-primary" onClick={quiz.markTrue} disabled={quiz.busy}>{t('common.true')}</button>
                <button type="button" className="btn btn-secondary" onClick={quiz.markFalse} disabled={quiz.busy}>{t('common.false')}</button>
              </div>
              {quiz.awaitingJustification && (
                <div className="quiz-justification">
                  <p className="quiz-justification-label">{t('quiz.justifyLabel')}</p>
                  <textarea className="quiz-input" rows={2} placeholder={t('quiz.justifyPlaceholder')} value={quiz.justificationText} onChange={(event) => quiz.setJustificationText(event.target.value)} disabled={quiz.busy} />
                  <div className="quiz-actions">
                    <button type="button" className="btn btn-primary" onClick={quiz.sendJustification} disabled={quiz.busy || !quiz.justificationText.trim()}>{t('common.send')}</button>
                    <button type="button" className="btn btn-secondary" onClick={quiz.cancelJustification} disabled={quiz.busy}>{t('common.cancel')}</button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <form className="quiz-justification" onSubmit={(event) => { event.preventDefault(); quiz.answerOpen(quiz.justificationText.trim()); }}>
              <input className="quiz-input" type="text" inputMode="text" autoComplete="off" placeholder={t('quiz.answerPlaceholder')} value={quiz.justificationText} onChange={(event) => quiz.setJustificationText(event.target.value)} disabled={quiz.busy} />
              <button type="submit" className="btn btn-primary" disabled={quiz.busy || !quiz.justificationText.trim()}>{t('common.send')}</button>
            </form>
          )}
        </div>
      )}

      {finished && <QuizEnd quiz={quiz} onNavigate={onNavigate} />}

      {quizHistory.length > 0 && (
        <details className="chat-history">
          <summary>{t('quiz.history', { n: quizHistory.length })}</summary>
          <ul className="chat-history-list">
            {[...quizHistory].reverse().map((session) => (
              <li key={session.id} className="chat-history-item">
                <strong>{session.fecha}</strong> · {session.tema} · {session.mensajes?.length ?? 0} {t('quiz.messages')}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

// Elegir y repasar tarjetas todavía no es una charla con el tutor.
const ANTES_DEL_CHAT = new Set(['cantidad', 'repaso']);

export default function RepasoReview() {
  const { t } = useTranslation();
  const { go, learning } = useApp();
  const { quiz, reviewMode, setReviewMode } = useQuizSession();
  const consolidate = flashcardId => { learning.onFlashcardConsolidated(flashcardId); quiz.consolidateCard(flashcardId); };
  const navigate = id => go(...({ simulador: ['camino'], chats: ['ayuda'], inicio: ['mochila'] }[id] ?? ['mochila']));
  return <>
    <div className="tutor-mode-tabs review-mode-tabs" role="tablist" aria-label={t('repaso.tabsLabel')}>
      {[['tarjetas', 'repaso.cards'], ['teoria', 'repaso.theory'], ['cuestionario', 'repaso.quiz']].map(([mode, key]) =>
        <button key={mode} type="button" role="tab" aria-selected={reviewMode === mode} className={reviewMode === mode ? 'is-active' : ''} onClick={() => setReviewMode(mode)}>{t(key)}</button>)}
    </div>
    {reviewMode === 'teoria' ? <TheorySection />
      : reviewMode === 'cuestionario' ? <div className={ANTES_DEL_CHAT.has(quiz.step) ? undefined : 'pf-tutor'}><QuizView quiz={quiz} onNavigate={navigate} onCardConsolidated={consolidate} onReviewStart={() => setReviewMode('tarjetas')} /></div>
        : quiz.step === 'cantidad' ? <QuizSelector quiz={quiz} />
          : quiz.step === 'repaso' ? <RepasoView quiz={quiz} onCardConsolidated={consolidate} />
            : <RepasoPhaseNotice quiz={quiz} onContinue={() => setReviewMode('cuestionario')} />}
  </>;
}
