/**
 * Categoria Sub-18: liga em grupos regionais (março a maio), Copa de Verão (julho e agosto) e 2º turno
 * dividido por desempenho (agosto a outubro). O melhor do grupo de cima no 2º turno é o campeão da liga.
 */
import type { Fixture, Game, Jovem, Player, Tactics } from './types';
import { Rng, clamp, hash } from './rng';
import { REGRAS } from '../data/rules';
import { novoFix, turnoUnico } from './calendar';
import { classificar } from './standings';
import { escalar, garotos, taticaPadrao, validarEscala } from './lineup';
import { novoJogador, numerar } from './players';
import { quickSim, type MatchResult } from '../match/quickSim';
import { vencedor } from './copa';
import { espiarMenor } from './clube';
import { efeitoBase } from './comissao';
import { NOMES_FORM } from '../data/formations';

/** Divisão regional inspirada nos grupos reais do Sub-18. */
const REGIAO: Record<string, string> = { ...Object.fromEntries(['seul', 'seulleste', 'seongnam', 'anyang', 'incheon', 'jeju', 'cheonan', 'asan', 'paju', 'hwaseong'].map((x) => [x, 'A'])), ...Object.fromEntries(['gangwon', 'gimpo', 'daejeon', 'bucheon', 'suwonfort', 'suwonasas', 'ansan', 'cheongju', 'yongin'].map((x) => [x, 'B'])), ...Object.fromEntries(['gyeongnam', 'gwangju', 'sangmu', 'daegu', 'busan', 'ulsan', 'jeonnam', 'jeonju', 'pohang', 'gimhae'].map((x) => [x, 'C'])) };
const todos = (g: Game) => [...g.ligas.k1, ...g.ligas.k2];
function rodadas(j: Jovem, r: Rng, grp: string, ini: number) { turnoUnico(r.shuffle([...j.grupos[grp]])).forEach((l, i) => l.forEach(([h, a]) => j.jogos.push(novoFix(`jr${ini + i}-${h}-${a}`, 'jr', ini + i, h, a, grp)))); }

export function novoJovem(g: Game, r: Rng): Jovem {
  const G: Record<string, string[]> = { A: [], B: [], C: [] }; const sobra: string[] = []; for (const id of todos(g)) (REGIAO[id] ? G[REGIAO[id]] : sobra).push(id);
  for (const id of sobra) Object.values(G).sort((a, b) => a.length - b.length)[0].push(id); for (;;) { const o = Object.values(G).sort((a, b) => a.length - b.length); if (o[2].length <= 10) break; o[0].push(o[2].pop()!); }
  const j: Jovem = { ano: g.ano, grupos: G, jogos: [], gols: {} }; for (const k of ['A', 'B', 'C']) rodadas(j, r, k, 1); return j;
}
export const tabelaJovem = (j: Jovem, grp: string) => classificar(j.grupos[grp] ?? [], j.jogos.filter((f) => f.grp === grp));
export const jogosJovem = (g: Game, rod?: number) => (rod && g.jovem ? g.jovem.jogos.filter((f) => f.rod === rod) : []);
export const meuJovem = (g: Game, turno = g.turno): Fixture | null => { const id = g.carreira.clube; return id ? jogosJovem(g, g.turnos[turno]?.jr).find((f) => f.h === id || f.a === id) ?? null : null; };

/** Monta a próxima etapa quando a atual termina. */
function proxima(g: Game, r: Rng, rod: number) {
  const j = g.jovem!; const ko = (n: number, l: string[]) => { for (let i = 0; i < l.length; i += 2) j.jogos.push(novoFix(`jr${n}-${l[i]}-${l[i + 1]}`, 'jr', n, l[i], l[i + 1], 'KO')); };
  if (rod === 9) { const l = r.shuffle([...todos(g)]); for (let i = 0; i < 8; i++) j.grupos['V' + (i + 1)] = l.filter((_, k) => k % 8 === i); for (let i = 1; i <= 8; i++) rodadas(j, r, 'V' + i, 10); }
  if (rod === 12) { const t = Array.from({ length: 8 }, (_, i) => tabelaJovem(j, 'V' + (i + 1)).map((x) => x.id)); ko(13, [0, 2, 4, 6].flatMap((i) => [t[i][0], t[i + 1][1]]).concat([0, 2, 4, 6].flatMap((i) => [t[i + 1][0], t[i][1]]))); }
  if (rod >= 13 && rod <= 15) ko(rod + 1, jogosJovem(g, rod).map((f) => vencedor(f)!));
  if (rod === 16) {
    j.copa = vencedor(jogosJovem(g, 16)[0])!; const t = ['A', 'B', 'C'].map((k) => tabelaJovem(j, k)); const quartos = t.map((x) => x[3]).sort((a, b) => b.pts / Math.max(1, b.j) - a.pts / Math.max(1, a.j)); const S = [...t.flatMap((x) => x.slice(0, 3)), quartos[0]].map((x) => x.id);
    const resto = t.flatMap((x) => x.slice(3)).map((x) => x.id).filter((x) => !S.includes(x)); j.grupos.S = S; j.grupos.I1 = resto.filter((_, i) => i % 2 === 0); j.grupos.I2 = resto.filter((_, i) => i % 2 === 1); for (const k of ['S', 'I1', 'I2']) rodadas(j, r, k, 17);
  }
  if (rod === 25) j.liga = tabelaJovem(j, 'S')[0].id;
}
export const GRUPO_NOMES: Record<string, string> = { A: 'Grupo A', B: 'Grupo B', C: 'Grupo C', S: 'Grupo de cima', I1: 'Grupo de baixo 1', I2: 'Grupo de baixo 2', ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => ['V' + (i + 1), `Verão · grupo ${i + 1}`])) };

// ------------------------------------------------------------------ elencos
const PLANO: Player['pos'][] = ['GOL', 'ZAG', 'ZAG', 'LD', 'LE', 'VOL', 'MC', 'MC', 'MEI', 'PD', 'PE', 'ATA', 'GOL', 'ZAG', 'ZAG', 'VOL', 'MC', 'ATA', 'LD', 'PE'];
export const elegiveis18 = (g: Game, id: string) => garotos(g, id).filter((p) => g.ano - p.ano <= REGRAS.jovem.idadeMax);
/** Completa o Sub-18 até 20 garotos, posição por posição. */
export function completarBase(g: Game, r: Rng, id: string, total: number = REGRAS.jovem.elenco) {
  const c = g.clubes[id]; const l = elegiveis18(g, id); const falta = [...PLANO]; for (const p of l) { const i = falta.indexOf(p.pos); if (i >= 0) falta.splice(i, 1); } const novos: Player[] = [];
  for (const pos of falta) { if (l.length + novos.length >= total && !(pos === 'GOL' && ![...l, ...novos].some((p) => p.pos === 'GOL'))) continue; const q = 36 + c.academia * 1.8 + r.gauss(0, 3); const p = novoJogador(g, r, { pos, nat: 'KOR', idade: r.int(16, 18), alvo: q, clube: id, ano: g.ano, pot: clamp(r.gauss(49 + c.academia * 1.6, 5), q, 70) }); p.base = true; p.sal = 5e6; p.contrato = g.ano + 2; g.jogadores[p.id] = p; novos.push(p); }
  numerar(garotos(g, id)); return novos;
}
export interface TimeJovem { tat: Tactics; P: Record<string, Player> }
const memo = new Map<string, TimeJovem>();
/** Sub-18 dos outros clubes: gerado sempre igual a partir da seed, sem pesar no save. */
export function timeJovem(g: Game, id: string): TimeJovem {
  if (id === g.carreira.clube) { const l = elegiveis18(g, id); const P = Object.fromEntries(l.map((p) => [p.id, p])); const c = g.clubes[id]; const t = c.tatJr; return { P, tat: t && !validarEscala(g, id, t, true).length ? t : escalar(g, l, t ?? taticaPadrao(c.tat.form)) }; }
  const k = `${g.seed}-${g.ano}-${id}-${g.clubes[id]?.academia}-${g.sub18?.[id]?.length ?? 0}`; const m = memo.get(k); if (m) return m; const r = new Rng(hash(k)); const f = 36.5 + (g.clubes[id]?.academia ?? 2) * 2 + r.gauss(0, 1.8); const l: Player[] = [];
  const mod = (g.sub18?.[id] ?? []).filter((p) => g.ano - p.ano <= REGRAS.jovem.idadeMax); l.push(...mod); const vagas = [...PLANO]; for (const p of mod) { const i = vagas.indexOf(p.pos); if (i >= 0) vagas.splice(i, 1); }
  vagas.forEach((pos, i) => { if (l.length >= PLANO.length && !(pos === 'GOL' && !l.some((x) => x.pos === 'GOL'))) return; const p = novoJogador({ prox: 0 }, r, { pos, nat: 'KOR', idade: r.int(16, 18), alvo: f + r.gauss(i < 11 ? 1 : -2, 2.5), clube: id, ano: g.ano }); p.id = `j-${id}-${i}`; p.base = true; l.push(p); }); numerar(l);
  const t = { P: Object.fromEntries(l.map((p) => [p.id, p])), tat: escalar(g, l, taticaPadrao(r.pick(NOMES_FORM))) }; if (memo.size > 90) memo.clear(); memo.set(k, t); return t;
}
export const mataJovem = (f: Fixture) => (f.grp === 'KO' ? { saldo: 0 } : null);
/** Antes de um jogo comandado pelo usuário ou pelo treinador, garante gente suficiente. */
export function garantirSub18(g: Game, r: Rng, id: string) { const l = elegiveis18(g, id).filter((p) => p.lesao <= 0 && p.susp <= 0); if (l.length < 14 || !l.some((p) => p.pos === 'GOL')) completarBase(g, r, id, elegiveis18(g, id).length + 14 - Math.min(13, l.length)); }

export function aplicarJovem(g: Game, r: Rng, f: Fixture, res: MatchResult) {
  const j = g.jovem!, eu = g.carreira.clube; const meu = f.h === eu || f.a === eu; f.hs = res.hs; f.as = res.as; f.ok = true; if (res.pens) f.pens = res.pens; f.gols = res.gols; if (meu && res.est.length) f.est = res.est; if (meu && res.ana) f.ana = res.ana;
  for (const x of res.gols) { if (x.contra) continue; const c = x.t ? f.a : f.h; const n = c === eu ? g.jogadores[x.pid]?.nome : timeJovem(g, c).P[x.pid]?.nome; if (n) (j.gols[x.pid] ??= { n, c, g: 0 }).g++; }
  if (!meu) return; const J = g.jogadores; const verm = new Set(res.cartoes.filter((c) => c.v).map((c) => c.pid)); const s = (eu === f.h ? 1 : -1) * (res.hs - res.as);
  for (const p of elegiveis18(g, eu!)) if (p.susp > 0) p.susp--;
  for (const [id, m] of Object.entries(res.minutos)) { const p = J[id]; if (!p || p.clube !== eu || m <= 0) continue; p.st.j++; p.st.nota += res.notas[id] ?? 6; p.cond = Math.round(res.energia[id] ?? p.cond); p.moral = clamp(p.moral + Math.sign(s) * 2.5 + 0.5, 5, 100); }
  for (const x of res.gols) { if (!x.contra && J[x.pid]) J[x.pid].st.g++; if (x.ast && J[x.ast]) J[x.ast].st.a++; } for (const c of res.cartoes) if (J[c.pid]) J[c.pid].st[c.v ? 'cv' : 'ca']++;
  for (const id of verm) if (J[id]) J[id].susp += 1; for (const l of res.lesoes) if (J[l.pid]) J[l.pid].lesao = Math.min(8, l.turnos);
}
/** Joga o que falta na rodada (o jogo do usuário fica com o treinador do Sub-18, se ele não comandou). */
export function rodadaJovem(g: Game, r: Rng, rod: number) {
  const l = jogosJovem(g, rod); if (!g.jovem || !l.length) return; const eu = g.carreira.clube;
  for (const f of l) {
    if (f.ok) continue; if (eu && (f.h === eu || f.a === eu)) garantirSub18(g, r, eu); const a = timeJovem(g, f.h), b = timeJovem(g, f.a);
    aplicarJovem(g, r, f, quickSim(r, a.tat, b.tat, { ...a.P, ...b.P }, { mata: mataJovem(f), efeitos: [efeitoBase(g.clubes[f.h]), efeitoBase(g.clubes[f.a])] }));
  }
  proxima(g, r, rod);
}
export const maxRodJovem = 25;
/** Qualquer jogador que apareça na tela: dos elencos, da base de outros clubes (`j-clube-n`) ou de times menores (`m-clube-ano-n`). */
export function acharJogador(g: Game, id: string): Player | undefined { const p = g.jogadores[id]; if (p) return p; if (id.startsWith('b_')) { for (const l of Object.values(g.sub18 ?? {})) { const x = l.find((y) => y.id === id); if (x) return x; } return undefined; } const [t, c] = id.split('-'); return t === 'j' && c !== g.carreira.clube && g.clubes[c] ? timeJovem(g, c).P[id] : t === 'm' ? espiarMenor(g, c).l.find((x) => x.id === id) : undefined; }
