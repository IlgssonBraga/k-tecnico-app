/** Como os técnicos da IA montam o time: estilo próprio, formação que serve ao elenco e plano para cada adversário. */
import type { ClubState, Fixture, Game, Player, Tactics } from './types';
import { clamp, hash } from './rng';
import { NOMES_FORM, FORMACOES } from '../data/formations';
import { elenco, escalar, forcaTime } from './lineup';
import { focoCopa } from './foco';
import { ovr, ovrEm } from './players';

/** Preferências do técnico: mudam quando ele é trocado. */
export function estilo(c: ClubState): Pick<Tactics, 'press' | 'linha' | 'ritmo' | 'larg'> { const h = hash(`estilo-${c.id}-${c.tecnico?.nome ?? ''}`); const n = (k: number) => 2 + ((h >>> k) % 3); return { press: n(2), linha: n(7), ritmo: n(12), larg: n(17) }; }
/** Escalação e estilo que o clube usaria neste jogo. Não muda nada no save: serve para jogar e para espiar o adversário. */
export function taticaPrevista(g: Game, id: string, rival: string | null, f?: Fixture | null, els?: Record<string, Player[]>): Tactics {
  const c = g.clubes[id]; let l = els?.[id] ?? elenco(g, id); const e = estilo(c); const d = rival && g.clubes[rival] ? forcaTime(g, id, l) - forcaTime(g, rival, els?.[rival]) + (f ? (f.h === id ? 1.2 : -1.2) : 0) : 0;
  // quem não tem a Copa como foco poupa os quatro melhores nas primeiras fases
  if (f?.lg === 'copa' && f.rod < 6 && !focoCopa(c.foco) && l.length > 22) { const top = new Set(l.filter((p) => p.pos !== 'GOL').sort((a, b) => ovr(b) - ovr(a)).slice(0, 4)); l = l.filter((p) => !top.has(p)); }
  const plano = d < -6 ? { ment: 2, linha: Math.min(e.linha, 2), ritmo: Math.max(e.ritmo, 4), press: Math.min(e.press, 3) } : d > 6 ? { ment: 4, linha: Math.max(e.linha, 3), press: clamp(e.press + 1, 3, 4) } : { ment: 3 };
  return escalar(g, l, { ...c.tat, ...e, ...plano, pos: null, func: Array(11).fill(0) });
}
/** Troca a formação só quando outra aproveita claramente melhor o elenco. */
export function reverFormacao(g: Game, id: string) {
  const c = g.clubes[id], l = elenco(g, id); if (l.length < 14) return; const P = new Map(l.map((p) => [p.id, p])); const soma = (form: string) => { const t = escalar(g, l, { ...c.tat, form }); return t.xi.reduce((s, x, i) => s + (P.has(x) ? ovrEm(P.get(x)!, FORMACOES[form][i].pos) : 30), 0); };
  let bf = c.tat.form, bv = soma(bf) + 9; for (const f of NOMES_FORM) { if (f === c.tat.form) continue; const v = soma(f); if (v > bv) { bv = v; bf = f; } } c.tat.form = bf;
}
