// El piloto, configurado en un solo lugar. Con `activo: false` las pantallas
// dejan de hablar de él. El repositorio es público: acá no van datos internos ni
// personales (escuelas, grupos, fechas ni contactos).
export const PILOT = Object.freeze({
  activo: true,
  actividades: 16, // actividades guiadas, una por semana
  enlaces: Object.freeze({ explicacion: '#/piloto', datos: '#/datos' }),
});
