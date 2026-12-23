// Calculadora del motor: entiende fórmulas y cuentas escritas como en el
// cuaderno («v = v₀ + a · t», «√(2 · 9,8 · 10)», «½ · m · v²», «sen 30°»).
// La usan dos partes: el que resuelve (la fórmula que se muestra ES la que se
// calcula, no hay dos versiones) y el filtro que revisa lo que escribe la IA.
import { valorDeCifra } from './numeros.js';

const SUPER = { '⁻': '-', '⁺': '+', '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };
const FUNCIONES = {
  sen: 'sen', sin: 'sen', cos: 'cos', tan: 'tan', tg: 'tan',
  arcsen: 'asen', arcsin: 'asen', asen: 'asen', asin: 'asen', arccos: 'acos', acos: 'acos', arctan: 'atan', arctg: 'atan', atan: 'atan',
};

/** «v_{0}», «v₀», «v_0» → «v0»; «H_{máx}» → «Hmax». */
export const nombre = simbolo => String(simbolo)
  .replace(/_\{([^}]*)\}/g, '$1').replace(/_/g, '')
  .replace(/[₀-₉]/g, c => String(c.charCodeAt(0) - 0x2080)).replace(/ₓ/g, 'x').replace(/ᵧ/g, 'y')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s/g, '')
  .replace(/[µμ]/g, 'μ');

/** Deja la expresión lista para leerla de a un signo. */
function preparar(texto) {
  return String(texto ?? '')
    .replace(/_\{([^}]*)\}/g, '$1').replace(/_(?=[A-Za-z0-9])/g, '')
    .replace(/[₀-₉]/g, c => String(c.charCodeAt(0) - 0x2080)).replace(/ₓ/g, 'x').replace(/ᵧ/g, 'y')
    .replace(/[⁻⁺⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, tira => `^(${[...tira].map(c => SUPER[c]).join('')})`)
    .replace(/½/g, '(1/2)').replace(/¼/g, '(1/4)').replace(/¾/g, '(3/4)').replace(/⅓/g, '(1/3)')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[−–—]/g, '-').replace(/[·×∙⋅•✕]/g, '*').replace(/÷/g, '/')
    .replace(/[µμ]/g, 'μ').replace(/′|'/g, 'p').replace(/[º˚]/g, '°')
    .replace(/\braiz (?:cuadrada )?(?:de )?/gi, '√');
}

const CIFRA = /^(?:\d{1,3}(?:[.\u2009\u202f\u00a0 ]\d{3})+(?:,\d+)?(?!\d)|\d+(?:[.,]\d+)?)/;

/**
 * Convierte la expresión en un árbol. `simbolos`: nombres que valen como
 * variables («v0», «Ec», «g»…). Devuelve null si algo no se entiende.
 */
export function leerExpresion(texto, simbolos = []) {
  const s = preparar(texto);
  const conocidos = [...new Set(simbolos.map(nombre))].sort((a, b) => b.length - a.length);
  const signos = [];
  let i = 0;
  while (i < s.length) {
    const resto = s.slice(i);
    const c = s[i];
    if (/[\s\u2009\u202f\u00a0]/.test(c)) { i += 1; if (signos.length) signos.at(-1).espacio = true; continue; }
    const cifra = CIFRA.exec(resto);
    if (cifra) {
      const { valor } = valorDeCifra(cifra[0].replace(/[\u2009\u202f\u00a0]/g, ' '));
      if (!Number.isFinite(valor)) return null;
      const decimales = (cifra[0].match(/[.,](\d+)$/)?.[1] ?? '').length;
      signos.push({ tipo: 'num', valor, decimales: /^\d{1,3}(?:[.]\d{3})+$/.test(cifra[0]) ? 0 : decimales, texto: cifra[0] });
      i += cifra[0].length; continue;
    }
    if ('+-*/^()[]√°%'.includes(c)) { signos.push({ tipo: c === '[' ? '(' : c === ']' ? ')' : c }); i += 1; continue; }
    if (c === 'π') { signos.push({ tipo: 'num', valor: Math.PI, exacto: true, texto: 'π' }); i += 1; continue; }
    const palabra = /^[A-Za-zΑ-Ωα-ωΔμ][A-Za-zΑ-Ωα-ωΔμ0-9]*/.exec(resto)?.[0];
    if (!palabra) return null;
    const funcion = Object.keys(FUNCIONES).sort((a, b) => b.length - a.length).find(f => palabra.toLowerCase().startsWith(f));
    const variable = conocidos.find(v => palabra.startsWith(v));
    if (funcion && !(variable && variable.length >= funcion.length)) { signos.push({ tipo: 'fun', valor: FUNCIONES[funcion] }); i += funcion.length; continue; }
    if (palabra === 'x' && !conocidos.includes('x')) { signos.push({ tipo: '*' }); i += 1; continue; } // «5 x 3»
    if (/^pi$/i.test(palabra)) { signos.push({ tipo: 'num', valor: Math.PI, exacto: true, texto: 'π' }); i += 2; continue; }
    if (!variable) return null;
    signos.push({ tipo: 'var', valor: variable }); i += variable.length;
  }
  let p = 0;
  const mira = () => signos[p]?.tipo;
  const empieza = tipo => ['num', 'var', 'fun', '(', '√'].includes(tipo);
  const suma = () => {
    let izq = producto();
    while (izq && (mira() === '+' || mira() === '-')) {
      const op = signos[p++].tipo; const der = producto();
      if (!der) return null;
      izq = { op, a: izq, b: der };
    }
    return izq;
  };
  const producto = () => {
    let izq = unario();
    while (izq) {
      if (mira() === '*' || mira() === '/') {
        const op = signos[p++].tipo; const der = unario();
        if (!der) return null;
        izq = { op, a: izq, b: der };
      } else if (empieza(mira())) {
        // Dos números seguidos sin signo en el medio no son una cuenta.
        if (mira() === 'num' && signos[p - 1]?.tipo === 'num' && signos[p].texto !== 'π') return null;
        const der = potencia();
        if (!der) return null;
        izq = { op: '*', a: izq, b: der };
      } else break;
    }
    return izq;
  };
  const unario = () => {
    if (mira() === '-') { p += 1; const a = unario(); return a && { op: 'neg', a }; }
    if (mira() === '+') { p += 1; return unario(); }
    return potencia();
  };
  const potencia = () => {
    let base = primario();
    while (base && (mira() === '^' || mira() === '°' || mira() === '%')) {
      const t = signos[p++].tipo;
      if (t === '°') continue; // las funciones ya trabajan en grados
      if (t === '%') { base = { op: '/', a: base, b: { num: 100, exacto: true } }; continue; }
      const exp = mira() === '-' ? unario() : primario();
      if (!exp) return null;
      base = { op: '^', a: base, b: exp };
    }
    return base;
  };
  // Lo que abarca «sen 2θ» o «√2gh» escrito sin paréntesis: lo pegado al signo.
  const pegado = () => {
    let a = potencia();
    while (a && empieza(mira()) && mira() !== 'fun' && !signos[p - 1]?.espacio) { const b = potencia(); if (!b) return null; a = { op: '*', a, b }; }
    return a;
  };
  const primario = () => {
    const t = signos[p];
    if (!t) return null;
    if (t.tipo === 'num') { p += 1; return { num: t.valor, decimales: t.decimales ?? 0, exacto: t.exacto ?? false, texto: t.texto }; }
    if (t.tipo === 'var') { p += 1; return { variable: t.valor }; }
    if (t.tipo === '(') { p += 1; const a = suma(); if (!a || mira() !== ')') return null; p += 1; return a; }
    if (t.tipo === '√') { p += 1; const a = mira() === '(' ? primario() : pegado(); return a && { op: 'raiz', a }; }
    if (t.tipo === 'fun') {
      p += 1;
      let exponente = null;
      if (mira() === '^') { p += 1; exponente = primario(); if (!exponente) return null; }
      const a = mira() === '(' ? primario() : mira() === '-' ? unario() : pegado();
      if (!a) return null;
      const f = { op: t.valor, a };
      return exponente ? { op: '^', a: f, b: exponente } : f;
    }
    return null;
  };
  const arbol = suma();
  return arbol && p === signos.length ? arbol : null;
}

const RAD = Math.PI / 180;
/** Valor del árbol. `valores`: { v0: 20 … }. NaN si falta algo o no existe. */
export function valorDe(nodo, valores = {}, corrido = null) {
  if (!nodo) return NaN;
  if (nodo.num !== undefined) return nodo === corrido?.nodo ? nodo.num + corrido.delta : nodo.num;
  if (nodo.variable) return Number.isFinite(valores[nodo.variable]) ? valores[nodo.variable] : NaN;
  const a = valorDe(nodo.a, valores, corrido);
  switch (nodo.op) {
    case 'neg': return -a;
    case 'raiz': return a < 0 && a > -1e-9 ? 0 : Math.sqrt(a);
    // `$trig`: valores que dio el enunciado («sen 37° = 0,6»).
    case 'sen': return valores.$trig?.[`sen${a}`] ?? Math.sin(a * RAD);
    case 'cos': return valores.$trig?.[`cos${a}`] ?? Math.cos(a * RAD);
    case 'tan': return valores.$trig?.[`tan${a}`] ?? Math.tan(a * RAD);
    case 'asen': return Math.asin(a) / RAD;
    case 'acos': return Math.acos(a) / RAD;
    case 'atan': return Math.atan(a) / RAD;
    default: break;
  }
  const b = valorDe(nodo.b, valores, corrido);
  switch (nodo.op) {
    case '+': return a + b;
    case '-': return a - b;
    case '*': return a * b;
    case '/': return b === 0 ? NaN : a / b;
    case '^': return a ** b;
    default: return NaN;
  }
}

export const evaluar = (texto, valores = {}) => valorDe(leerExpresion(texto, Object.keys(valores)), Object.fromEntries(Object.entries(valores).map(([k, v]) => [nombre(k), v])));

/** Números y variables que aparecen en el árbol. */
export function hojas(nodo, lista = []) {
  if (!nodo) return lista;
  if (nodo.num !== undefined || nodo.variable) lista.push(nodo);
  else { hojas(nodo.a, lista); hojas(nodo.b, lista); }
  return lista;
}

// Decimales que son exactos aunque se escriban cortos.
const EXACTOS = new Set([9.8, 9.81, 3.6, 0.5, 0.25, 0.75, 1.5, 1.8, 2.5, 1.62, 3.71, 3.14, 3.1416, 3.7, 24.79, 8.87]);

/**
 * Cuánto puede moverse el resultado porque los números de la cuenta ya venían
 * redondeados («17,32 · 2,04»). Con enteros o datos exactos es cero: ahí la
 * cuenta tiene que dar justo.
 */
export function margen(nodo, valores = {}, exactos = null) {
  const base = valorDe(nodo, valores);
  let total = 0;
  for (const hoja of hojas(nodo)) {
    if (hoja.num === undefined || hoja.exacto || !hoja.decimales || EXACTOS.has(hoja.num) || exactos?.some(v => Math.abs(v - hoja.num) < 1e-9)) continue;
    const delta = 0.5 * 10 ** -hoja.decimales;
    const arriba = Math.abs(valorDe(nodo, valores, { nodo: hoja, delta }) - base);
    const abajo = Math.abs(valorDe(nodo, valores, { nodo: hoja, delta: -delta }) - base);
    total += Math.max(Number.isFinite(arriba) ? arriba : 0, Number.isFinite(abajo) ? abajo : 0);
  }
  return total;
}
