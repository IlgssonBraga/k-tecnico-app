import { CLUBES } from './clubs';
import { nomesMod } from '../core/names';
import { hash } from '../core/rng';

/** c camisa, m mangas, d cor do desenho, s calção, k meião, n número. */
export type Desenho3D = 'liso' | 'listras' | 'aros' | 'tres' | 'centro' | 'lados' | 'ombros';
export interface Kit { c: string; m: string; p: Desenho3D; d: string; s: string; k: string; n: string }
export interface KitsJogo { linha: Kit; gk: Kit }
const kit = (c: string, p: Desenho3D, d: string, s: string, k: string, n = '#ffffff', m = c): Kit => ({ c, p, d, s, k, n, m });
/**
 * Uniformes de casa e de fora, inspirados nos clubes reais de 2026 (sem marcas nem escudos reais).
 * A K League pede visitante quase branco: brilho de 85% ou mais e saturação de até 10%; por isso quase todos são claros.
 * `paju` não teve uniforme confirmado e usa as cores do clube no jogo.
 */
const B = '#fafafa';
export const KITS: Record<string, [Kit, Kit]> = {
  seul: [kit('#c70a1c', 'listras', '#17131a', '#17131a', '#c70a1c'), kit(B, 'listras', '#26242b', B, B, '#c70a1c')],
  daejeon: [kit('#007f5c', 'liso', '#950948', '#007854', '#950948', '#ffffff', '#950948'), kit('#f5f5f5', 'ombros', '#007854', '#f5f5f5', '#f5f5f5', '#950948')],
  ulsan: [kit('#1238cf', 'lados', '#f7c61a', '#1238cf', '#1238cf', '#f7c61a'), kit(B, 'lados', '#a9cdee', B, B, '#1238cf')],
  gangwon: [kit('#f4511e', 'lados', '#1a1a1a', '#141414', '#f4511e'), kit(B, 'ombros', '#1a1a1a', B, B, '#1a1a1a')],
  jeonju: [kit('#36a53c', 'ombros', '#0a3d22', '#0c1410', '#36a53c', '#ffe14a'), kit(B, 'ombros', '#36a53c', B, B, '#0a5a2e')],
  jeju: [kit('#ec6b22', 'lados', '#1c2a52', '#ec6b22', '#ec6b22'), kit(B, 'centro', '#f7c9a8', B, B, '#ec6b22')],
  anyang: [kit('#4b1d80', 'lados', '#c9a24a', '#171715', '#171715', '#f0cf7a'), kit(B, 'lados', '#4b1d80', B, B, '#4b1d80')],
  incheon: [kit('#1247c9', 'listras', '#101015', '#101015', '#101015'), kit(B, 'listras', '#d3def2', B, B, '#1247c9')],
  pohang: [kit('#d3141f', 'aros', '#121212', '#121212', '#121212'), kit(B, 'aros', '#e8c9cb', B, B, '#d3141f')],
  bucheon: [kit('#d0101f', 'aros', '#151515', '#151515', '#151515'), kit(B, 'centro', '#d0101f', B, B, '#151515')],
  gwangju: [kit('#f0b91c', 'ombros', '#7a1a20', '#641c20', '#f0b91c', '#641c20'), kit(B, 'ombros', '#f0b91c', B, B, '#641c20')],
  suwonasas: [kit('#0c44d8', 'lados', '#d31f32', '#0c44d8', '#0c44d8'), kit(B, 'lados', '#0c44d8', B, B, '#0c44d8')],
  suwonfort: [kit('#16275a', 'tres', '#c81d2b', '#162752', '#162752'), kit('#fbf6e2', 'tres', '#ead9a4', '#fbf6e2', '#fbf6e2', '#16275a')],
  daegu: [kit('#4fb3dc', 'lados', '#2d86bd', '#4fb3dc', '#4fb3dc'), kit(B, 'lados', '#f4b9cf', B, B, '#3a9fd0')],
  seulleste: [kit('#152355', 'ombros', '#c79a3b', '#152355', '#152355', '#e8c878'), kit('#dcebf7', 'ombros', '#152355', '#dcebf7', '#dcebf7', '#152355')],
  hwaseong: [kit('#ff5f1f', 'aros', '#f97c38', '#121212', '#ff5f1f'), kit(B, 'centro', '#ffd2ba', B, B, '#ff5f1f')],
  busan: [kit('#dc1420', 'liso', '#dc1420', '#dc1420', '#dc1420'), kit(B, 'ombros', '#dc1420', B, B, '#dc1420')],
  asan: [kit('#1d46ad', 'lados', '#f5c518', '#1d46ad', '#1d46ad', '#f5c518'), kit(B, 'lados', '#f5c518', B, B, '#1d46ad')],
  gimpo: [kit('#5fd12b', 'ombros', '#123a22', '#123a22', '#5fd12b', '#123a22'), kit(B, 'ombros', '#5fd12b', B, B, '#1f7a46')],
  seongnam: [kit('#101216', 'lados', '#d8b04a', '#101216', '#101216', '#e8c566'), kit(B, 'lados', '#101216', B, B, '#101216')],
  gyeongnam: [kit('#d5121f', 'tres', '#17171b', '#17171b', '#17171b'), kit(B, 'tres', '#e6cfd1', B, B, '#d5121f')],
  paju: [kit('#24408e', 'lados', '#5cc3c9', '#24408e', '#24408e'), kit(B, 'lados', '#5cc3c9', B, B, '#24408e')],
  cheonan: [kit('#74b7f2', 'centro', '#17375e', '#141c28', '#74b7f2', '#ffffff'), kit(B, 'centro', '#74b7f2', B, B, '#17375e')],
  cheongju: [kit('#101a5c', 'lados', '#c8322b', '#0e1451', '#0e1451'), kit(B, 'lados', '#101a5c', B, B, '#101a5c')],
  yongin: [kit('#bf1e2e', 'centro', '#5cc9de', '#bf1e2e', '#00a6c8'), kit(B, 'ombros', '#5cc9de', B, B, '#bf1e2e')],
  ansan: [kit('#1f8d96', 'ombros', '#14323b', '#1f8d96', '#1f8d96'), kit(B, 'lados', '#1f8d96', B, B, '#1f8d96')],
  jeonnam: [kit('#ffd401', 'ombros', '#121212', '#121212', '#ffd401', '#121212', '#121212'), kit(B, 'ombros', '#121212', B, B, '#121212', '#121212')],
  gimhae: [kit('#c40316', 'liso', '#1d1d1b', '#1d1d1b', '#c40316', '#ffffff', '#1d1d1b'), kit(B, 'ombros', '#c40316', B, B, '#c40316')],
  sangmu: [kit('#d9131f', 'ombros', '#17171b', '#141414', '#d9131f'), kit(B, 'ombros', '#d9131f', '#d9131f', B, '#d9131f')],
};
const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const distCor = (a: string, b: string) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
const luz = (c: string) => { const [r, g, b] = rgb(c); return (0.3 * r + 0.59 * g + 0.11 * b) / 255; };
/** Casa e fora de um clube. Cores trocadas por mod valem mais do que a tabela. */
export function kitsDe(id: string): [Kit, Kit] {
  const mod = nomesMod[id]?.cores; if (!mod && KITS[id]) return KITS[id]; const [c1, c2] = mod ?? CLUBES[id]?.cores ?? ['#345678', '#ffffff', '#ffffff']; const p = (['lados', 'ombros', 'centro', 'tres'] as const)[hash(id) % 4]; const cal = luz(c2) < 0.8 ? c2 : c1;
  return [kit(c1, p, c2, cal, c1, luz(c1) > 0.55 ? '#17171b' : '#ffffff'), kit(B, p, c1, B, B, luz(c1) > 0.75 ? '#17171b' : c1)];
}
/** Goleiros e árbitro usam a cor da lista mais distante de todas as outras em campo. */
function livre(l: string[], usadas: string[]) { return [...l].sort((a, b) => Math.min(...usadas.map((u) => distCor(b, u))) - Math.min(...usadas.map((u) => distCor(a, u))))[0]; }
const DE_GOL = ['#f7e01e', '#ff5fa8', '#ff7a1a', '#37d6c8', '#8d4bd8', '#46e05a', '#24262e']; const GRAMA = '#3a9a53';
const goleiro = (c: string): Kit => kit(c, 'ombros', luz(c) > 0.5 ? '#17171b' : '#ffffff', c, c, luz(c) > 0.5 ? '#17171b' : '#ffffff');
/** Mandante de casa, visitante de fora. Se as camisas se confundirem, o visitante usa a de casa ou uma escura. */
export function kitsDoJogo(h: string, a: string): { times: [KitsJogo, KitsJogo]; juiz: Kit } {
  const casa = kitsDe(h)[0], [ac, af] = kitsDe(a); const fora = distCor(casa.c, af.c) > 120 ? af : distCor(casa.c, ac.c) > 120 ? ac : kit('#1b1d2a', 'lados', '#ffffff', '#1b1d2a', '#1b1d2a');
  const g1 = livre(DE_GOL, [casa.c, casa.d, fora.c, GRAMA]), g2 = livre(DE_GOL, [casa.c, fora.c, fora.d, g1, GRAMA]); const j = livre(['#15161b', '#f7e01e', '#ff5fa8', '#37d6c8'], [casa.c, fora.c, g1, g2]);
  return { times: [{ linha: casa, gk: goleiro(g1) }, { linha: fora, gk: goleiro(g2) }], juiz: { ...goleiro(j), s: '#15161b', k: '#15161b' } };
}
