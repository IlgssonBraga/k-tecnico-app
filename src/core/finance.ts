import type { ClubState, Game, WorkKind } from './types';
import { Rng, clamp } from './rng';
import { CLUBES } from '../data/clubs';
import { garotos } from './lineup';
import { posicao } from './standings';
import { won } from './fmt';

export function lancar(c: ClubState, k: string, v: number) { v = Math.round(v); c.caixa += v; c.caixaAno[k] = (c.caixaAno[k] ?? 0) + v; }
export const SAL_BASE = 5e6;
/** Salários do ano, já com a divisão dos emprestados. */
export const folha = (g: Game, id: string) => Object.values(g.jogadores).reduce((s, p) => s + (p.base ? 0 : p.clube === id ? p.sal * (p.emp ? p.emp.pct : 1) : p.emp?.dono === id ? p.sal * (1 - p.emp.pct) : 0), 0) + garotos(g, id).length * SAL_BASE;

/** Salários da comissão técnica no ano. */
export const custoComissao = (c: ClubState) => c.comissao.reduce((s, x) => s + x.sal, 0);
/** Orçamento de salários usado: elenco, garotos e comissão técnica. */
export const folhaTotal = (g: Game, id: string) => folha(g, id) + custoComissao(g.clubes[id]);

export const COTA_TV = { k1: 3.2e9, k2: 1.3e9 };
/** Aporte anual da empresa ou da prefeitura dona do clube: grande parte da receita na Coreia. */
export const aporte = (c: ClubState) => Math.round((c.lg === 'k1' ? 3.2e9 : 1.8e9) * Math.exp((c.rep - 60) / 20));

export const OBRAS: Record<WorkKind, { nome: string; desc: string; turnos: (n: number) => number; custo: (n: number) => number }> = {
  cap: { nome: 'Ampliar arquibancada', desc: '+2.000 lugares', turnos: () => 14, custo: () => 3.2e9 },
  gramado: { nome: 'Gramado', desc: 'Passes mais precisos em casa', turnos: (n) => 3 + n, custo: (n) => 0.25e9 * n * n + 0.2e9 },
  conforto: { nome: 'Conforto', desc: 'Atrai público e aceita ingresso mais caro', turnos: (n) => 5 + n, custo: (n) => 0.4e9 * n * n + 0.3e9 },
  loja: { nome: 'Loja e alimentação', desc: 'Mais receita por torcedor', turnos: (n) => 4 + n, custo: (n) => 0.3e9 * n * n + 0.2e9 },
  luz: { nome: 'Iluminação e telão', desc: 'Atrai público e valoriza as placas', turnos: (n) => 3 + n, custo: (n) => 0.28e9 * n * n + 0.2e9 },
  base: { nome: 'Academia da base', desc: 'Garotos melhores todo ano', turnos: (n) => 7 + n, custo: (n) => 0.55e9 * n * n + 0.4e9 },
};
export const nivelObra = (c: ClubState, t: WorkKind) => (t === 'base' ? c.academia : t === 'cap' ? 1 : c.est[t]);
export function iniciarObra(c: ClubState, t: WorkKind): string | null {
  if (c.est.obra) return 'Já existe uma obra em andamento.'; const n = nivelObra(c, t);
  if (t !== 'cap' && n >= 5) return 'Nível máximo atingido.'; if (t === 'cap' && c.est.cap >= 80000) return 'O estádio já está no tamanho máximo.';
  const custo = OBRAS[t].custo(n); if (c.caixa < custo) return 'Dinheiro em caixa insuficiente.';
  lancar(c, 'Obras', -custo); const tt = OBRAS[t].turnos(n); c.est.obra = { tipo: t, resta: tt, total: tt }; return null;
}
export function avancarObra(c: ClubState): WorkKind | null {
  const o = c.est.obra; if (!o) return null; if (--o.resta > 0) return null;
  if (o.tipo === 'cap') c.est.cap += 2000; else if (o.tipo === 'base') c.academia++; else c.est[o.tipo]++;
  c.est.obra = null; return o.tipo;
}

export const precoJusto = (c: ClubState) => (c.lg === 'k1' ? 15000 : 11000) * (0.82 + c.est.conforto * 0.07) * (0.7 + c.rep / 200);
export function publicoDe(r: Rng, c: ClubState, rival: ClubState): number {
  const forma = c.forma.slice(-5).reduce((s, x) => s + (x === 'V' ? 1 : x === 'D' ? -0.8 : 0), 0); const classico = CLUBES[c.id].rival === rival.id ? 1.35 : 1;
  const demanda = Math.pow(c.torcida / 100, 1.9) * 30000 * (c.lg === 'k1' ? 1 : 0.6) * (1 + forma * 0.045) * (0.86 + c.est.conforto * 0.045 + c.est.luz * 0.02) * classico * (0.85 + rival.torcida / 400);
  const elast = Math.exp(-1.15 * (c.est.preco / precoJusto(c) - 1)); return Math.round(clamp(demanda * elast * r.range(0.88, 1.12), 300, c.est.cap));
}
export function rendaJogo(c: ClubState, pub: number) { lancar(c, 'Bilheteria', pub * c.est.preco * 0.85); lancar(c, 'Loja e bares', pub * (2200 + c.est.loja * 1500)); }

/** Folha de todos os clubes em uma só passada. */
export function folhas(g: Game): Record<string, number> {
  const o: Record<string, number> = {}; const s = (id: string, v: number) => { o[id] = (o[id] ?? 0) + v; };
  for (const p of Object.values(g.jogadores)) if (p.clube) { if (p.base) s(p.clube, SAL_BASE); else { s(p.clube, p.sal * (p.emp ? p.emp.pct : 1)); if (p.emp) s(p.emp.dono, p.sal * (1 - p.emp.pct)); } } return o;
}
export function financasTurno(g: Game, id: string, sal: number) {
  const c = g.clubes[id]; const f = 1 / g.turnos.length;
  lancar(c, 'Aporte do dono', aporte(c) * f); lancar(c, 'Direitos de TV', COTA_TV[c.lg] * f);
  for (const p of c.patro) lancar(c, 'Patrocínios', p.anual * f * (p.slot === 'placas' ? 0.9 + c.est.luz * 0.05 : 1));
  lancar(c, 'Salários', -sal * f); lancar(c, 'Comissão técnica', -custoComissao(c) * f);
  lancar(c, 'Manutenção', -manutencao(c) * f);
}
/** Receita prevista do ano, sem vendas nem bônus. */
export const receitaPrevista = (c: ClubState) => { const d = Math.min(c.est.cap, Math.pow(c.torcida / 100, 1.9) * 30000 * (c.lg === 'k1' ? 1 : 0.6) * (0.86 + c.est.conforto * 0.045 + c.est.luz * 0.02)); return aporte(c) + COTA_TV[c.lg] + c.patro.reduce((s, p) => s + p.anual, 0) + d * 20 * (precoJusto(c) * 0.85 + 2200 + c.est.loja * 1500) + premioPos(c.lg, c.lg === 'k1' ? 8 : 9); };
const manutencao = (c: ClubState) => 0.35e9 + c.est.cap * 11000 + (c.est.gramado + c.est.conforto + c.est.loja + c.est.luz + c.academia) * 0.045e9;
/** Início do ano ou da passagem do técnico: a diretoria fixa o teto, sempre com uma folga sobre a folha atual. */
export function definirTeto(g: Game, id: string) { const c = g.clubes[id]; c.teto = Math.round(Math.max((receitaPrevista(c) - manutencao(c)) * 0.9, folhaTotal(g, id) * 1.06) / 1e7) * 1e7; }
export const definirTetos = (g: Game) => { for (const id of [...g.ligas.k1, ...g.ligas.k2]) definirTeto(g, id); };
/** Teto anual de salários. Dinheiro em caixa aumenta a margem. */
export const tetoFolha = (g: Game, id: string) => { const c = g.clubes[id]; return (c.teto ?? Math.max((receitaPrevista(c) - manutencao(c)) * 0.9, 0)) + Math.max(0, c.caixa) * 0.12; };
/** Mensagem de recusa se `extra` por ano estourar o orçamento de salários. */
export function cabeNaFolha(g: Game, id: string, extra: number): string | null { const s = folhaTotal(g, id) + extra - tetoFolha(g, id); return extra > 0 && s > 0 ? `A diretoria não aprova: passa ${won(s)} por ano do orçamento de salários.` : null; }
export const premioPos = (lg: 'k1' | 'k2', pos: number) => Math.round((lg === 'k1' ? 1.6e9 * Math.exp(-(pos - 1) * 0.26) + 0.1e9 : 0.7e9 * Math.exp(-(pos - 1) * 0.28) + 0.03e9) / 1e7) * 1e7;
export function bonusPatro(g: Game, id: string) { const c = g.clubes[id], pos = posicao(g, id); let s = 0; for (const p of c.patro) if (pos <= p.meta) { lancar(c, 'Bônus de patrocínio', p.bonus); s += p.bonus; } return s; }
