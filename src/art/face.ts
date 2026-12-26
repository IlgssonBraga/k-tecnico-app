import { Rng, clamp } from '../core/rng';
import { NACOES, PELES, type TipoCabelo } from '../data/nations';

const INK = '#231a26';
export function mix(a: string, b: string, t: number) {
  const h = (s: string) => { const v = s.replace('#', ''); const f = v.length === 3 ? [...v].map((c) => c + c).join('') : v; return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16)); };
  const [x, y] = [h(a), h(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
export const lum = (c: string) => { const f = c.replace('#', ''); const v = f.length === 3 ? [...f].map((k) => k + k).join('') : f; const [r, g, b] = [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16) / 255); return 0.3 * r + 0.59 * g + 0.11 * b; };

interface Cab { L: number; R: number; T: number; W: number } // laterais, topo e meia-largura da cabeça
type Estilo = (h: Cab, c: string, d: string) => { tras?: string; frente: string };
const P = (d: string, f: string, sw = 3.5, extra = '') => `<path d="${d}" fill="${f}" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
const fio = (d: string, c: string, w = 3) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
/** Capacete de cabelo: contorno externo + linha da testa (da direita para a esquerda). */
const cap = (h: Cab, alt: number, lado: number, franja: string, larg = 5) =>
  `M${h.L - 2},${lado} C${h.L - larg - 4},${h.T + 18} ${h.L + 8},${h.T - alt} 100,${h.T - alt} C${h.R - 8},${h.T - alt} ${h.R + larg + 4},${h.T + 18} ${h.R + 2},${lado} L${h.R - 5},${lado - 4} ${franja} L${h.L + 5},${lado - 4} Z`;
/** Contorno em bolinhas para cachos e crespos. */
const nuvem = (pts: [number, number, number][], c: string) => {
  const a = pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + 1.8}" fill="${INK}"/>`).join('');
  return a + pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r - 1.4}" fill="${c}"/>`).join('');
};
const arco = (h: Cab, n: number, r: number, sobe: number, fim = 0.0): [number, number, number][] =>
  Array.from({ length: n }, (_, i) => { const a = Math.PI * (1 + fim) - (i / (n - 1)) * Math.PI * (1 + 2 * fim); return [100 + Math.cos(a) * (h.W + r * 0.2), h.T + 38 - Math.sin(a) * (38 + sobe), r] as [number, number, number]; });

const LISOS: Estilo[] = [
  // franja reta em cuia
  (h, c, d) => ({ frente: P(cap(h, 15, 102, `C${h.R - 4},86 ${h.R - 8},80 ${h.R - 10},76 Q100,84 ${h.L + 10},76 C${h.L + 8},80 ${h.L + 4},86 ${h.L + 5},98`, 7), c) + fio(`M100,${h.T - 6} Q92,54 88,72`, d) + fio(`M118,${h.T} Q120,56 118,74`, d) }),
  // risca ao meio (cortina)
  (h, c, d) => ({ frente: P(cap(h, 16, 100, `C${h.R - 4},84 ${h.R - 14},66 102,${h.T + 14} C${h.L + 14},66 ${h.L + 4},84 ${h.L + 5},96`, 8), c) + fio(`M101,${h.T - 13} L102,${h.T + 13}`, d) + fio(`M112,${h.T + 2} Q132,60 ${h.R - 1},80`, d) + fio(`M90,${h.T + 2} Q70,60 ${h.L + 1},80`, d) }),
  // topete lateral
  (h, c, d) => ({ frente: P(cap(h, 12, 88, `L${h.R - 8},72 Q120,66 ${h.L + 22},60 Q${h.L + 10},66 ${h.L + 7},82`, 3), c) + P(`M${h.L + 14},62 C${h.L + 16},${h.T - 22} ${h.R - 8},${h.T - 32} ${h.R + 2},${h.T + 12} C${h.R - 14},${h.T + 2} 118,66 ${h.L + 14},62 Z`, c) + fio(`M${h.L + 30},52 Q104,${h.T - 10} ${h.R - 14},${h.T}`, d) }),
  // raspado baixo
  (h, c) => ({ frente: `<path d="${cap(h, 3, 88, `L${h.R - 9},68 Q100,58 ${h.L + 9},68`, 0)}" fill="${c}" opacity=".82"/>` + fio(`M${h.L},84 C${h.L - 2},${h.T + 14} ${h.L + 14},${h.T - 3} 100,${h.T - 3} C${h.R - 14},${h.T - 3} ${h.R + 2},${h.T + 14} ${h.R},84`, INK, 3.5) }),
  // espetado
  (h, c, d) => ({ frente: P(`M${h.L - 2},92 L${h.L - 9},64 L${h.L + 3},60 L${h.L},36 L${h.L + 19},40 L${h.L + 28},${h.T - 24} L100,${h.T - 4} L${h.R - 24},${h.T - 26} L${h.R - 14},40 L${h.R + 6},34 L${h.R - 1},60 L${h.R + 9},66 L${h.R + 2},92 L${h.R - 7},72 L${h.R - 20},62 L112,72 L98,60 L84,71 L${h.L + 14},62 L${h.L + 7},74 Z`, c) + fio(`M84,50 L88,36 M112,50 L118,34`, d) }),
  // para trás com volume
  (h, c, d) => ({ frente: P(cap(h, 22, 90, `L${h.R - 8},70 Q${h.R - 18},56 100,56 Q${h.L + 18},56 ${h.L + 8},70`, 4), c) + fio(`M84,54 Q82,34 90,${h.T - 14} M100,53 L101,${h.T - 16} M116,54 Q120,34 112,${h.T - 14}`, d) }),
  // coque samurai
  (h, c, d) => ({ tras: P(`M100,${h.T - 32} a17,15 0 1,0 .1,0Z`, c), frente: P(cap(h, 9, 92, `L${h.R - 7},72 Q${h.R - 16},58 100,57 Q${h.L + 16},58 ${h.L + 7},72`, 2), c) + fio(`M86,55 Q90,42 97,${h.T - 6} M114,55 Q110,42 104,${h.T - 6}`, d) + `<rect x="91" y="${h.T - 10}" width="18" height="6" rx="3" fill="#e84545" stroke="${INK}" stroke-width="2.5"/>` }),
  // comprido até o pescoço
  (h, c, d) => ({ tras: P(`M${h.L - 8},70 C${h.L - 18},130 ${h.L - 12},160 ${h.L - 6},176 L${h.R + 6},176 C${h.R + 12},160 ${h.R + 18},130 ${h.R + 8},70 Z`, c), frente: P(cap(h, 14, 112, `C${h.R - 2},84 ${h.R - 18},66 116,${h.T + 14} C90,64 ${h.L + 10},74 ${h.L + 4},104`, 8), c) + fio(`M116,${h.T + 10} Q84,58 ${h.L + 2},86`, d) }),
  // franja assimétrica
  (h, c, d) => ({ frente: P(cap(h, 16, 98, `C${h.R - 4},80 ${h.R - 6},74 ${h.R - 9},70 L126,64 L120,74 L106,66 L96,80 L84,72 L${h.L + 12},90`, 6), c) + fio(`M124,${h.T} Q100,48 88,68`, d) }),
  // mullet
  (h, c, d) => ({ tras: P(`M${h.L - 2},100 C${h.L - 14},140 ${h.L - 16},160 ${h.L - 20},172 L${h.L + 12},168 L${h.R - 12},168 L${h.R + 20},172 C${h.R + 16},160 ${h.R + 14},140 ${h.R + 2},100 Z`, c), frente: P(cap(h, 13, 86, `L${h.R - 9},70 L${h.R - 20},76 L114,64 L98,75 L84,64 L${h.L + 18},75 L${h.L + 9},70`, 3), c) + fio(`M100,${h.T - 6} L98,56`, d) }),
  // degradê com topo curto
  (h, c, d) => ({ frente: `<path d="${cap(h, 2, 92, `L${h.R - 8},66 L${h.L + 8},66`, 0)}" fill="${c}" opacity=".45"/>` + P(`M${h.L + 5},68 L${h.L + 3},50 C${h.L + 8},${h.T - 12} ${h.R - 8},${h.T - 12} ${h.R - 3},50 L${h.R - 5},68 Q100,60 ${h.L + 5},68 Z`, c) + fio(`M86,56 L86,46 M102,55 L102,42 M118,56 L118,46`, d) }),
];
const ONDULADOS: Estilo[] = [
  // ondas para o lado
  (h, c, d) => ({ frente: P(`M${h.L - 2},96 C${h.L - 14},74 ${h.L - 8},52 ${h.L + 4},46 C${h.L + 2},24 ${h.L + 34},16 96,${h.T - 8} C112,${h.T - 26} ${h.R - 2},18 ${h.R - 4},42 C${h.R + 14},50 ${h.R + 12},76 ${h.R + 2},96 L${h.R - 6},78 C${h.R - 16},64 122,72 110,64 C96,74 80,58 ${h.L + 16},72 Q${h.L + 8},76 ${h.L + 6},90 Z`, c) + fio(`M78,40 q10,-10 20,0 t20,0 M72,56 q10,-8 18,0`, d) }),
  // surfista médio
  (h, c, d) => ({ tras: P(`M${h.L - 6},80 C${h.L - 22},110 ${h.L - 8},126 ${h.L - 16},150 C${h.L},160 ${h.R},160 ${h.R + 16},150 C${h.R + 8},126 ${h.R + 22},110 ${h.R + 6},80 Z`, c), frente: P(cap(h, 18, 118, `C${h.R - 10},100 ${h.R + 2},86 ${h.R - 14},76 C124,66 112,60 104,${h.T + 12} C94,64 82,66 ${h.L + 14},76 C${h.L - 2},86 ${h.L + 10},100 ${h.L + 5},112`, 10), c) + fio(`M104,${h.T - 10} V${h.T + 10} M118,${h.T + 6} q12,8 16,24 M88,${h.T + 6} q-12,8 -16,24`, d) }),
  // topete ondulado
  (h, c, d) => ({ frente: P(cap(h, 8, 88, `L${h.R - 9},72 Q100,62 ${h.L + 9},72`, 2), mix(c, '#000000', 0.18)) + P(`M${h.L + 8},66 C${h.L - 2},40 ${h.L + 20},${h.T - 20} 88,${h.T - 14} C104,${h.T - 34} ${h.R + 6},${h.T - 18} ${h.R - 5},66 C${h.R - 20},58 114,68 100,60 C86,68 78,58 ${h.L + 8},66 Z`, c) + fio(`M80,50 q8,-14 20,-12 M104,48 q10,-14 20,-8`, d) }),
  // curto bagunçado
  (h, c, d) => ({ frente: P(`M${h.L - 1},90 C${h.L - 9},66 ${h.L - 3},50 ${h.L + 6},44 L${h.L + 8},30 L${h.L + 24},34 L92,${h.T - 14} L108,${h.T - 5} L126,${h.T - 13} L${h.R - 8},38 L${h.R + 3},42 C${h.R + 8},58 ${h.R + 8},72 ${h.R + 1},90 L${h.R - 7},72 L128,66 L116,72 L104,62 L90,71 L78,63 L${h.L + 8},74 Z`, c) + fio(`M90,46 l6,-8 M110,46 l8,-6`, d) }),
  // risca lateral clássica
  (h, c, d) => ({ frente: P(cap(h, 13, 92, `L${h.R - 8},74 C${h.R - 14},60 110,56 ${h.L + 26},54 C${h.L + 14},58 ${h.L + 9},66 ${h.L + 7},82`, 5), c) + fio(`M${h.L + 26},53 L${h.L + 22},${h.T + 4}`, d) + fio(`M${h.L + 38},${h.T + 8} Q110,${h.T + 2} ${h.R - 6},62`, d) }),
];
const CACHOS: Estilo[] = [
  (h, c) => ({ frente: nuvem([...arco(h, 9, 13, 8), [82, h.T + 14, 13], [100, h.T + 10, 14], [119, h.T + 14, 13], [100, h.T - 2, 15]], c) }),
  (h, c) => ({ frente: P(cap(h, 3, 90, `L${h.R - 8},66 L${h.L + 8},66`, 0), mix(c, '#000000', 0.12), 3) + nuvem([[74, 48, 12], [126, 48, 12], [84, 36, 13], [116, 36, 13], [100, 30, 14], [92, 52, 12], [110, 52, 12]], c) }),
  (h, c) => ({ tras: nuvem([...arco(h, 11, 17, 14, 0.24), [h.L - 8, 120, 15], [h.R + 8, 120, 15]], c), frente: nuvem([[78, h.T + 14, 13], [95, h.T + 8, 14], [113, h.T + 9, 14], [127, h.T + 18, 12]], c) }),
  // cachos caindo na testa
  (h, c) => ({ frente: P(cap(h, 6, 92, `L${h.R - 7},68 L${h.L + 7},68`, 2), mix(c, '#000000', 0.15), 3) + nuvem([[72, 44, 13], [128, 44, 12], [88, 33, 14], [110, 32, 14], [76, 62, 11], [92, 58, 12], [108, 64, 12], [122, 58, 10]], c) }),
];
const CRESPOS: Estilo[] = [
  // rente
  (h, c) => ({ frente: P(cap(h, 4, 88, `L${h.R - 9},66 Q${h.R - 14},60 ${h.R - 20},60 L${h.L + 20},60 Q${h.L + 14},60 ${h.L + 9},66`, 0), c) }),
  // black power
  (h, c, d) => ({ tras: P(`M${h.L - 4},106 C${h.L - 42},84 ${h.L - 26},${h.T - 40} 100,${h.T - 38} C${h.R + 26},${h.T - 40} ${h.R + 42},84 ${h.R + 4},106 Z`, c), frente: P(`M${h.L + 1},86 C${h.L - 4},52 ${h.L + 14},34 100,34 C${h.R - 14},34 ${h.R + 4},52 ${h.R - 1},86 Q${h.R - 10},64 100,60 Q${h.L + 10},64 ${h.L + 1},86 Z`, c, 0) + fio(`M66,22 q4,-6 8,-4 M126,16 q6,0 8,6 M100,12 q4,-3 8,0`, d) }),
  // topo alto quadrado
  (h, c, d) => ({ frente: `<path d="${cap(h, 2, 92, `L${h.R - 8},66 L${h.L + 8},66`, 0)}" fill="${c}" opacity=".55"/>` + P(`M${h.L + 5},66 L${h.L + 1},${h.T - 16} Q100,${h.T - 28} ${h.R - 1},${h.T - 16} L${h.R - 5},66 Q100,58 ${h.L + 5},66 Z`, c) + fio(`M80,34 h1 M96,28 h1 M112,34 h1 M88,46 h1 M106,46 h1`, d, 4) }),
  // tranças nagô
  (h, c, d) => ({ tras: [-1, 1].map((s) => [0, 1].map((i) => P(`M${100 + s * (h.W - 4 + i * 9)},96 q${s * 8},26 ${s * 2},${58 - i * 8}`, 'none', 11) + fio(`M${100 + s * (h.W - 4 + i * 9)},96 q${s * 8},26 ${s * 2},${58 - i * 8}`, c, 6)).join('')).join(''), frente: P(cap(h, 6, 90, `L${h.R - 8},68 Q100,56 ${h.L + 8},68`, 1), c) + [-32, -19, -6, 7, 20, 33].map((x) => fio(`M${100 + x},${60 + Math.abs(x) * 0.16} Q${100 + x * 0.9},46 ${100 + x * 0.55},${h.T + 1}`, d, 2.6)).join('') }),
  // dreads
  (h, c, d) => ({ tras: [-34, -24, 24, 34].map((x) => P(`M${100 + x},56 q${x * 0.7},36 ${x * 0.36},86`, 'none', 15) + fio(`M${100 + x},56 q${x * 0.7},36 ${x * 0.36},86`, c, 9.5)).join(''), frente: P(cap(h, 12, 92, `L${h.R - 8},70 Q100,58 ${h.L + 8},70`, 4), c) + [-24, -8, 8, 24].map((x) => fio(`M${100 + x},58 Q${100 + x * 1.2},44 ${100 + x * 0.4},${h.T - 4}`, d, 3)).join('') }),
  // moicano crespo
  (h, c) => ({ frente: `<path d="${cap(h, 2, 90, `L${h.R - 8},66 L${h.L + 8},66`, 0)}" fill="${c}" opacity=".5"/>` + nuvem([[84, 50, 11], [100, 52, 12], [116, 50, 11], [86, 34, 12], [114, 34, 12], [100, 26, 14], [100, 38, 13]], c) }),
  // risco na lateral
  (h, c) => ({ frente: P(cap(h, 6, 90, `L${h.R - 8},66 Q100,58 ${h.L + 8},66`, 1), c) + fio(`M${h.R - 26},46 L${h.R - 2},62`, '#ffffff', 2.5) }),
];
const CARECA: Estilo = () => ({ frente: '' });
const CALVO: Estilo = (h, c) => ({ frente: P(`M${h.L - 1},98 C${h.L - 8},76 ${h.L - 3},62 ${h.L + 5},54 Q${h.L + 10},66 ${h.L + 6},92 Z`, c, 3) + P(`M${h.R + 1},98 C${h.R + 8},76 ${h.R + 3},62 ${h.R - 5},54 Q${h.R - 10},66 ${h.R - 6},92 Z`, c, 3) });
export const TOTAL_CABELOS = LISOS.length + ONDULADOS.length + CACHOS.length + CRESPOS.length + 2;

const COR_CABELO = ['#1f1b24', '#3a2620', '#5f3b26', '#91653a', '#dcb35c', '#b84d22'];
const TINTAS = ['#f2dc8a', '#d9d9e3', '#e86aa0', '#6d7ff0', '#c9442f', '#4bb39a'];

export interface FaceOpts { seed: number; nat: string; idade: number; tipo?: 'jogador' | 'staff'; camisa?: [string, string]; fundo?: string }

/** Retrato em SVG, sempre igual para a mesma seed, que envelhece com a idade. */
export function faceSvg(o: FaceOpts): string {
  const r = new Rng(o.seed); const N = NACOES[o.nat] ?? NACOES.KOR; const staff = o.tipo === 'staff';
  const w = <T,>(l: readonly T[], p: number[]) => r.weighted(l.map((x, i) => [x, p[i]] as const));
  const pele = w(PELES, N.pele); const escura = lum(pele) < 0.5;
  const sombra = mix(pele, '#5a1f2e', escura ? 0.3 : 0.2); const luz = mix(pele, '#ffffff', 0.28);
  const tipo = w<TipoCabelo>(['liso', 'ondulado', 'cacheado', 'crespo'], N.cabelo);
  let cor = w(COR_CABELO, N.cor); const natural = cor;
  const rTinta = r.next(), iTinta = r.next();
  if (!staff && rTinta < 0.08 && o.idade < 32) cor = TINTAS[Math.floor(iTinta * TINTAS.length)];
  const rGris = r.range(38, 62);
  const gris = clamp((o.idade - rGris) / 12, 0, 1); cor = mix(cor, '#cfd0d6', gris * 0.9);
  // cabeça
  const W = r.range(43, 53), T = 40, queixo = r.range(158, 178), mand = r.range(0.62, 0.98), bochecha = r.range(0.92, 1.1);
  const h: Cab = { L: 100 - W, R: 100 + W, T, W };
  const mj = W * mand, cb = W * bochecha, ql = mj * r.range(0.4, 0.75);
  const cab = `M100,${T} C${100 + W * 0.75},${T} ${100 + W},${T + 22} ${100 + W},86 C${100 + cb},112 ${100 + mj + 4},${queixo - 22} ${100 + ql},${queixo - 5} Q100,${queixo + 5} ${100 - ql},${queixo - 5} C${100 - mj - 4},${queixo - 22} ${100 - cb},112 ${100 - W},86 C${100 - W},${T + 22} ${100 - W * 0.75},${T} 100,${T} Z`;
  // cabelo
  const rCalvo = r.next(), rEst = r.next();
  const lista = tipo === 'liso' ? LISOS : tipo === 'ondulado' ? ONDULADOS : tipo === 'cacheado' ? CACHOS : CRESPOS;
  let est: Estilo = lista[Math.floor(rEst * lista.length)];
  if (est === LISOS[7] && rCalvo > 0.4) est = LISOS[5];
  if (staff && (est === LISOS[6] || est === LISOS[7] || est === LISOS[9] || est === LISOS[4])) est = LISOS[2];
  const pCalvo = o.idade > 48 ? 0.3 : o.idade > 34 ? 0.14 : 0.04;
  if (rCalvo < pCalvo * 0.55) est = CARECA; else if (rCalvo < pCalvo && o.idade > 30) est = CALVO;
  const fio2 = lum(cor) > 0.3 ? mix(cor, '#3a2030', 0.35) : mix(cor, '#a9a0c8', 0.35);
  const hair = est(h, cor, fio2);
  // olhos
  const olhoY = r.range(99, 107), sep = r.range(20, 25.5), tam = r.range(0.98, 1.36), incl = r.range(-5, 6);
  const pregaSuave = r.chance(N.palpebra); const forma = r.int(0, 3);
  const iris = !pregaSuave && lum(natural) > 0.18 && !escura && r.chance(0.5) ? r.pick(['#4f7f9e', '#5b8a5a', '#7a8c9c', '#8a6a34']) : r.pick(['#2b1a14', '#3b2417', '#4b2d18']);
  const olho = (s: number) => {
    const x = 100 + s * sep; const a = 11 * tam, b = (pregaSuave ? [6, 7, 5.2, 7.6] : [8.6, 9.8, 7.4, 8.6])[forma] * tam;
    const tr = `transform="rotate(${-s * incl} ${x} ${olhoY})"`;
    const topo = forma === 2 ? `C${x - a * 0.5},${olhoY - b * 1.1} ${x + a * 0.5},${olhoY - b * 1.1}` : forma === 3 ? `C${x - a * 0.8},${olhoY - b * 1.6} ${x + a * 0.8},${olhoY - b * 1.6}` : `Q${x - s * a * 0.2},${olhoY - b * 1.9}`;
    const forma2 = `M${x - a},${olhoY + 1} ${topo} ${x + a},${olhoY + 1} Q${x},${olhoY + b * 1.25} ${x - a},${olhoY + 1} Z`;
    const id = `o${o.seed}${s > 0 ? 'd' : 'e'}${o.idade}`;
    return `<g ${tr}><clipPath id="${id}"><path d="${forma2}"/></clipPath><path d="${forma2}" fill="#fffdf8"/><g clip-path="url(#${id})"><circle cx="${x + olhar}" cy="${olhoY - 0.5}" r="${6 * tam}" fill="${iris}"/><circle cx="${x + olhar}" cy="${olhoY - 0.5}" r="${3 * tam}" fill="#120c10"/><circle cx="${x + olhar + 2}" cy="${olhoY - 3}" r="1.9" fill="#fff"/></g>`
      + fio(`M${x - a},${olhoY + 1} ${topo} ${x + a},${olhoY + 1}`, INK, 3.4)
      + (pregaSuave ? (forma === 1 ? fio(`M${x - a * 0.7},${olhoY - b * 1.15} q${a * 0.7},-4 ${a * 1.4},0`, sombra, 1.8) : '') : fio(`M${x - a * 0.8},${olhoY - b * 1.35} q${a * 0.8},-5 ${a * 1.6},0`, sombra, 2.2)) + '</g>';
  };
  const olhar = r.range(-1.6, 1.6);
  // sobrancelhas
  const sbY = olhoY - r.range(17, 22), sbE = r.range(3.2, 7), sbI = r.range(-4, 5), sbA = r.range(1, 6), hum = r.int(0, 5);
  const levanta = hum === 5 ? 4 : 0; const corSb = mix(lum(cor) > 0.55 && gris < 0.3 ? natural : cor, '#1a1016', 0.25);
  const sob = [-1, 1].map((s) => { const x = 100 + s * sep, y = sbY - (s > 0 ? levanta : 0); return `<path d="M${x - s * 11},${y + sbI} Q${x},${y - sbA} ${x + s * 13},${y - sbI * 0.3}" fill="none" stroke="${corSb}" stroke-width="${sbE}" stroke-linecap="round"/>`; }).join('');
  const risco = r.chance(0.05) && !staff ? fio(`M${100 + sep + 7},${sbY - 5} l3,9`, pele, 3) : '';
  // nariz
  const nY = r.range(120, 131), nL = r.range(6.5, 14), nt = r.int(0, 4);
  const nariz = [
    fio(`M${100 - nL * 0.7},${nY} Q100,${nY + 7} ${100 + nL * 0.7},${nY}`, INK, 3),
    fio(`M103,${olhoY + 4} Q${106 + nL * 0.5},${nY - 4} ${101 + nL * 0.6},${nY} Q100,${nY + 4} ${100 - nL * 0.4},${nY + 1}`, INK, 3),
    `<ellipse cx="100" cy="${nY - 2}" rx="${nL * 0.95}" ry="${nL * 0.6}" fill="${mix(sombra, pele, 0.45)}"/>` + fio(`M${100 - nL},${nY - 2} q-1,6 5,5 M${100 + nL},${nY - 2} q1,6 -5,5 M95,${nY + 4} q5,3 10,0`, INK, 2.8),
    fio(`M97,${olhoY + 6} L${96 - nL * 0.4},${nY} Q100,${nY + 6} ${101 + nL * 0.5},${nY + 1}`, INK, 3),
    fio(`M${100 - nL * 0.9},${nY - 3} q-2,6 4,6 q5,4 ${nL * 1.1},0 q6,0 4,-6`, INK, 2.8),
  ][nt];
  // boca
  const bY = clamp(nY + r.range(15, 20), 134, queixo - 13), bL = r.range(12, 19), labio = mix(pele, '#b3303f', escura ? 0.32 : 0.45), grosso = r.range(0.7, 1.5) * (escura ? 1.15 : 0.95);
  const boca = [
    fio(`M${100 - bL},${bY} Q100,${bY + 6} ${100 + bL},${bY - 1}`, INK, 3.2),
    P(`M${100 - bL},${bY - 3} Q100,${bY + 2} ${100 + bL},${bY - 3} Q${100 + bL * 0.6},${bY + 12} 100,${bY + 12} Q${100 - bL * 0.6},${bY + 12} ${100 - bL},${bY - 3} Z`, '#fff', 3),
    `<path d="M${100 - bL},${bY} Q${100 - 5},${bY - 5 * grosso} 100,${bY - 2 * grosso} Q105,${bY - 5 * grosso} ${100 + bL},${bY} Q100,${bY + 10 * grosso} ${100 - bL},${bY} Z" fill="${labio}"/>` + fio(`M${100 - bL},${bY} Q100,${bY + 3} ${100 + bL},${bY}`, INK, 2.8),
    fio(`M${100 - bL * 0.8},${bY + 2} Q104,${bY + 4} ${100 + bL},${bY - 5}`, INK, 3.2) + fio(`M${100 + bL + 2},${bY - 8} q3,3 1,6`, INK, 2),
    fio(`M${100 - bL * 0.8},${bY + 1} L${100 + bL * 0.8},${bY + 1}`, INK, 3.4) + fio(`M94,${bY + 7} q6,3 12,0`, sombra, 2.4),
    P(`M${100 - bL * 0.8},${bY - 2} Q100,${bY + 1} ${100 + bL * 0.8},${bY - 2} Q100,${bY + 15} ${100 - bL * 0.8},${bY - 2} Z`, '#7c1f2d', 3) + `<path d="M${100 - bL * 0.6},${bY} Q100,${bY + 2} ${100 + bL * 0.6},${bY} l-2,3 H${102 - bL * 0.6} Z" fill="#fff"/>`,
  ][hum];
  // barba
  const pBarba = (N.id === 'KOR' || N.id === 'JPN' ? 0.24 : 0.52) * (o.idade < 21 ? 0.25 : o.idade > 30 ? 1.2 : 1);
  const rB = r.next(), tB = r.int(0, 5); const bc = mix(mix(natural, '#cfd0d6', gris * 0.9), '#1a1016', 0.15);
  const cheia = `M${100 - W + 1},96 C${100 - cb + 1},116 ${100 - mj - 3},${queixo - 20} ${100 - ql},${queixo - 5} Q100,${queixo + 9} ${100 + ql},${queixo - 5} C${100 + mj + 3},${queixo - 20} ${100 + cb - 1},116 ${100 + W - 1},96 C${100 + W - 8},122 ${100 + bL + 12},${bY - 13} 100,${bY - 11} C${100 - bL - 12},${bY - 13} ${100 - W + 8},122 ${100 - W + 1},96 Z`;
  const barba = rB > pBarba ? '' : [
    `<path d="${cheia}" fill="${bc}" opacity=".3"/>`,
    P(cheia, bc, 3),
    P(`M${100 - bL - 3},${bY - 2} Q${100 - 8},${bY - 13} 100,${bY - 8} Q108,${bY - 13} ${100 + bL + 3},${bY - 2} Q108,${bY - 5} 100,${bY - 4} Q92,${bY - 5} ${100 - bL - 3},${bY - 2} Z`, bc, 1.5),
    P(`M${100 - 9},${bY + 12} Q100,${bY + 8} 109,${bY + 12} Q108,${queixo + 6} 100,${queixo + 7} Q92,${queixo + 6} ${100 - 9},${bY + 12} Z`, bc, 2.5),
    `<path d="M${100 - bL - 5},${bY - 4} Q100,${bY - 17} ${100 + bL + 5},${bY - 4} L${100 + bL + 3},${bY + 10} Q100,${queixo + 8} ${100 - bL - 3},${bY + 10} Z" fill="${bc}" stroke="${INK}" stroke-width="2.5"/><ellipse cx="100" cy="${bY + 3}" rx="${bL + 0.5}" ry="8" fill="${pele}"/>`,
    `<path d="${cheia}" fill="${bc}" opacity=".5"/>`,
  ][tB];
  // detalhes
  const sardas = lum(pele) > 0.62 && r.chance(0.1) ? [-1, 1].map((s) => [0, 6, 12, 4, 10].map((d, i) => `<circle cx="${100 + s * (20 + d)}" cy="${olhoY + 14 + (i > 2 ? 5 : 0)}" r="1.5" fill="${mix(pele, '#8a3d1c', 0.6)}"/>`).join('')).join('') : '';
  const rubor = r.chance(0.35) ? [-1, 1].map((s) => `<ellipse cx="${100 + s * (sep + 9)}" cy="${olhoY + 18}" rx="9" ry="5.5" fill="${mix(pele, '#e8484f', 0.42)}" opacity=".5"/>`).join('') : '';
  const pinta = r.chance(0.13) ? `<circle cx="${100 + r.range(-26, 26)}" cy="${nY + r.range(0, 12)}" r="2.1" fill="${INK}"/>` : '';
  const cicatriz = r.chance(0.05) ? fio(`M${100 - sep - 10},${olhoY + 14} l10,8 M${100 - sep - 7},${olhoY + 20} l5,-5`, mix(pele, '#b34848', 0.55), 2.4) : '';
  const rugas = (o.idade > 34 ? fio(`M${100 - bL - 8},${nY + 2} q-4,8 0,14 M${100 + bL + 8},${nY + 2} q4,8 0,14`, sombra, 2.4) : '')
    + (o.idade > 43 ? fio(`M82,72 q18,-5 36,0`, sombra, 2.2) + [-1, 1].map((s) => fio(`M${100 + s * (sep - 7)},${olhoY + 11} q${s * 7},4 ${s * 14},0`, sombra, 2)).join('') : '')
    + (o.idade > 54 ? fio(`M85,79 q15,-4 30,0`, sombra, 2) + [-1, 1].map((s) => fio(`M${100 + s * (sep + 13)},${olhoY} l${s * 6},-3 M${100 + s * (sep + 13)},${olhoY + 4} l${s * 6},2`, sombra, 1.8)).join('') : '');
  const pOculos = staff ? 0.36 : 0.02;
  const oculos = r.chance(pOculos) ? (() => { const f = r.pick(['#1c1c24', '#7a2f22', '#b99142', '#2c4a7c']); const q = r.chance(0.5); return [-1, 1].map((s) => q ? `<rect x="${100 + s * sep - 15}" y="${olhoY - 11}" width="30" height="23" rx="6" fill="#ffffff" fill-opacity=".22" stroke="${f}" stroke-width="3.6"/>` : `<circle cx="${100 + s * sep}" cy="${olhoY}" r="15" fill="#ffffff" fill-opacity=".22" stroke="${f}" stroke-width="3.4"/>`).join('') + fio(`M${100 - sep + 15},${olhoY - 1} Q100,${olhoY - 5} ${100 + sep - 15},${olhoY - 1} M${100 - sep - 15},${olhoY - 2} L${h.L - 2},${olhoY - 5} M${100 + sep + 15},${olhoY - 2} L${h.R + 2},${olhoY - 5}`, f, 3); })() : '';
  const faixa = !staff && est !== CARECA && r.chance(0.05) ? P(`M${h.L - 1},74 Q100,58 ${h.R + 1},74 L${h.R + 1},83 Q100,67 ${h.L - 1},83 Z`, r.pick(['#ffffff', '#1e1e28', '#e23b3b']), 2.8) : '';
  const brinco = !staff && r.chance(0.09) ? `<circle cx="${h.R + 5}" cy="118" r="3" fill="#ffe27a" stroke="${INK}" stroke-width="1.8"/>` : '';
  const oL = r.range(8, 14);
  const orelhas = [-1, 1].map((s) => P(`M${100 + s * (W - 3)},92 q${s * oL},-9 ${s * (oL + 1)},6 q${s * -1},16 ${s * -(oL + 1)},18 Z`, pele) + fio(`M${100 + s * (W + 3)},97 q${s * 5},1 ${s * 1},9`, sombra, 2.2)).join('');
  // pescoço e roupa
  const [c1, c2] = o.camisa ?? ['#2f6df0', '#ffffff']; const pes = r.range(19, 27); const gola = r.int(0, 2);
  const corpo = P(`M${100 - pes},150 L${100 - pes - 1},186 Q100,206 ${100 + pes + 1},186 L${100 + pes},150 Z`, pele) + `<path d="M${100 - pes + 2},${queixo - 4} Q100,${queixo + 22} ${100 + pes - 2},${queixo - 4} V${queixo - 14} H${100 - pes + 2} Z" fill="${sombra}"/>`
    + P(`M8,226 C12,196 46,190 ${100 - pes - 2},180 Q100,${gola === 1 ? 226 : 206} ${100 + pes + 2},180 C154,190 188,196 192,226 Z`, c1, 4)
    + (staff
      ? P(`M${100 - pes - 3},179 L${100 - pes - 9},192 L98,222 L100,206 Z`, c2, 3) + P(`M${100 + pes + 3},179 L${100 + pes + 9},192 L102,222 L100,206 Z`, c2, 3) + fio('M100,210 V226', INK, 3)
      : fio(`M${100 - pes - 2},181 Q100,${gola === 1 ? 227 : 207} ${100 + pes + 2},181`, INK, 9) + fio(`M${100 - pes - 2},181 Q100,${gola === 1 ? 227 : 207} ${100 + pes + 2},181`, c2, 4.5) + fio(`M34,199 L28,226 M166,199 L172,226`, c2, 5));
  const brilho = `<path d="M${h.L + 9},84 Q${h.L + 7},62 ${h.L + 24},52" fill="none" stroke="${luz}" stroke-width="5" stroke-linecap="round" opacity=".7"/>`;
  const lado = `<path d="M${100 + W - 1},88 C${100 + cb - 1},112 ${100 + mj + 2},${queixo - 22} ${100 + ql - 2},${queixo - 7} Q${100 + mj - 6},${queixo - 26} ${100 + W - 9},88 Z" fill="${sombra}" opacity=".55"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 224" role="img">${o.fundo ? `<rect width="200" height="224" fill="${o.fundo}"/>` : ''}${hair.tras ?? ''}${corpo}${orelhas}${brinco}${P(cab, pele, 4)}${lado}${brilho}${rubor}${sardas}${rugas}${barba}${pinta}${cicatriz}${boca}${nariz}${olho(-1)}${olho(1)}${sob}${risco}${hair.frente}${faixa}${oculos}</svg>`;
}
/** Traços principais do mesmo rosto, para o boneco 3D. Repete a ordem dos sorteios de `faceSvg`. */
export function tracos(seed: number, nat: string, idade: number): { pele: string; cabelo: string; estilo: 'careca' | 'baixo' | 'liso' | 'cheio' } {
  const r = new Rng(seed); const N = NACOES[nat] ?? NACOES.KOR; const w = <T,>(l: readonly T[], p: number[]) => r.weighted(l.map((x, i) => [x, p[i]] as const));
  const pele = w(PELES, N.pele); const tipo = w<TipoCabelo>(['liso', 'ondulado', 'cacheado', 'crespo'], N.cabelo); let cor: string = w(COR_CABELO, N.cor); const a = r.next(), b = r.next(); if (a < 0.08 && idade < 32) cor = TINTAS[Math.floor(b * TINTAS.length)]; cor = mix(cor, '#cfd0d6', clamp((idade - r.range(38, 62)) / 12, 0, 1) * 0.9);
  for (let i = 0; i < 5; i++) r.next(); const calvo = r.next(), est = r.next(); const p = idade > 48 ? 0.3 : idade > 34 ? 0.14 : 0.04;
  return { pele, cabelo: cor, estilo: calvo < p * 0.55 ? 'careca' : tipo === 'liso' ? (est < 0.35 ? 'baixo' : 'liso') : tipo === 'ondulado' ? 'liso' : est < 0.45 ? 'baixo' : 'cheio' };
}
