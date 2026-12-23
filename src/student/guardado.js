// Qué se puede decir sobre usar PyFis sin señal (lógica pura, sin inventar).
// datos: { nativa, error, registrado, activo, instalando, archivos }
export function estadoGuardado(datos = {}) {
  if (datos.nativa) return 'nativa';
  if (datos.error) return 'noSe';
  if (datos.activo && datos.archivos > 0) return 'guardada';
  return datos.registrado ? 'guardando' : 'todavia';
}
