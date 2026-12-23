// Con qué IA se leen las preguntas y las fotos. Primero NVIDIA y después Gemini,
// según qué claves tenga el servidor. Cada uno tiene su lista de modelos: si uno se
// retiró, está saturado o tarda, se prueba el que sigue.
//
// Nada de lo que devuelven llega a un estudiante: `tutorVerificado.js` lo usa para
// elegir una ficha revisada o para darle el problema al motor.

export const URL_NVIDIA = 'https://integrate.api.nvidia.com/v1/chat/completions';
const URL_GEMINI = 'https://generativelanguage.googleapis.com/v1beta/models/';

// Probados el 23/12/2026 con una clave gratuita: contestan en uno o dos segundos y
// aceptan fotos. El primero elige bien las fichas; el segundo solo es bueno para
// reescribir problemas y queda de repuesto. nemotron-3.5-lightning-30b es rápido pero
// elige fichas que no tienen que ver, y los demás del catálogo no llegaban a tiempo.
// Con NVIDIA_MODEL se puede poner otro (o varios, separados por coma) adelante.
export const MODELOS_NVIDIA = ['nvidia/nemotron-3.5-super-vl-120b-a12b', 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning'];
const LEE_FOTOS = /-vl-|-omni-|gemini/;
export const MODELOS_GEMINI = ['gemini-3.8-flash', 'gemini-flash-latest'];

const SEGUNDO = 1000, MINUTO = 60 * SEGUNDO, HORA = 60 * MINUTO;
// Cuánto se deja de insistir con un modelo después de cada error.
const DESCANSO = { 400: HORA, 401: 5 * MINUTO, 403: 5 * MINUTO, 404: 6 * HORA, 410: 24 * HORA, 422: HORA, 429: MINUTO };
const DESCANSO_POR_CAIDA = 20 * SEGUNDO;
// Cada tanto un pedido queda trabado y otro igual sale enseguida: pasado este
// tiempo se manda uno de repuesto y vale el primero que conteste.
const REPUESTO = 3.5 * SEGUNDO;

/** Una clave pegada con comillas, espacios o «Bearer» igual sirve; el texto de ejemplo del `.env.example`, no. */
export function limpiarClave(valor) {
  const clave = String(valor ?? '').trim().replace(/^["'`]+|["'`]+$/g, '').replace(/^Bearer\s+/i, '').trim();
  return /^(?:tu[_ -]|pega|aca|ac[aá]|x{3,}|\.{3}|<|clave)/i.test(clave) || /\s/.test(clave) || clave.length < 8 ? '' : clave;
}

const listaDeModelos = (elegidos, porDefecto) => [...new Set([...String(elegidos ?? '').split(',').map(x => x.trim()).filter(x => /^[\w./:-]{3,100}$/.test(x)), ...porDefecto])];

/* ---------- Nada personal sale del servidor ---------- */

const NOMBRE = '[A-ZÁÉÍÓÚÑ][\\wáéíóúñü]+(?:\\s+(?:de |del |la )?[A-ZÁÉÍÓÚÑ][\\wáéíóúñü]+){0,3}';
const PERSONALES = [
  [/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '[correo]'],
  [/\bhttps?:\/\/\S+|\bwww\.\S+/gi, '[enlace]'],
  [/(?<![\d,.])(?:\+?595[\s.-]?|0)9\d{2}[\s.-]?\d{3}[\s.-]?\d{3}(?!\d)/g, '[teléfono]'],
  [/\b(?:c\.? ?i\.?|c[ée]dula)(?:\s+(?:de identidad|es|n[°º]?\.?|nro\.?|n[uú]mero))*\s*:?\s*\d[\d.]{4,}\d/gi, '[documento]'],
  [/(?<![\w@.])@[a-z0-9._]{3,}/gi, '[usuario]'],
  [new RegExp(`\\b([Mm]e llamo|[Mm]i nombre es|[Cc]he r[ée]ra(?: ha[’']e)?|[Ss]oy|[Mm]i (?:profe|profesora?|compañer[oa]|amig[oa]|herman[oa]|mam[aá]|pap[aá]) (?:es |se llama )?)\\s*(${NOMBRE})`, 'g'), '$1 [nombre]'],
  [new RegExp(`\\b([Cc]olegio|[Ee]scuela|[Ll]iceo|[Ii]nstituto|[Bb]arrio|[Cc]alle|[Aa]venida|[Aa]vda\\.?)\\s+(?:N[°º]?\\s*\\d+\\s+)?${NOMBRE}`, 'g'), '$1 [lugar]'],
];
/** Saca correos, teléfonos, documentos, usuarios, nombres y lugares antes de mandar un texto a la IA. */
export const quitarDatosPersonales = texto => PERSONALES.reduce((t, [re, por]) => t.replace(re, por), String(texto ?? ''));

/* ---------- Qué contestó cada uno ---------- */

/** Texto limpio: sin el razonamiento interno del modelo y, si se cortó, hasta la última frase entera. */
function dejarTexto(bruto, cortada) {
  let texto = String(bruto ?? '').replace(/<think>[\s\S]*?<\/think>/gi, '');
  if (/<\/?think>/i.test(texto)) return '';
  texto = texto.replace(/\r\n?/g, '\n').trim();
  if (!cortada) return texto;
  const fin = Math.max(...['. ', '.\n', '! ', '? ', '?\n', '!\n'].map(x => texto.lastIndexOf(x)));
  return fin > 60 ? texto.slice(0, fin + 1).trim() : '';
}

const NVIDIA = {
  id: 'nvidia',
  pedido({ clave, modelo, sistema, texto, imagen, maximo }) {
    const contenido = imagen ? [{ type: 'text', text: texto }, { type: 'image_url', image_url: { url: `data:${imagen.mimeType};base64,${imagen.data}` } }] : texto;
    return {
      url: URL_NVIDIA, headers: { Authorization: `Bearer ${clave}`, Accept: 'application/json' },
      cuerpo: {
        model: modelo, messages: [{ role: 'system', content: sistema }, { role: 'user', content: contenido }],
        // Lee y elige, no crea: con temperatura 0, a la misma pregunta la misma lectura.
        temperature: 0, max_tokens: maximo, stream: false,
        // Sin «pensar en voz alta»: contesta más rápido y no se cuela el borrador.
        ...(/nemotron|qwen|glm/i.test(modelo) ? { chat_template_kwargs: { enable_thinking: false } } : {}),
      },
    };
  },
  leer(datos) {
    const eleccion = datos?.choices?.[0], contenido = eleccion?.message?.content;
    const bruto = Array.isArray(contenido) ? contenido.map(x => x?.text ?? '').join('') : contenido;
    return dejarTexto(bruto, eleccion?.finish_reason === 'length');
  },
};

const GEMINI = {
  id: 'gemini',
  pedido({ clave, modelo, sistema, texto, imagen, maximo, simple }) {
    const parts = [{ text: texto }];
    if (imagen) parts.unshift({ inlineData: { mimeType: imagen.mimeType, data: imagen.data } });
    return {
      url: `${URL_GEMINI}${encodeURIComponent(modelo)}:generateContent`, headers: { 'x-goog-api-key': clave },
      cuerpo: {
        systemInstruction: { parts: [{ text: sistema }] }, contents: [{ role: 'user', parts }],
        // Lo que el modelo «piensa» también cuenta como salida: por eso el margen.
        generationConfig: { maxOutputTokens: maximo + 3000, temperature: 0, ...(simple ? {} : { thinkingConfig: { thinkingLevel: 'low' } }) },
      },
    };
  },
  leer(datos) {
    const candidato = datos?.candidates?.[0];
    const bruto = candidato?.content?.parts?.filter(parte => !parte.thought).map(parte => parte.text).filter(Boolean).join('');
    return dejarTexto(bruto, candidato?.finishReason === 'MAX_TOKENS');
  },
};

export class ErrorIA extends Error {
  /** codigo: 'sin-clave' | 'clave-rechazada' | 'saturada' | 'tiempo' | 'caida' */
  constructor(codigo, intentos = []) { super(`IA: ${codigo}`); this.codigo = codigo; this.intentos = intentos; }
}

/** La promesa, o un corte cuando vence la señal (aunque `fetch` no la respete). */
function conLimite(promesa, signal) {
  return new Promise((listo, falla) => {
    const cortar = () => falla(Object.assign(new Error('Tiempo agotado'), { name: 'AbortError' }));
    if (signal.aborted) { cortar(); return; }
    signal.addEventListener('abort', cortar, { once: true });
    promesa.then(listo, falla).finally(() => signal.removeEventListener('abort', cortar));
  });
}

function conRepuesto(hacer, espera) {
  const primero = hacer();
  let segundo = null;
  return new Promise((listo, falla) => {
    const reloj = setTimeout(() => { segundo = hacer(); Promise.any([primero, segundo]).then(listo, error => falla(error.errors[0])); }, espera);
    primero.then(valor => { clearTimeout(reloj); listo(valor); }, error => { if (segundo) return; clearTimeout(reloj); falla(error); });
  });
}

/**
 * `crearIA({ nvidia: { clave, modelo }, gemini: { clave, modelo }, fetch })`
 * → `{ hay, escribir({ sistema, texto, imagen, maximo, signal, limiteMs }) }`.
 * `escribir` devuelve `{ texto, proveedor, modelo }` o tira un `ErrorIA`.
 */
export function crearIA({ nvidia = {}, gemini = {}, fetch: pedir = fetch, ahora = Date.now, repuestoMs = REPUESTO } = {}) {
  const claves = { nvidia: limpiarClave(nvidia.clave), gemini: limpiarClave(gemini.clave) };
  const candidatos = [
    ...(claves.nvidia ? listaDeModelos(nvidia.modelo, MODELOS_NVIDIA).map(modelo => ({ api: NVIDIA, modelo })) : []),
    ...(claves.gemini ? listaDeModelos(gemini.modelo, MODELOS_GEMINI).map(modelo => ({ api: GEMINI, modelo })) : []),
  ];
  const descansa = new Map(), sinRazonar = new Set();
  const idDe = c => `${c.api.id}:${c.modelo}`;
  const enDescanso = c => (descansa.get(idDe(c)) ?? 0) > ahora() || (descansa.get(c.api.id) ?? 0) > ahora();

  async function intentar(candidato, datos, signal) {
    const { api, modelo } = candidato, simple = sinRazonar.has(idDe(candidato));
    const { url, headers, cuerpo } = api.pedido({ ...datos, clave: claves[api.id], modelo, simple });
    const respuesta = await conLimite(Promise.resolve(pedir(url, { method: 'POST', signal, headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(cuerpo) })), signal);
    if (!respuesta.ok) {
      const espera = Number(respuesta.headers?.get?.('retry-after')) * SEGUNDO;
      respuesta.body?.cancel?.()?.catch?.(() => {});
      // Un Gemini que no conoce «thinkingLevel» contesta 400: se le pide sin eso.
      if (respuesta.status === 400 && api === GEMINI && !simple) { sinRazonar.add(idDe(candidato)); return intentar(candidato, datos, signal); }
      // Un 500 o un 503 suelen durar un instante: vale un segundo intento.
      if (respuesta.status >= 500 && !datos.otraVez) { await conLimite(new Promise(listo => { setTimeout(listo, 300); }), signal); return intentar(candidato, { ...datos, otraVez: true }, signal); }
      throw Object.assign(new Error(`HTTP ${respuesta.status}`), { estado: respuesta.status, espera: Number.isFinite(espera) && espera > 0 ? Math.min(espera, HORA) : 0 });
    }
    const texto = api.leer(await conLimite(respuesta.json(), signal));
    if (!texto) throw new Error('respuesta vacía');
    return texto;
  }

  return {
    hay: candidatos.length > 0,
    proveedores: [...new Set(candidatos.map(c => c.api.id))],
    candidatos: candidatos.map(idDe),
    async escribir({ sistema, texto, imagen = null, maximo = 700, signal, limiteMs = 9 * SEGUNDO }) {
      const sirven = candidatos.filter(c => !imagen || LEE_FOTOS.test(c.modelo));
      if (!sirven.length) throw new ErrorIA('sin-clave');
      const intentos = [];
      for (const candidato of sirven) {
        if (signal?.aborted) break;
        if (enDescanso(candidato)) continue;
        const listo = new AbortController(), corte = AbortSignal.any([AbortSignal.timeout(limiteMs), listo.signal, ...(signal ? [signal] : [])]);
        const hacer = () => intentar(candidato, { sistema, texto, imagen, maximo }, corte);
        try {
          return { texto: await (imagen ? hacer() : conRepuesto(hacer, repuestoMs)), proveedor: candidato.api.id, modelo: candidato.modelo };
        } catch (error) {
          const estado = error?.estado ?? (error?.name === 'AbortError' || error?.name === 'TimeoutError' ? 'tiempo' : 'caida');
          intentos.push({ modelo: idDe(candidato), estado });
          if (signal?.aborted) break;
          const rechazada = estado === 401 || estado === 403;
          descansa.set(rechazada ? candidato.api.id : idDe(candidato), ahora() + (error?.espera || DESCANSO[estado] || DESCANSO_POR_CAIDA));
        } finally {
          listo.abort(); // corta el pedido que perdió
        }
      }
      const estados = intentos.map(x => x.estado);
      if (signal?.aborted || estados.length && estados.every(x => x === 'tiempo')) throw new ErrorIA('tiempo', intentos);
      if (estados.length && estados.every(x => x === 401 || x === 403)) throw new ErrorIA('clave-rechazada', intentos);
      throw new ErrorIA(!estados.length || estados.includes(429) ? 'saturada' : 'caida', intentos);
    },
  };
}
