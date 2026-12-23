// Piezas que usan el chat del tutor y el repaso con tarjetas. Van aparte para que
// las tarjetas no bajen el chat entero con su motor.
import { useEffect, useRef } from 'react';
import { tutorSourceKey } from '../ai/tutorSource.js';
import { useTranslation } from '../i18n/LanguageProvider.jsx';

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
