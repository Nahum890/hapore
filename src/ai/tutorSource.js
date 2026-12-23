// Clave de traducción para la etiqueta "de dónde viene la respuesta" del
// tutor. Única fuente para el chat, el cuestionario y la tarjeta lateral.
const DEL_APARATO = {
  verified: 'tutor.src.motor', 'found-by-ai': 'tutor.src.encontrada',
  offline: 'tutor.src.offline', 'consent-required': 'tutor.src.noConsent', 'local-only': 'tutor.src.noConsent',
  'account-required': 'tutor.src.account', 'daily-limit': 'tutor.src.dailyLimit', 'rate-limited': 'tutor.src.rateLimit',
  timeout: 'tutor.src.timeout', unverified: 'tutor.src.unverified', 'online-fallback': 'tutor.src.fallback',
};
export function tutorSourceKey(entry = {}) {
  if (entry.sinSello) return null;
  if (entry.reason === 'read-by-ai') return 'tutor.src.leida';
  return entry.source === 'rules' ? DEL_APARATO[entry.reason] ?? 'tutor.src.local' : null;
}
