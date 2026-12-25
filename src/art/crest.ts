import type { Forma, Mascote, Padrao } from '../data/clubs';
import { lum, mix } from './face';

const FORMAS: Record<Forma, string> = {
  classico: 'M12,14 Q50,4 88,14 L88,58 Q88,96 50,114 Q12,96 12,58 Z',
  redondo: 'M50,12 A46.5,46.5 0 1,1 49.9,12 Z',
  suico: 'M10,18 Q22,20 30,8 Q50,16 70,8 Q78,20 90,18 Q94,42 88,66 Q80,100 50,114 Q20,100 12,66 Q6,42 10,18 Z',
  pontudo: 'M50,5 L90,20 L87,68 Q78,96 50,115 Q22,96 13,68 L10,20 Z',
  hexagono: 'M50,5 L94,31 L94,85 L50,113 L6,85 L6,31 Z',
  losango: 'M50,3 L95,59 L50,116 L5,59 Z',
  bandeira: 'M12,10 H88 V84 L50,114 L12,84 Z',
};
const pad = (p: Padrao, c: string): string => ({
  liso: '', listras: [22, 44, 66, 88].map((x) => `<rect x="${x - 11}" width="11" height="120" fill="${c}"/>`).join(''),
  faixa: `<path d="M-10,84 L110,14 V44 L-10,114 Z" fill="${c}"/>`, metade: `<rect x="50" width="60" height="120" fill="${c}"/>`,
  chevron: `<path d="M0,74 L50,100 L100,74 V120 H0 Z" fill="${c}"/>`, aro: '',
  raios: Array.from({ length: 12 }, (_, i) => `<path d="M50,58 L46,-20 L54,-20 Z" transform="rotate(${i * 30} 50 58)" fill="${c}"/>`).join(''),
}[p]);

/** Desenhos centrados em (50,50), em uma caixa de aprox. 60x60. a = cor clara, b = cor escura, k = traço. */
const ICONES: Record<Mascote, (a: string, b: string, k: string) => string> = {
  portal: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round"><path d="M24,72 H76 V54 H24 Z" fill="${a}"/><path d="M42,72 V64 a8,8 0 0,1 16,0 V72 Z" fill="${b}"/><path d="M16,54 Q26,50 30,43 H70 Q74,50 84,54 Z" fill="${b}"/><path d="M34,43 V36 H66 V43 Z" fill="${a}"/><path d="M25,36 Q36,32 40,24 H60 Q64,32 75,36 Z" fill="${b}"/></g>`,
  pipa: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round"><path d="M50,18 L74,44 L50,74 L26,44 Z" fill="${a}"/><path d="M50,18 V74 M26,44 H74" fill="none"/><circle cx="50" cy="45" r="8" fill="${b}"/><path d="M50,74 q8,5 0,10 q-8,5 0,9" fill="none"/></g>`,
  tigre: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><path d="M22,28 L36,32 Q50,24 64,32 L78,28 L76,52 Q72,76 50,82 Q28,76 24,52 Z" fill="${a}"/><path d="M50,28 V40 M42,30 L45,39 M58,30 L55,39 M25,50 L34,53 M75,50 L66,53 M28,62 L36,62 M72,62 L64,62" fill="none" stroke-width="3.4"/><path d="M34,48 L45,52 M66,48 L55,52" stroke-width="4"/><path d="M44,60 H56 L50,67 Z" fill="${b}"/><path d="M50,67 V71 M42,72 Q50,77 58,72" fill="none"/></g>`,
  urso: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><circle cx="30" cy="34" r="9" fill="${a}"/><circle cx="70" cy="34" r="9" fill="${a}"/><path d="M50,26 C76,26 80,48 76,60 C72,76 60,80 50,80 C40,80 28,76 24,60 C20,48 24,26 50,26 Z" fill="${a}"/><ellipse cx="50" cy="64" rx="14" ry="11" fill="${b}"/><path d="M34,46 L44,50 M66,46 L56,50" stroke-width="4"/><path d="M45,58 H55 L50,63 Z" fill="${k}"/></g>`,
  engrenagem: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round">${Array.from({ length: 8 }, (_, i) => `<rect x="44" y="20" width="12" height="14" rx="2" fill="${a}" transform="rotate(${i * 45} 50 50)"/>`).join('')}<circle cx="50" cy="50" r="22" fill="${a}"/><circle cx="50" cy="50" r="12" fill="${b}"/><path d="M50,42 l7,5 -3,8 h-8 l-3,-8 Z" fill="${a}"/></g>`,
  tangerina: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round"><circle cx="50" cy="55" r="25" fill="${a}"/><path d="M50,55 L50,33 M50,55 L70,46 M50,55 L63,73 M50,55 L37,73 M50,55 L30,46" fill="none" stroke-width="2.8"/><path d="M50,31 Q56,16 74,20 Q68,34 50,31 Z" fill="${b}"/></g>`,
  uva: (a, b, k) => `<g stroke="${k}" stroke-width="2.2">${[[34, 40], [50, 40], [66, 40], [42, 53], [58, 53], [50, 66], [35, 53], [65, 53], [43, 66], [57, 66], [50, 78]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="${a}"/>`).join('')}<path d="M50,32 Q48,22 54,17 M50,30 Q62,18 76,26 Q68,36 50,30 Z" fill="${b}" stroke-linejoin="round"/></g>`,
  farol: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round"><path d="M60,28 L88,18 V42 Z M40,28 L12,18 V42 Z" fill="${b}" stroke="none" opacity=".9"/><path d="M41,38 H59 L65,78 H35 Z" fill="${a}"/><path d="M39.5,50 H60.5 L62,60 H38 Z" fill="${b}"/><rect x="40" y="24" width="20" height="14" fill="${b}"/><path d="M36,24 L50,14 L64,24 Z" fill="${a}"/><path d="M20,80 q7,-6 15,0 t15,0 t15,0 t15,0" fill="none" stroke="${a}" stroke-width="4"/></g>`,
  lingote: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round"><path d="M50,16 q12,14 5,24 q10,-3 9,-13 q12,16 4,29 H32 q-8,-12 2,-22 q2,7 7,8 q-2,-15 9,-26 Z" fill="${b}"/><path d="M28,56 H72 L80,76 H20 Z" fill="${a}"/><path d="M33,62 H67" stroke-width="3"/></g>`,
  coruja: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round"><path d="M26,24 L38,30 H62 L74,24 Q80,56 70,72 Q60,82 50,82 Q40,82 30,72 Q20,56 26,24 Z" fill="${a}"/><circle cx="39" cy="44" r="11" fill="#fff"/><circle cx="61" cy="44" r="11" fill="#fff"/><circle cx="40" cy="44" r="5" fill="${k}"/><circle cx="60" cy="44" r="5" fill="${k}"/><path d="M45,53 H55 L50,63 Z" fill="${b}"/><path d="M38,68 q4,4 8,0 q4,4 8,0 q4,4 8,0" fill="none"/></g>`,
  sol: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round">${Array.from({ length: 12 }, (_, i) => `<path d="M43,30 L50,14 L57,30 Z" fill="${i % 2 ? a : b}" transform="rotate(${i * 30} 50 50)"/>`).join('')}<circle cx="50" cy="50" r="19" fill="${a}"/><path d="M42,47 v2 M58,47 v2" stroke-width="4" stroke-linecap="round"/><path d="M41,55 Q50,63 59,55" fill="none" stroke-linecap="round"/></g>`,
  asas: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round">${[1, -1].map((s) => `<g transform="translate(50 0) scale(${s} 1)"><path d="M4,46 Q14,22 38,20 Q36,30 30,34 Q36,34 36,36 Q32,46 25,47 Q31,49 30,51 Q22,62 4,62 Z" fill="${a}"/><path d="M10,46 Q18,36 28,34 M10,54 Q18,48 24,47" fill="none"/></g>`).join('')}<path d="M50,36 L59,48 L54,80 H46 L41,48 Z" fill="${b}"/></g>`,
  fortaleza: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round"><path d="M22,76 V38 H30 V44 H37 V38 H45 V44 H55 V38 H63 V44 H70 V38 H78 V76 Z" fill="${a}"/><path d="M42,76 V64 a8,8 0 0,1 16,0 V76 Z" fill="${b}"/><path d="M22,54 H42 M58,54 H78 M22,65 H40 M60,65 H78" fill="none" stroke-width="1.8"/><path d="M50,44 V20 L66,26 L50,32" fill="${b}"/></g>`,
  nuvem: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round"><circle cx="62" cy="36" r="14" fill="${b}"/><path d="M28,66 a13,13 0 0,1 2,-26 a17,17 0 0,1 32,1 a12.5,12.5 0 0,1 8,25 Z" fill="${a}"/><path d="M36,74 l-4,8 M50,74 l-4,8 M64,74 l-4,8" fill="none" stroke="${a}" stroke-width="4" stroke-linecap="round"/></g>`,
  leopardo: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><path d="M24,24 L38,34 H62 L76,24 L78,54 L64,78 H36 L22,54 Z" fill="${a}"/><path d="M32,50 L45,55 L34,57 Z M68,50 L55,55 L66,57 Z" fill="${b}"/><path d="M43,64 H57 L50,71 Z" fill="${b}"/>${[[40, 40], [60, 40], [50, 37], [50, 47], [30, 62], [70, 62]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${k}" stroke="none"/>`).join('')}</g>`,
  lua: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round"><path d="M58,18 A32,32 0 1,0 80,66 A26,26 0 0,1 58,18 Z" fill="${a}"/><path d="M68,30 l3,7 7,1 -5,5 1,7 -6,-4 -6,4 1,-7 -5,-5 7,-1 Z" fill="${b}"/></g>`,
  ponte: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round"><path d="M14,62 Q22,58 33,26 Q50,58 67,26 Q78,58 86,62" fill="none" stroke="${a}" stroke-width="4"/><path d="M30,22 H36 V76 H30 Z M64,22 H70 V76 H64 Z" fill="${a}"/><path d="M12,60 H88 V67 H12 Z" fill="${b}"/><path d="M42,42 V60 M50,46 V60 M58,42 V60" stroke="${a}"/><path d="M16,80 q8,-6 17,0 t17,0 t17,0 t17,0" fill="none" stroke="${a}" stroke-width="4"/></g>`,
  capacete: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round"><path d="M50,12 q6,8 0,14 q-6,-6 0,-14 Z" fill="${b}"/><path d="M26,54 Q26,26 50,26 Q74,26 74,54 Z" fill="${a}"/><path d="M50,26 V54" /><path d="M20,54 H80 V62 H20 Z" fill="${b}"/><path d="M26,62 L22,80 Q34,80 38,62 Z M74,62 L78,80 Q66,80 62,62 Z" fill="${a}"/><circle cx="50" cy="44" r="6" fill="${b}"/></g>`,
  pinheiro: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round"><path d="M46,68 H54 V84 H46 Z" fill="${b}"/><path d="M50,14 L64,34 H57 L70,51 H61 L76,70 H24 L39,51 H30 L43,34 H36 Z" fill="${a}"/></g>`,
  pega: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round"><path d="M22,38 L36,34 Q40,24 52,26 Q62,28 62,42 L86,76 L58,66 Q40,72 36,52 Z" fill="${b}"/><path d="M42,52 Q50,42 66,54 Q58,66 46,62 Z" fill="${a}"/><circle cx="46" cy="35" r="2.6" fill="#fff" stroke="none"/><path d="M46,68 V80 M56,68 V80" /></g>`,
  rosa: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round"><path d="M50,60 V88 M50,78 Q62,64 74,72 Q66,84 50,80" fill="${b}"/>${Array.from({ length: 5 }, (_, i) => `<ellipse cx="50" cy="27" rx="13" ry="14" fill="${a}" transform="rotate(${i * 72} 50 42)"/>`).join('')}<circle cx="50" cy="42" r="10" fill="${b}"/><path d="M45,42 q5,-6 9,0 q-3,6 -8,2" fill="none"/></g>`,
  pomba: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round"><path d="M16,40 L28,38 Q34,30 42,38 Q50,16 72,14 Q74,32 62,44 L84,58 Q66,66 54,64 Q34,66 28,46 Z" fill="${a}"/><circle cx="32" cy="41" r="2.2" fill="${k}" stroke="none"/><path d="M20,42 Q14,54 20,64" fill="none" stroke="${b}" stroke-width="4"/><path d="M18,50 l-7,-1 M18,56 l-6,4 M19,54 l7,2" stroke="${b}" stroke-width="4" stroke-linecap="round"/></g>`,
  salgueiro: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><path d="M46,46 L42,84 H58 L54,46 Z" fill="${b}"/><path d="M20,44 Q24,18 50,18 Q76,18 80,44 L80,66 Q74,68 73,56 Q70,72 64,66 L63,52 Q58,60 54,50 Q50,56 46,50 Q42,60 37,52 L36,66 Q30,72 27,56 Q26,68 20,66 Z" fill="${a}"/></g>`,
  livro: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round"><path d="M50,36 Q34,26 18,32 V72 Q34,66 50,76 Q66,66 82,72 V32 Q66,26 50,36 Z" fill="${a}"/><path d="M50,36 V76 M26,42 Q34,40 43,45 M26,52 Q34,50 43,55 M57,45 Q66,40 74,42 M57,55 Q66,50 74,52" fill="none"/><path d="M50,12 l3,7 7,0 -5,5 2,7 -7,-4 -7,4 2,-7 -5,-5 7,0 Z" fill="${b}"/></g>`,
  dragao: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><path d="M30,30 L20,14 L42,24 Z M58,22 L70,8 L70,28 Z" fill="${b}"/><path d="M26,42 Q28,24 50,22 Q72,22 76,40 L86,56 Q86,66 74,66 L52,64 Q56,72 68,74 Q54,86 38,78 Q24,68 26,42 Z" fill="${a}"/><path d="M48,40 L60,44 L50,48 Z" fill="${b}"/><circle cx="78" cy="55" r="2" fill="${k}" stroke="none"/><path d="M58,65 l3,5 3,-5 M68,66 l3,5 3,-5" fill="#fff"/><path d="M30,60 q8,2 10,10" fill="none"/></g>`,
  lobo: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><path d="M22,16 L38,32 H62 L78,16 L78,48 L66,58 L56,82 H44 L34,58 L22,48 Z" fill="${a}"/><path d="M34,58 L44,54 L50,64 L56,54 L66,58 L56,82 H44 Z" fill="${b}"/><path d="M32,44 L44,49 M68,44 L56,49" stroke-width="4.4"/><path d="M45,74 H55 L50,80 Z" fill="${k}"/></g>`,
  dracorio: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><path d="M50,82 Q20,78 24,56 Q28,40 46,46 Q60,50 56,58 Q50,64 44,58 M46,46" fill="none" stroke="${k}" stroke-width="13"/><path d="M50,82 Q20,78 24,56 Q28,40 46,46 Q60,50 56,58 Q50,64 44,58" fill="none" stroke="${a}" stroke-width="8"/><path d="M50,82 Q80,78 78,52 Q76,34 62,32" fill="none" stroke="${k}" stroke-width="13"/><path d="M50,82 Q80,78 78,52 Q76,34 62,32" fill="none" stroke="${a}" stroke-width="8"/><path d="M66,22 L54,12 L52,22 L34,30 Q34,38 46,38 L64,42 Q72,34 66,22 Z" fill="${a}"/><circle cx="54" cy="28" r="2.6" fill="${b}"/></g>`,
  coroa: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round"><path d="M22,70 L16,34 L34,48 L50,22 L66,48 L84,34 L78,70 Z" fill="${a}"/><path d="M22,70 H78 V80 H22 Z" fill="${b}"/>${[[16, 32], [50, 20], [84, 32]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${b}"/>`).join('')}<circle cx="50" cy="58" r="5" fill="${b}"/></g>`,
  estrela: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round"><path d="M50,14 L59,39 L86,40 L65,56 L72,82 L50,67 L28,82 L35,56 L14,40 L41,39 Z" fill="${a}"/><circle cx="50" cy="51" r="9" fill="${b}"/></g>`,
  onda: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round"><path d="M14,72 Q16,30 50,24 Q74,22 80,44 Q66,34 58,44 Q50,58 86,72 Z" fill="${a}"/><path d="M14,72 H86 V80 H14 Z" fill="${b}"/></g>`,
  montanha: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round"><path d="M12,76 L38,28 L52,52 L62,38 L88,76 Z" fill="${a}"/><path d="M38,28 L29,45 L36,42 L41,48 L46,42 Z" fill="${b}"/></g>`,
  baleia: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round"><path d="M16,52 Q22,34 46,36 Q68,38 72,52 L78,42 L90,40 L84,54 Q80,72 52,74 Q20,74 16,52 Z" fill="${a}"/><circle cx="28" cy="52" r="2.6" fill="${k}" stroke="none"/><path d="M20,60 Q36,68 56,64" fill="none"/><path d="M40,34 q-2,-12 -12,-12 M40,34 q2,-12 12,-12" fill="none" stroke="${b}" stroke-width="4" stroke-linecap="round"/></g>`,
  cha: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round"><path d="M50,82 Q48,56 50,40" fill="none"/><path d="M50,46 Q34,38 50,12 Q66,38 50,46 Z" fill="${a}"/><path d="M50,66 Q26,66 18,40 Q44,40 50,66 Z" fill="${a}"/><path d="M50,66 Q74,66 82,40 Q56,40 50,66 Z" fill="${b}"/></g>`,
  raposa: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round"><path d="M18,18 L38,34 H62 L82,18 L78,50 L50,80 L22,50 Z" fill="${a}"/><path d="M22,50 L42,54 L50,80 Z M78,50 L58,54 L50,80 Z" fill="#fff"/><path d="M36,46 l6,3 M64,46 l-6,3" stroke-width="4.5" stroke-linecap="round"/><circle cx="50" cy="77" r="4" fill="${b}"/></g>`,
  trem: (a, b, k) => `<g stroke="${k}" stroke-width="2.4" stroke-linejoin="round"><path d="M32,18 H68 Q76,18 76,30 V60 Q76,70 66,70 H34 Q24,70 24,60 V30 Q24,18 32,18 Z" fill="${a}"/><path d="M30,28 H70 V46 H30 Z" fill="${b}"/><circle cx="34" cy="58" r="4" fill="#fff"/><circle cx="66" cy="58" r="4" fill="#fff"/><path d="M36,70 L28,84 M64,70 L72,84 M31,78 H69" stroke-width="4"/></g>`,
};

export interface CrestSpec { id: string; sigla: string; cores: [string, string, string]; forma: Forma; padrao: Padrao; mascote: Mascote }
export const escXml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function crestSvg(c: CrestSpec): string {
  const [c1, c2, c3] = c.cores; const id = `cr-${c.id}`;
  const claro = [c3, '#ffffff'].find((x) => lum(x) > 0.55) ?? '#ffffff';
  const k = '#16131c'; const f = FORMAS[c.forma];
  // cor de apoio do desenho: a que mais contrasta com o claro
  const apoio = [c2, c1, mix(c1, '#000000', 0.45)].find((x) => Math.abs(lum(x) - lum(claro)) > 0.3) ?? k;
  const fita = lum(c2) > 0.6 ? c2 : claro;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120" role="img"><defs><clipPath id="${id}"><path d="${f}"/></clipPath></defs>`
    + `<path d="${f}" fill="${k}" stroke="${k}" stroke-width="7" stroke-linejoin="round"/><path d="${f}" fill="none" stroke="#fff" stroke-width="3.6" stroke-linejoin="round"/>`
    + `<g clip-path="url(#${id})"><rect width="100" height="120" fill="${c1}"/>${pad(c.padrao, c2)}${c.padrao === 'aro' ? `<path d="${f}" fill="none" stroke="${c2}" stroke-width="18"/>` : ''}<path d="M0,0 H100 V34 Q50,54 0,40 Z" fill="#fff" opacity=".12"/></g>`
    + `<path d="${f}" fill="none" stroke="${k}" stroke-width="2.4" stroke-linejoin="round"/>`
    + `<g transform="translate(50 47) scale(.84) translate(-50 -50)">${ICONES[c.mascote](claro, apoio, k)}</g>`
    + `<path d="M18,84 H82 L77,92 L82,100 H18 L23,92 Z" fill="${fita}" stroke="${k}" stroke-width="2.4" stroke-linejoin="round"/><text x="50" y="97" text-anchor="middle" font-family="'Archivo Variable',Arial,sans-serif" font-weight="900" font-size="14" letter-spacing=".5" fill="${k}">${escXml(c.sigla)}</text></svg>`;
}

/** Emblema original da liga: um K em movimento chutando a bola. */
export type Torneio = 'k1' | 'k2' | 'copa' | 'jovem';
export function leagueSvg(div: Torneio): string {
  if (div === 'copa') return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" role="img"><circle cx="60" cy="60" r="56" fill="#00594f"/><circle cx="60" cy="60" r="49" fill="none" stroke="#f2c14e" stroke-width="3"/><path d="M40,24 H80 V42 C80,60 71,68 65,71 V80 H76 V88 H44 V80 H55 V71 C49,68 40,60 40,42 Z" fill="#f2c14e"/><path d="M40,30 H28 C28,46 34,54 44,56 M80,30 H92 C92,46 86,54 76,56" fill="none" stroke="#f2c14e" stroke-width="5"/><path d="M60,33 L63.5,41 L72,41.7 L65.5,47.3 L67.5,55.6 L60,51.2 L52.5,55.6 L54.5,47.3 L48,41.7 L56.5,41 Z" fill="#00594f"/><text x="60" y="102" text-anchor="middle" font-family="'Archivo Variable',Arial,sans-serif" font-weight="900" font-size="13" fill="#fff">COPA</text></svg>`;
  const [a, b, c] = div === 'k1' ? ['#0b2a6b', '#e4002b', '#ffffff'] : div === 'k2' ? ['#0d5c63', '#ff7a1a', '#ffffff'] : ['#5b21b6', '#22c55e', '#ffffff'];
  const n = div === 'k1' ? 'LIGA 1' : div === 'k2' ? 'LIGA 2' : 'SUB-18';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" role="img"><path d="M60,4 C92,4 116,24 116,56 C116,88 92,116 60,116 C28,116 4,88 4,56 C4,24 28,4 60,4 Z" fill="${a}"/>`
    + `<path d="M8,74 Q44,60 114,26 Q118,44 114,62 Q66,74 18,94 Q10,86 8,74 Z" fill="${b}" opacity=".95"/>`
    + `<g fill="${c}"><path d="M35,22 H52 L44,92 H27 Z"/><path d="M50,55 L80,24 H101 L66,58 Z"/><path d="M56,56 L70,50 Q80,66 88,86 L70,92 Q66,72 56,56 Z"/></g>`
    + `<g transform="translate(97 84)"><circle r="15" fill="${c}" stroke="${a}" stroke-width="3"/><path d="M0,-6 L5.7,-1.8 L3.5,4.8 H-3.5 L-5.7,-1.8 Z" fill="${a}"/><path d="M0,-6 V-13 M5.7,-1.8 L12,-5 M3.5,4.8 L8,11 M-3.5,4.8 L-8,11 M-5.7,-1.8 L-12,-5" stroke="${a}" stroke-width="2.4"/></g>`
    + `<text x="58" y="109" text-anchor="middle" font-family="'Archivo Variable',Arial,sans-serif" font-weight="900" font-size="13" fill="${c}">${n}</text></svg>`;
}
export const flagSvg = (b: string[], dir: 'h' | 'v' | 'esp', nat: string): string => {
  const R = (x: number, y: number, w: number, h: number, f: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
  let s: string;
  if (dir === 'h') s = b.map((c, i) => R(0, i * 7, 30, 7, c)).join('');
  else if (dir === 'v') s = nat === 'POR' ? R(0, 0, 12, 21, b[0]) + R(12, 0, 18, 21, b[1]) + '<circle cx="12" cy="10.5" r="4" fill="#ffd700"/>' : b.map((c, i) => R(i * 10, 0, 10, 21, c)).join('');
  else s = ({
    KOR: R(0, 0, 30, 21, '#fff') + '<path d="M10,10.5 a5,5 0 0,1 10,0 a2.5,2.5 0 0,1 -5,0 a2.5,2.5 0 0,0 -5,0" fill="#cd2e3a"/><path d="M10,10.5 a5,5 0 0,0 10,0 a2.5,2.5 0 0,1 -5,0 a2.5,2.5 0 0,0 -5,0" fill="#0047a0"/><path d="M4,5 l3,-2 M23,3 l3,2 M4,16 l3,2 M23,18 l3,-2" stroke="#111" stroke-width="2"/>',
    BRA: R(0, 0, 30, 21, b[0]) + `<path d="M15,2.5 L27.5,10.5 L15,18.5 L2.5,10.5 Z" fill="${b[1]}"/><circle cx="15" cy="10.5" r="4.4" fill="${b[2]}"/>`,
    JPN: R(0, 0, 30, 21, '#fff') + `<circle cx="15" cy="10.5" r="6" fill="${b[1]}"/>`,
    BIH: R(0, 0, 30, 21, b[0]) + `<path d="M9,0 H26 V21 Z" fill="${b[1]}"/>`,
    MNE: R(0, 0, 30, 21, b[1]) + R(2, 2, 26, 17, b[0]) + `<path d="M15,5 l5,5 -5,7 -5,-7 Z" fill="${b[1]}"/>`,
    AUS: R(0, 0, 30, 21, b[0]) + '<path d="M0,0 L14,10 M14,0 L0,10" stroke="#fff" stroke-width="2"/><path d="M7,0 V10 M0,5 H14" stroke="#fff" stroke-width="3.6"/><path d="M7,0 V10 M0,5 H14" stroke="#cf142b" stroke-width="2"/><circle cx="7" cy="16" r="2" fill="#fff"/><circle cx="22" cy="5" r="1.4" fill="#fff"/><circle cx="22" cy="16" r="1.4" fill="#fff"/><circle cx="26" cy="9" r="1.2" fill="#fff"/>',
    SWE: R(0, 0, 30, 21, b[0]) + R(9, 0, 4, 21, b[1]) + R(0, 8.5, 30, 4, b[1]),
  } as Record<string, string>)[nat] ?? R(0, 0, 30, 21, b[0]);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 21">${s}</svg>`;
};
