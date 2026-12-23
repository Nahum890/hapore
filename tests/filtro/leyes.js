// Leyes de Física que conoce el filtro. Sirven para dos cosas: comprobar que
// una fórmula escrita con letras es cierta («v = d · t» no lo es) y saber si un
// número puede salir de los datos («98 N» sale de 10 kg y g).
import { leerExpresion, valorDe } from '../../src/ai/motor/cuentas.js';

// Cada letra es una clase de magnitud: L longitud, V velocidad, A aceleración,
// T tiempo, M masa, F fuerza, E energía, P potencia, Q presión, S área, U
// volumen, D densidad, H frecuencia, W velocidad angular, G ángulo, X número
// sin unidad, K constante, B momento, O resistencia, I corriente, Y voltaje,
// J temperatura, Z calor específico, C carga, R cantidad de movimiento.
// «V», «V2» y «V3» son tres velocidades distintas. Entre corchetes, los únicos
// símbolos que pueden ocupar esa longitud: «v² / g» es un alcance, no una altura
// («|g»: solo con la gravedad, porque «a = v² / d» no es cierto).
const LEYES = `
V=L/T; L=V*T+A*T^2/2; L=V*T-A*T^2/2; L=A*T^2/2; L=L2+V*T; L=L2-V*T; L=L2+V*T+A*T^2/2; L=L2+V*T-A*T^2/2; L=L2-A*T^2/2; L=L2-L3; L=L2+L3; V=V2+A*T; V=V2-A*T; V=A*T; A=(V-V2)/T; A=V/T;
V=√(V2^2+2*A*L); V=√(V2^2-2*A*L); V=√(2*A*L); V=√(V2^2+2*A*(L-L2)); L=L2+V^2/(2*A); L=(V+V2)*T/2; L=(V+V2)/2*T; V=(V2+V3)/2; T=2*V/A; T=T2+T3; T=2*T2; T=2*L/(V+V2);
L=V^2*sen(2*G)/A; L=(V*sen(G))^2/(2*A); T=2*V*sen(G)/A; T=V*sen(G)/A; V=V2*cos(G); V=V2*sen(G); V=√(V2^2+V3^2); G=atan(V/V2); V=V2+V3; V=V2-V3; [R x d Rmax xmax D|g]L=V^2/A; L=V*cos(G)*T; L=V*sen(G)*T-A*T^2/2; L=L2+V*sen(G)*T-A*T^2/2;
L=L2*tan(G)-A*L2^2/(2*V^2*cos(G)^2); V=V2*sen(G)-A*T; L=V*√(2*L2/A); L=2*V*V2/A;
V=2*π*L/T; V=2*π*L*H; V=W*L; W=2*π/T; W=2*π*H; H=1/T; [r R]A=V^2/L; A=W^2*L; [r R]F=M*V^2/L; F=M*W^2*L; A=4*π^2*L/T^2; H=X/T; T=T2/X; W=G/T; [r R]V=√(A*L); [r R]V=√(X*A*L); [r R]V=√(A*L*tan(G)); A=V*W; [r R]F=M*A-M*V^2/L; [r R]F=M*A+M*V^2/L; [r R]F=M*V^2/L-M*A; L=2*π*L2; L=2*L2;
F=M*A; F=F2+M*A; F=F2-M*A; F=X*F2; F=X*M*A; F=M*A*cos(G); F=M*A*sen(G); F=X*M*A*cos(G); A=A2*sen(G); A=A2*(sen(G)-X*cos(G)); F=M*A*L/L2; A=X*A2; A=(M-M2)*A2/(M+M2); F=2*M*M2*A/(M+M2); F=M*(A+A2); F=M*(A-A2); F=(M+M2)*A; F=F2*cos(G); F=F2*sen(G); X=tan(G); F=F2+F3; F=F2-F3; F=F2; A=A2; V=V2; T=T2; L=L2; A=(F-F2)/M; A=(F-F2)/(M+M2); A=F/(M+M2); A=M2*A2/(M+M2); F=M*M2*A/(M+M2); F=√(F2^2+F3^2); M=M2+M3; G=atan(F/F2); F=M*√(A^2+A2^2); A=(F-X*M*A2)/M; A=A2*(M-X*M2)/(M+M2);
B=F*L; B=F*L*sen(G); B=B2; B=B2+B3; B=B2-B3; F=F2*L2/L; L=F*L2/(F+F2); L=F*L2/(F-F2); F=F2*L/(L2-L); M=M2*L2/L; B=M*A*L; X=L/L2; X=F/F2;
E=F*L; E=F*L*cos(G); E=M*A*L; E=X*M*A*L; E=M*V^2/2; E=E2+E3; E=E2-E3; E=E2; E=M*V^2/2-M*V2^2/2; E=M*V^2/2+M*A*L; E=M*(V^2-V2^2)/2; F=M*V^2/(2*L); E=K*L^2/2; E=B*G; V=√(2*E/M); V=√(2*A*L*M/M); L=V^2/(2*X*A); V=√(2*X*A*L); V=√(V2^2+2*A*(L2-L)); V=L*√(K/M); E=(F-F2)*L; V=√(V2^2-2*X*A*L);
P=E/T; P=F*V; P=M*A*L/T; P=M*A*V; P=F*L/T; X=P/P2; X=E/E2; P=X*P2; E=X*E2; P=B*W; P=M*V^2/(2*T); P=E/T*X; P=P2/X;
Q=F/S; Q=D*A*L; Q=Q2+D*A*L; Q=Q2; Q=Q2+Q3; Q=Q2-Q3; F=F2*S/S2; F=F2*L^2/L2^2; F=D*A*U; D=M/U; S=π*L^2; S=π*L^2/4; U=S*L; S=L*L2; S=L^2; U=L*L2*L3; L=S2*L2/S; Q=M*A/S; V=V2*S2/S; U=U2; Q=Q2*U2/U; U=U2*J/J2; Q=Q2*J/J2; M=D*S*L; F=(D-D2)*A*U; F=F2*(L/L2)^2; F=D*A*L*S;
F=K*L; T=2*π*√(M/K); T=2*π*√(L/A); F=K*M*M2/L^2; A=K*M/L^2; F=K*C*C2/L^2; Y=I*O; P=Y*I; P=I^2*O; P=Y^2/O; I=C/T; O=O2+O3; E=P*T; E=M*Z*J; E=M*Z*(J-J2); J=J2-J3; J=J2+J3; R=M*V; R=F*T; R=M*V-M*V2; R=R2; V=L*H; X=V/V2; E=K*M*M2/L; F=C*Y; F=C*V*Y;
A=V^2/(2*L); A=2*L/T^2; T=√(2*L/A); T=V/A; X=A/A2; F=M*V/T; F=M*(V-V2)/T; V=M*V2/M2; V=(M*V2+M2*V3)/(M+M2)`;

const VARIABLES = /[A-Z]\d?/g;
export const leyes = LEYES.replace(/\n/g, ' ').split(';').map(x => x.trim()).filter(Boolean).map(linea => {
  const m = /^(?:\[([^\]]*)\])?\s*([A-Z]\d?)=(.*)$/.exec(linea);
  const todas = [...new Set(`${m[2]} ${m[3].replace(/sen|cos|tan|atan/g, ' ')}`.match(VARIABLES))];
  return { texto: `${m[2]} = ${m[3]}`, dep: m[2], todas, solo: m[1] ? new Set(m[1].split('|')[0].split(' ')) : null, conG: /\|g$/.test(m[1] ?? ''), arbol: leerExpresion(m[3], todas) };
});
if (leyes.some(l => !l.arbol)) throw new Error(`Ley mal escrita: ${leyes.find(l => !l.arbol).texto}`);

/** Qué puede significar cada símbolo escolar. */
const TIPOS = {
  d: 'LD', x: 'L', h: 'L', H: 'L', y: 'L', s: 'L', e: 'L', r: 'L', R: 'LFO', L: 'L', l: 'L', b: 'L', D: 'LD', λ: 'L', Δx: 'L', Δd: 'L', Δh: 'L', Δy: 'L', Δs: 'L',
  v: 'V', V: 'VUY', u: 'V', c: 'VZ', Δv: 'V', ΔV: 'VU', a: 'A', g: 'A', A: 'S', S: 'S', t: 'T', T: 'TFJ', Δt: 'T', m: 'M', M: 'MB', F: 'F', N: 'FX', P: 'PFQ', W: 'EF', E: 'EF', Ec: 'E', Ep: 'E', Em: 'E', Ee: 'E', Et: 'E', Ek: 'E', ΔE: 'E', ΔEc: 'E', ΔEp: 'E', U: 'E', K: 'EK', k: 'K',
  G: 'K', Fr: 'F', fr: 'F', Fc: 'F', Fn: 'F', Fg: 'F', Fe: 'F', FN: 'F', FR: 'F', f: 'HF', p: 'QR', Δp: 'QR', ΔP: 'Q', ρ: 'D', δ: 'D', ω: 'W', w: 'WE', θ: 'G', α: 'G', φ: 'G', β: 'G', μ: 'X', η: 'X', n: 'XH', I: 'IR', i: 'I', q: 'C', Q: 'EC', τ: 'BE', ΔT: 'JT', J: 'R', Pot: 'P', Mt: 'B', Mo: 'B',
};
const COLA = /^(?:\d|[xyzfioABCabcegnrtsmphTRNMLW]|\d[xyfi]|max|min|net[ao]?|roz|tot(?:al)?|med(?:ia)?|inicial|final|sub(?:ida)?|baj(?:ada)?|vuelo|res|cm|ap|util|alcance|caida|frenado|llegada|centripeta|cinetica|potencial|mecanica|luna|tierra|marte)$/;
/** Clases posibles de un símbolo («v0» → «V», «Fneta» → «F») o null. */
export function tiposDe(simbolo) {
  if (Object.hasOwn(TIPOS, simbolo)) return TIPOS[simbolo];
  for (let n = Math.min(3, simbolo.length - 1); n > 0; n -= 1) {
    const base = simbolo.slice(0, n);
    if (Object.hasOwn(TIPOS, base) && COLA.test(simbolo.slice(n))) return TIPOS[base];
  }
  return null;
}

// Productos que se escriben pegados («mgh», «2gh», «v0t»). Cualquier otra
// palabra corta es castellano o guaraní, no una cuenta.
const PEGADOS = /^(?:[mM]\d?g(?:h|d|r|L)?|[mM]\d?a|[mM]\d?v|mω|v[0oxy]*t|[ag]t|[ag][hdLrx]|F\d?d\d?|F\d?v|F\d?r|F\d?L|kx|ω[rtR]|[ρδ]g?[hV]?g?|ρgh|ρgV|ρVg|VI|IV|RI|IR|qE|qV|mvr|mcΔT|nRT|μ[NmP]?g?|πr|sen|cos|abc)$/;
export function separarPegado(palabra) {
  if (!PEGADOS.test(palabra)) return null;
  const partes = palabra.match(/v[0oxy]|[ΔA-Za-zΑ-Ωα-ω]\d?/g);
  return partes?.join('') === palabra && partes.every(p => tiposDe(p)) ? partes : null;
}

const azar = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
const igual = (a, b) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= 1e-6 * Math.max(1e-9, Math.abs(a), Math.abs(b));
const alAzar = v => (v[0] === 'G' ? 20 + 40 * azar() : 1 + 9 * azar());
// «F1» y «d1» van juntos: si F1 ocupa la primera fuerza, d1 ocupa el primer brazo.
const grupo = s => /[A-Za-zΑ-Ωα-ωΔ]([1-3])$/.exec(s)?.[1] ?? null;
const lugar = v => v[1] ?? '1';

/** ¿La igualdad entre estos dos árboles se cumple siempre que valga una ley conocida? */
export function esLey(izq, der, simbolos, extra = {}) {
  const tipos = s => extra[s] ?? tiposDe(s);
  const vale = valores => igual(valorDe(izq, valores), valorDe(der, valores));
  const libre = () => Object.fromEntries(simbolos.map(s => [s, (tipos(s) ?? '').includes('G') ? 20 + 40 * azar() : 1 + 9 * azar()]));
  if ([1, 2, 3].every(() => vale(libre()))) return true; // identidad: «m · g / m = g»
  for (const ley of leyes) {
    // La gravedad puede venir ya reemplazada por su número («h = 4,9 · t²»).
    for (const fija of [null, ...(ley.todas.includes('A') && ley.dep !== 'A' ? [9.8, 9.81, 10] : [])]) {
      const vars = fija === null ? ley.todas : ley.todas.filter(v => v !== 'A');
      if (vars.length !== simbolos.length) continue;
      const cumple = mapa => {
        for (let i = 0; i < simbolos.length; i += 1) {
          for (let j = i + 1; j < simbolos.length; j += 1) {
            const a = grupo(simbolos[i]), b = grupo(simbolos[j]);
            if (a && b && (a === b) !== (lugar(mapa[simbolos[i]]) === lugar(mapa[simbolos[j]]))) return false;
          }
        }
        if (ley.solo && simbolos.some(s => mapa[s][0] === 'L' && !ley.solo.has(s.replace(/\d$/, '')))) return false;
        if (ley.conG && simbolos.some(s => mapa[s][0] === 'A' && s !== 'g')) return false;
        return [1, 2, 3].every(() => {
          for (let k = 0; k < 12; k += 1) {
            const x = Object.fromEntries(ley.todas.filter(v => v !== ley.dep).map(v => [v, v === 'A' && fija !== null ? fija : alAzar(v)]));
            x[ley.dep] = valorDe(ley.arbol, x);
            if (!Number.isFinite(x[ley.dep])) continue;
            const valores = Object.fromEntries(simbolos.map(s => [s, x[mapa[s]]])), a = valorDe(izq, valores), b = valorDe(der, valores);
            if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
            return igual(a, b);
          }
          return false;
        });
      };
      const armar = (i, usados, mapa) => {
        if (i === simbolos.length) return cumple(mapa);
        const suyos = tipos(simbolos[i]);
        return vars.some(v => !usados.has(v) && suyos?.includes(v[0]) && armar(i + 1, new Set([...usados, v]), { ...mapa, [simbolos[i]]: v }));
      };
      if (armar(0, new Set(), {})) return true;
    }
  }
  return false;
}

/** Magnitud del lector de unidades → letra(s) de las leyes. */
export const LETRA = { velocidad: 'V', aceleracion: 'A', tiempo: 'T', longitud: 'L', masa: 'M', fuerza: 'F', energia: 'E', torque: 'BE', potencia: 'P', presion: 'Q', area: 'S', volumen: 'U', densidad: 'D', frecuencia: 'H', angular: 'W', angulo: 'G', corriente: 'I', resistencia: 'O', 'tension-electrica': 'Y', temperatura: 'J', carga: 'C', porcentaje: 'X', resorte: 'K', 'calor-especifico': 'Z', vueltas: 'X' };

const SUPUESTOS = { A: [9.8, 10], T: [1], G: [0, 45, 90] };
/**
 * ¿Puede salir esta cantidad de las que ya se conocen, usando una ley?
 * `conocidas`: { letra: [valores en SI] }.
 */
export function sale(letra, valor, conocidas, tolerancia = 0.012) {
  const cerca = (a, b) => Number.isFinite(a) && Math.abs(a - b) <= tolerancia * Math.max(Math.abs(a), Math.abs(b)) + 1e-12;
  const lista = l => [...new Set([...(conocidas[l] ?? []), ...(SUPUESTOS[l] ?? [])])].slice(0, 9);
  return leyes.some(ley => ley.todas.length <= 5 && ley.todas.some(hueco => {
    if (hueco[0] !== letra) return false;
    const otras = ley.todas.filter(v => v !== hueco);
    // Al menos una de las otras tiene que ser un dato, no solo g o «1 segundo».
    if (!otras.some(v => conocidas[v[0]]?.length)) return false;
    const armar = (i, x, propios) => {
      if (i === otras.length) return propios > 0 && cerca(valorDe(ley.arbol, x), x[ley.dep]);
      return lista(otras[i][0]).some(v => armar(i + 1, { ...x, [otras[i]]: v }, propios + (conocidas[otras[i][0]]?.includes(v) ? 1 : 0)));
    };
    return armar(0, { [hueco]: valor }, 0);
  }));
}
