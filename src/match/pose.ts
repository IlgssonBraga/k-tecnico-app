/** Animação dos bonecos: números puros, sem three.js. Ângulos em radianos; frente = +X, direita = +Z. */
export interface Pose {
  /** Altura do quadril e do salto. */ hip: number; y: number;
  /** Corpo inteiro: inclinado à frente e para a direita. */ pitch: number; roll: number; /** Só o tronco. */ lean: number; torce: number;
  /** Pernas esquerda/direita: coxa à frente, joelho dobrado, abertura. */ cE: number; cD: number; jE: number; jD: number; ab: number;
  /** Braços: à frente (π = para cima), abertura, cotovelo. */ bE: number; bD: number; aE: number; aD: number; oE: number; oD: number;
}
export type Acao = 'chute' | 'passe' | 'cabeca' | 'bote' | 'carrinho' | 'queda' | 'tropeco' | 'mergulho' | 'agarra' | 'festa' | 'festaTime' | 'triste' | 'lateral' | 'cartao' | 'defesaPe';
/** Duração de cada ação, em segundos de jogo. */
export const DUR: Record<Acao, number> = { chute: 0.62, passe: 0.4, cabeca: 0.6, bote: 0.42, carrinho: 1.15, queda: 2.1, tropeco: 0.6, mergulho: 1.5, agarra: 0.7, festa: 4.2, festaTime: 3.6, triste: 3.2, lateral: 0.5, cartao: 1.8, defesaPe: 0.6 };
export const HIP = 0.92;
export const parado = (): Pose => ({ hip: HIP, y: 0, pitch: 0, roll: 0, lean: 0, torce: 0, cE: 0, cD: 0, jE: 0, jD: 0, ab: 0.05, bE: 0, bD: 0, aE: 0.12, aD: 0.12, oE: 0.2, oD: 0.2 });
const lim = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)); const suave = (t: number) => { const x = lim(t); return x * x * (3 - 2 * x); };
/** Sobe até 1 entre a e b, fica, e volta a 0 entre c e d. */
const janela = (t: number, a: number, b: number, c: number, d: number) => suave((t - a) / (b - a)) * (1 - suave((t - c) / (d - c)));

export interface Estado { fase: number; vel: number; gk: boolean; perna: 1 | -1; tempo: number; acao: Acao | null; t: number; lado: number; alto: number; variante: number; bola: boolean; cansado: boolean }
/** Pose-alvo do instante. O desenho aproxima a pose atual desta, o que emenda um movimento no outro. */
export function posar(e: Estado): Pose {
  const p = parado(); const v = e.vel, k = lim(v / 7.2), anda = lim(v / 1.2);
  if (v > 0.35) { // caminhada → trote → pique
    const A = 0.24 + 0.72 * k, s = Math.sin(e.fase), c = Math.cos(e.fase); p.cE = (s * A + k * 0.16) * anda; p.cD = (-s * A + k * 0.16) * anda; p.jE = (0.14 + Math.max(0, c) * (0.45 + 1.35 * k)) * anda; p.jD = (0.14 + Math.max(0, -c) * (0.45 + 1.35 * k)) * anda;
    p.bE = -s * A * 0.95; p.bD = s * A * 0.95; p.oE = p.oD = 0.35 + 1.15 * k; p.aE = p.aD = 0.14 + 0.06 * k; p.lean = 0.05 + 0.2 * k; p.torce = s * 0.16 * k; p.hip = HIP - 0.035 * k + Math.abs(c) * 0.05 * k;
  } else { // respira e troca o peso
    const r = Math.sin(e.tempo * 1.7 + e.variante); p.lean = 0.05 + r * 0.015; p.jE = p.jD = 0.09; p.cE = 0.06; p.cD = 0.03; p.bE = p.bD = 0.05; if (e.cansado) { p.lean = 0.62; p.bE = p.bD = 0.75; p.oE = p.oD = 0.1; p.jE = p.jD = 0.35; p.cE = p.cD = 0.25; p.hip -= 0.05; }
  }
  if (e.gk && !e.acao && !e.bola && v < 2.5) { p.jE = p.jD = 0.6; p.cE = p.cD = 0.42; p.lean = 0.32; p.bE = p.bD = 0.5; p.aE = p.aD = 0.5; p.oE = p.oD = 0.7; p.ab = 0.17; p.hip = HIP - 0.1; }
  if (e.gk && e.bola) { p.bE = p.bD = 0.75; p.oE = p.oD = 1.25; p.aE = p.aD = -0.05; }
  if (!e.acao) return p; const t = e.t, u = t / DUR[e.acao]; const chutaD = e.perna > 0;
  switch (e.acao) {
    case 'chute': case 'passe': { const f = e.acao === 'chute' ? 1 : 0.6; const arma = janela(u, -0.2, 0.04, 0.08, 0.2), bate = janela(u, 0.06, 0.26, 0.5, 1); const c = -0.75 * f * arma + 1.35 * f * bate, j = 1.5 * f * arma + 0.12, ap = 0.2 * (arma + bate); if (chutaD) { p.cD = c; p.jD = j; p.cE = -0.1; p.jE = 0.15 + ap; } else { p.cE = c; p.jE = j; p.cD = -0.1; p.jD = 0.15 + ap; } p.lean = 0.12 - 0.3 * f * bate; const b = (chutaD ? 1 : -1) * f * bate; p.bE = 0.9 * b; p.bD = -0.9 * b; p.aE = p.aD = 0.35 + 0.55 * f * bate; p.torce = 0.35 * b; p.oE = p.oD = 0.5; p.y = e.acao === 'chute' ? 0.07 * bate : 0; break; }
    case 'cabeca': { const s = Math.sin(lim(u) * Math.PI), g = janela(u, 0.18, 0.36, 0.45, 0.8); p.y = 0.62 * s; p.lean = -0.3 * janela(u, 0, 0.15, 0.2, 0.36) + 0.55 * g; p.jE = p.jD = 0.9 * s; p.cE = p.cD = -0.25 * s + 0.5 * g; p.bE = p.bD = 0.7; p.aE = p.aD = 0.8 * s + 0.1; p.oE = p.oD = 0.9; break; }
    case 'bote': { const q = janela(u, 0, 0.3, 0.5, 1); if (chutaD) { p.cD = 1.05 * q; p.jD = 0.15; p.jE = 0.75 * q; } else { p.cE = 1.05 * q; p.jE = 0.15; p.jD = 0.75 * q; } p.hip = HIP - 0.17 * q; p.lean = 0.2 * q; p.aE = p.aD = 0.7 * q + 0.1; break; }
    case 'carrinho': { const q = janela(u, 0, 0.16, 0.62, 1); p.pitch = -0.95 * q; p.hip = HIP - 0.66 * q; p.cD = 0.62 * q; p.jD = 0.08; p.cE = 0.75 * q; p.jE = 1.7 * q; p.lean = 0.35 * q; p.aE = p.aD = 0.8 * q; p.bE = p.bD = -0.7 * q; break; }
    case 'queda': { const q = janela(u, 0, 0.16, 0.62, 1); p.pitch = 1.42 * q; p.hip = HIP - 0.74 * q; p.roll = 0.35 * q * e.lado; p.cE = 0.2 * q; p.cD = -0.1 * q; p.jE = 0.7 * q; p.jD = 0.25 * q; p.bE = p.bD = 2.1 * q; p.aE = p.aD = 0.35; p.oE = p.oD = 0.9 * q; p.lean = 0; break; }
    case 'tropeco': { const q = janela(u, 0, 0.3, 0.4, 1); p.lean = 0.75 * q; p.bE = p.bD = 0.9 * q; p.aE = p.aD = 0.8 * q; p.hip -= 0.12 * q; p.jE += 0.5 * q; break; }
    case 'mergulho': { const q = janela(u, 0, 0.17, 0.62, 1), ar = Math.sin(lim(u / 0.36) * Math.PI); p.roll = 1.42 * q * e.lado; p.hip = HIP - 0.76 * q * (1 - 0.0 * ar); p.y = (0.12 + e.alto * 0.62) * ar; p.bE = p.bD = 2.95 * q; p.aE = p.aD = 0.1; p.oE = p.oD = 0.1; p.cE = e.lado > 0 ? 0.55 * q : 0.05; p.cD = e.lado > 0 ? 0.05 : 0.55 * q; p.jE = p.cE * 1.6; p.jD = p.cD * 1.6; p.lean = 0; break; }
    case 'agarra': { const q = janela(u, 0, 0.18, 0.6, 1); const cima = e.alto > 0.55; p.bE = p.bD = (cima ? 2.7 : 1.15) * q; p.oE = p.oD = cima ? 0.15 : 0.55; p.aE = p.aD = 0.02; p.y = cima ? 0.3 * Math.sin(lim(u / 0.5) * Math.PI) : 0; if (!cima) { p.lean = 0.35 * q; p.hip = HIP - 0.16 * q; p.jE = p.jD = 0.7 * q; p.cE = p.cD = 0.45 * q; } break; }
    case 'defesaPe': { const q = janela(u, 0, 0.2, 0.55, 1); p.ab = 0.05 + 0.75 * q; p.hip = HIP - 0.3 * q; p.aE = p.aD = 1.1 * q; break; }
    case 'festa': { // corre de braços abertos, soca o ar ou desliza de joelhos
      const x = e.variante % 3; if (x === 0) { p.bE = p.bD = 0.15; p.aE = p.aD = 1.5; p.oE = p.oD = 0.05; } else if (x === 1) { const s = Math.abs(Math.sin(e.tempo * 7)); p.bD = 2.3 + 0.7 * s; p.oD = 0.9 * (1 - s); p.y = v < 2 ? 0.28 * s : 0; } else if (u > 0.3) { const q = janela(u, 0.3, 0.42, 0.88, 1); p.hip = HIP - 0.42 * q; p.jE = p.jD = 1.75 * q; p.cE = p.cD = 0.12 * q; p.lean = -0.3 * q; p.bE = p.bD = 0.3; p.aE = p.aD = 1.7 * q + 0.1; p.oE = p.oD = 0.05; } else { p.aE = p.aD = 1.4; } break; }
    case 'festaTime': { const s = Math.abs(Math.sin(e.tempo * 6 + e.variante)); p.bE = p.bD = 2.75; p.aE = p.aD = 0.4; p.oE = p.oD = 0.2 + 0.3 * s; if (v < 2) { p.y = 0.26 * s; p.jE = p.jD = 0.35 * (1 - s); } break; }
    case 'triste': { if (v < 2.5) { p.lean = 0.22; if (e.variante % 2) { p.bE = p.bD = 2.35; p.aE = p.aD = 0.55; p.oE = p.oD = 2.2; } else { p.bE = p.bD = -0.25; p.aE = p.aD = 0.55; p.oE = p.oD = 1.25; } } break; }
    case 'lateral': { const q = suave(u); p.bE = p.bD = 3.1 - 1.9 * q; p.aE = p.aD = 0; p.oE = p.oD = 1.1 * (1 - q); p.lean = -0.22 + 0.5 * q; break; }
    case 'cartao': { const q = janela(u, 0, 0.18, 0.85, 1); p.bD = 2.95 * q; p.oD = 0.08; p.aD = 0.1; break; }
  }
  return p;
}
const CH = Object.keys(parado()) as (keyof Pose)[];
/** Aproxima `a` de `b`; `k` de 0 a 1. */
export function misturar(a: Pose, b: Pose, k: number) { for (const c of CH) a[c] += (b[c] - a[c]) * k; }
export function girar(de: number, para: number, k: number) { let d = (para - de) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return de + d * k; }
