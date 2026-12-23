// Lo que una pantalla recuerda mientras la app está abierta: respuestas a medio
// escribir, filtros, lo que el docente venía eligiendo. Al cambiar de persona se
// vacía todo: lo de una no le aparece a otra ni queda tras «Borrar esta prueba».
const memorias = [];

export function crearMemoria() {
  const memoria = new Map();
  memorias.push(memoria);
  return memoria;
}

export const olvidarTodo = () => memorias.forEach(memoria => memoria.clear());
