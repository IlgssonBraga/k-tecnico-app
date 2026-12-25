/** Datas de nascimento e idade real, contada pelo dia em que o jogo está. */
import type { Game } from './types';
import { Rng, clamp, hash } from './rng';

export interface Nascido { ano: number; face: number; dn?: string }
/** Bases do futebol revelam mais gente nascida no começo do ano: peso por mês, de janeiro a dezembro. */
const MESES = [13, 12, 11.5, 9.5, 9, 8.5, 7.5, 7, 6.5, 5.5, 5, 5];
export const bissexto = (a: number) => (a % 4 === 0 && a % 100 !== 0) || a % 400 === 0;
export const diasNoMes = (a: number, m: number) => (m === 2 ? (bissexto(a) ? 29 : 28) : [4, 6, 9, 11].includes(m) ? 30 : 31);
const dois = (n: number) => String(n).padStart(2, '0');
const memo = new Map<number, string>();
/** Mês e dia (MM-DD). Quem não tem data no mod recebe uma fixa, tirada da própria ficha: vale também para saves antigos. */
export function diaNasc(p: Nascido): string {
  if (p.dn) return p.dn; const k = p.face * 4 + (p.ano % 4); let d = memo.get(k); if (d) return d;
  const r = new Rng(hash(`nasc-${p.face}`)); const m = r.weighted(MESES.map((w, i) => [i + 1, w] as const)); d = `${dois(m)}-${dois(r.int(1, diasNoMes(p.ano, m)))}`; if (memo.size > 9000) memo.clear(); memo.set(k, d); return d;
}
export const nascimento = (p: Nascido) => `${p.ano}-${diaNasc(p)}`;
/** Anos completos em `data` (AAAA-MM-DD). Quem nasceu em 29/02 faz anos em 01/03 nos anos comuns. */
export const idade = (p: Nascido, data: string) => +data.slice(0, 4) - p.ano - (data.slice(5) < diaNasc(p) ? 1 : 0);
/** Idade com fração, para valores de mercado sem degrau no aniversário. */
export const idadeExata = (p: Nascido, data: string) => { const d = diaNasc(p); return +data.slice(0, 4) - p.ano + (+data.slice(5, 7) - +d.slice(0, 2)) / 12 + (+data.slice(8) - +d.slice(3)) / 365; };
export const hoje = (g: Pick<Game, 'ano' | 'turno' | 'turnos'>) => g.turnos[clamp(g.turno, 0, g.turnos.length - 1)]?.data ?? `${g.ano}-01-01`;
export const idadeDe = (g: Pick<Game, 'ano' | 'turno' | 'turnos'>, p: Nascido) => idade(p, hoje(g));
/** Fez anos depois de `de` e até `ate`. */
export const fezAnos = (p: Nascido, de: string, ate: string) => idade(p, ate) > idade(p, de);
export const dataLonga = (p: Nascido) => { const d = diaNasc(p); return `${d.slice(3)}/${d.slice(0, 2)}/${p.ano}`; };
/** Lê AAAA-MM-DD, AAAA/MM/DD, DD/MM/AAAA, DD-MM-AAAA ou só AAAA. Devolve null se a data não existir. */
export function lerNascimento(s: string): { ano: number; dn?: string } | null {
  const t = s.trim(); let m = t.match(/^(\d{4})$/); if (m) return { ano: +m[1] };
  let a: number, me: number, d: number; if ((m = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/))) [a, me, d] = [+m[1], +m[2], +m[3]]; else if ((m = t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/))) [d, me, a] = [+m[1], +m[2], +m[3]]; else return null;
  return me >= 1 && me <= 12 && d >= 1 && d <= diasNoMes(a, me) ? { ano: a, dn: `${dois(me)}-${dois(d)}` } : null;
}
