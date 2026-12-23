/** Un número como se escribe acá, con coma decimal: 3.05 → «3,05». */
export const conComa = valor => String(valor ?? '').replace('.', ',');
