/**
 * Después de responder, deja a la vista el aviso y el botón que sigue. Sin esto,
 * en un celular chico quedan abajo y parece que el toque no hizo nada.
 */
export function acomodar(ref) {
  const quieto = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  requestAnimationFrame(() => ref.current?.scrollIntoView({ block: 'nearest', behavior: quieto ? 'auto' : 'smooth' }));
}
