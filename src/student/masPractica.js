// Desde «Mi clase»: abrir Practicá con «Más práctica» ya desplegada (ahí están
// los ejercicios que manda el docente).
let pedida = false;

export const pedirMasPractica = () => { pedida = true; };

export function tomarMasPractica() {
  const valor = pedida;
  pedida = false;
  return valor;
}
