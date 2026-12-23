// Chat con el tutor. Es el mismo de siempre, movido desde App.jsx sin cambios:
// tocar su aspecto o su comportamiento necesita el acuerdo de todo el equipo
// (docs/ESTETICA_PYFIS_IA.txt, 0.1). La clase .pf-tutor conserva sus colores.
import { useEffect, useRef, useState } from 'react';
import '../components/ChatConversation.css';
import '../components/TutorModes.css';
import ChatWidget from '../components/ChatWidget.jsx';
import Icon from '../components/Icon.jsx';
import { MathText } from '../components/MathText.jsx';
import TutorWorkbench from '../components/TutorWorkbench.jsx';
import { tutorSourceKey } from '../ai/tutorSource.js';
import { useSpeechRecognition, useSpeechSynthesis } from '../hooks/useSpeech.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';
import { localizeError } from '../i18n/messages.js';
import { imageFileToDataUrl } from '../utils/imageData.js';
import { useQuizSession } from './QuizProvider.jsx';

export function SourceLabel({ entry }) {
  const { t } = useTranslation();
  const key = tutorSourceKey(entry);
  return key ? <small className="chat-message-source">{t(key)}</small> : null;
}

// Indicador "PyFis está respondiendo": es una burbuja más del flujo del chat
// (no se superpone a los mensajes) y el scroll automático la incluye.
export function TypingBubble() {
  const { t } = useTranslation();
  return <div className="chat-bubble chat-tutor-bubble chat-typing" role="status" aria-live="polite"><span>{t('tutor.typing')}</span><span className="chat-typing-dots" aria-hidden="true"><i /><i /><i /></span></div>;
}

function SpeakerButton({ text, id, speech }) {
  const { t } = useTranslation();
  if (!speech.supported || !text) return null;
  const speaking = speech.speakingId === id;
  return <button type="button" className={'chat-speak-button' + (speaking ? ' is-speaking' : '')} aria-label={t(speaking ? 'free.stopListen' : 'free.listen')} onClick={() => speech.speak(text, id)}>
    <Icon name="speaker" size={14} />
  </button>;
}

// Desplaza el chat al último mensaje cuando cambia su contenido.
export function useAutoScroll(deps) {
  const ref = useRef(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    requestAnimationFrame(() => node.scrollTo?.({ top: node.scrollHeight, behavior: 'smooth' }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}

function FreeChatView({ quiz }) {
  const { t, language } = useTranslation();
  const logRef = useAutoScroll([quiz.charlaLog.length, quiz.streamText, quiz.busy]);
  const galleryRef = useRef(null);
  const cameraRef = useRef(null);
  const composerRef = useRef(null);
  const [photoError, setPhotoError] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(() => window.matchMedia?.('(min-width: 1180px)')?.matches ?? false);
  const recognition = useSpeechRecognition();
  const speech = useSpeechSynthesis();
  const freeHistory = quiz.history
    .filter(session => session.tipo === 'chat-libre')
    .sort((a, b) => new Date(b.hora ?? b.fecha).getTime() - new Date(a.hora ?? a.fecha).getTime());
  // El Laboratorio PyFis ya no se abre solo por palabras sueltas: se abre
  // con los datos exactos de una herramienta del chat ("Abrir en el Laboratorio").
  const [labPreset, setLabPreset] = useState(null);
  const openLab = params => setLabPreset({ ...params, key: Date.now() });
  const insertPrompt = text => {
    quiz.setCharlaText(text);
    requestAnimationFrame(() => composerRef.current?.focus());
  };
  const startNewConversation = () => { quiz.newFreeConversation(); speech.stop(); };

  const pickPhoto = async event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setPhotoError(''); setPhotoBusy(true);
    try { quiz.setCharlaImage(await imageFileToDataUrl(file, { maxSize: 1400, maxChars: 850_000 })); }
    catch (failure) { setPhotoError(localizeError(language, failure.message)); }
    finally { setPhotoBusy(false); }
  };
  const toggleMic = () => {
    if (recognition.listening) { recognition.stop(); return; }
    recognition.start(text => quiz.setCharlaText(current => (current ? current + ' ' : '') + text));
  };
  // El límite diario es de la IA: lo que PyFis sabe por su cuenta se contesta siempre.
  const blocked = quiz.busy, sinFotos = blocked || photoBusy || quiz.charlaLeft <= 0;

  return <div className={`free-chat-shell${historyOpen ? ' has-history' : ''}`}>
    {historyOpen && <>
      <button type="button" className="free-chat-history-backdrop" aria-label={t('free.historyClose')} onClick={() => setHistoryOpen(false)} />
      <aside className="free-chat-history-panel" aria-label={t('free.historyOpen')}>
        <div className="free-chat-history-heading"><h2>{t('free.historyOpen')}</h2><button type="button" aria-label={t('free.historyClose')} onClick={() => setHistoryOpen(false)}>×</button></div>
        <button type="button" className="btn btn-primary free-chat-history-new" onClick={() => { startNewConversation(); setHistoryOpen(false); }} disabled={quiz.busy}>{t('free.new')}</button>
        {freeHistory.length ? <nav className="free-chat-history-list" aria-label={t('free.historyOpen')}>
          {freeHistory.map(session => <div key={session.id} className="free-chat-history-row">
            <button type="button" className={'free-chat-history-item' + (quiz.freeSessionId === session.id ? ' is-active' : '')} aria-current={quiz.freeSessionId === session.id ? 'page' : undefined} onClick={() => { quiz.openFreeConversation(session); speech.stop(); setHistoryOpen(false); }} disabled={quiz.busy}>
              <strong>{session.tema}</strong><small>{session.fecha} · {session.mensajes?.length ?? 0} {t('quiz.messages')}</small>
            </button>
            <button type="button" className="free-chat-history-delete" aria-label={t('free.deleteChat', { name: session.tema })} title={t('free.deleteChat', { name: session.tema })} disabled={quiz.busy}
              onClick={() => { if (window.confirm(t('free.deleteConfirm', { name: session.tema }))) { if (quiz.freeSessionId === session.id) speech.stop(); quiz.deleteFreeConversation(session.id); } }}>
              <span aria-hidden="true">🗑</span>
            </button>
          </div>)}
        </nav> : <p className="free-chat-history-empty">{t('free.historyEmpty')}</p>}
      </aside>
    </>}
    <section className="free-chat-panel" aria-label={t('free.title')}>
      <header className="free-chat-heading">
        <div className="free-chat-heading-main">
          <button type="button" className="btn btn-secondary free-chat-history-toggle" aria-expanded={historyOpen} onClick={() => setHistoryOpen(value => !value)}><span aria-hidden="true">☰</span>{t('free.historyOpen')}</button>
          <div><h2>{t('free.title')}</h2><p>{t('free.lead')}</p></div>
        </div>
        <div className="free-chat-heading-actions"><button type="button" className="btn btn-secondary chat-new-button" onClick={startNewConversation} disabled={quiz.busy}>{t('free.new')}</button></div>
      </header>
      <div className="chats-scroll free-chat-scroll" ref={logRef} aria-live="polite">
        {!quiz.charlaLog.length && !quiz.streamText && <div className="chat-bubble chat-tutor-bubble">{t('free.welcome')}</div>}
        {quiz.charlaLog.map((message, position) => <div key={message.id ?? 'free-' + position} className={'chat-bubble ' + (message.role === 'alumno' ? 'chat-alumno-bubble' : 'chat-tutor-bubble')}>
          {message.image && <img className="chat-attached-photo" src={message.image} alt={t('free.photoSent')} />}
          <MathText text={message.text} />
          {message.role !== 'alumno' && message.widget && <ChatWidget widget={message.widget} onOpenLab={openLab} onAsk={insertPrompt} />}
          {message.role !== 'alumno' && <div className="chat-bubble-actions">
            <SourceLabel entry={message} />
            <SpeakerButton text={message.text} id={'free-' + position} speech={speech} />
          </div>}
        </div>)}
        {quiz.busy && !quiz.streamText && <TypingBubble />}
        {quiz.streamText && <div className="chat-bubble chat-tutor-bubble chat-streaming" aria-live="off"><MathText text={quiz.streamText} /></div>}
        {!quiz.charlaLog.length && !quiz.busy && <div className="free-chat-suggestions" aria-label={t('chatw.suggestionsLabel')}>
          {['chatw.s1', 'chatw.s2', 'chatw.s3', 'chatw.s4', 'chatw.s5', 'chatw.s6'].map(key => <button key={key} type="button" className="free-chat-suggestion" onClick={() => insertPrompt(t(key))}>{t(key)}</button>)}
        </div>}
        <TutorWorkbench preset={labPreset} onInsertPrompt={insertPrompt} />
      </div>
      {quiz.charlaImage && <div className="chat-photo-preview"><img src={quiz.charlaImage} alt={t('free.photoReady')} /><button type="button" className="btn btn-text" onClick={() => quiz.setCharlaImage(null)}>{t('free.removePhoto')}</button></div>}
      {photoError && <p className="field-error" role="alert">{photoError}</p>}
      {recognition.error && <p className="field-error" role="alert">{t(recognition.error)}</p>}
      <form className="chats-input-area" onSubmit={event => { event.preventDefault(); quiz.askFreeQuestion(); }}>
        <input ref={galleryRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={pickPhoto} />
        <input ref={cameraRef} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" hidden onChange={pickPhoto} />
        <div className="chat-photo-actions">
          <button type="button" className="btn btn-secondary chat-photo-option" title={t('free.attach')} onClick={() => galleryRef.current?.click()} disabled={sinFotos}>
            <Icon name="image" size={18} />{t('free.attach')}
          </button>
          <button type="button" className="btn btn-secondary chat-photo-option" title={t('free.camera')} onClick={() => cameraRef.current?.click()} disabled={sinFotos}>
            <Icon name="camera" size={18} />{t('free.camera')}
          </button>
        </div>
        {recognition.supported && <button type="button" className={'btn btn-icon chat-mic-button' + (recognition.listening ? ' is-listening' : '')} title={t('free.voice')} aria-label={t(recognition.listening ? 'free.listening' : 'free.voice')} onClick={toggleMic} disabled={blocked}>
          <Icon name="mic" size={20} />
        </button>}
        <input ref={composerRef} className="quiz-input" type="text" inputMode="text" autoComplete="off" aria-label={t('free.inputLabel')} placeholder={t(recognition.listening ? 'free.listening' : 'free.placeholder')} value={quiz.charlaText} onChange={event => quiz.setCharlaText(event.target.value)} disabled={blocked} />
        <button type="submit" className="btn btn-primary" disabled={blocked || (!quiz.charlaText.trim() && !quiz.charlaImage)}>{quiz.busy ? t('tutor.typing') : t('common.send')}</button>
      </form>
      {recognition.supported && <p className="field-help chat-voice-note">{t('free.voiceNote')}</p>}
      {quiz.charlaLeft <= 0 && <p className="deck-selector-note">{t('free.limitNote')}</p>}
    </section>
  </div>;
}

export default function TutorChat() {
  const { t } = useTranslation();
  const { quiz } = useQuizSession();
  return <div className="pf-tutor"><section className="card chats-view tutor-chat-view" aria-label={t('free.title')}><FreeChatView quiz={quiz} /></section></div>;
}
