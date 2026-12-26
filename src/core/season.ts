import type { Coach, Escalacao, Fixture, Game, LeagueId, Player, Tie } from './types';
import { Rng, clamp } from './rng';
import { CLUBES, K1, K2, K3 } from '../data/clubs';
import { FASES_COPA, NOME_COPA, NOME_JOVEM, NOME_VERAO, REGRAS } from '../data/rules';
import { evoluir, numerar, gerarElenco, novoJogador, novoTecnico, ovr, salarioDe, statsZero, valorDe } from './players';
import { climaDe, encaixarCopa, type Tempo, gerarJogos, gerarTurnos, marcarJovem, novoFix, somaDias, totalRodadas } from './calendar';
import { forcaAlvo, montarMenor, naLiga, novoClube } from './clube';
import { FOCOS, focoCopa, focosDe, situacaoFoco, textoFoco } from './foco';
import { apoiador, garantirPatro, migrarPatro, preencherPatro, vencerPatro } from './patrocinio';
import { avancarCopa, copaEmAndamento, jogoMenor, jogosFase, nomeEdicao, novaCopa, prepararCopa, situacaoCopa, vencedor } from './copa';
import { completarBase, novoJovem, rodadaJovem } from './jovem';
import { posicao, tabela } from './standings';
import { agrupar, elenco, escalar, forcaTime, garotos, taticaPadrao } from './lineup';
import { quickSim, type MatchResult } from '../match/quickSim';
import { avancarObra, bonusPatro, financasTurno, folhas, lancar, OBRAS, premioPos, publicoDe, rendaJogo } from './finance';
import { encerrarEmprestimos, noticia, registrar, reporElenco } from './market';
import { mercadoIA, renovaIA } from './transferencias';
import { comissaoIA, efeitoBase, efeitoComissao, girarMercadoStaff, migrarStaff, nivelStaff, virarStaff } from './comissao';
import { alvoTreino, CARGA, efeitoTime, treinar } from './treino';
import { selecoes } from './selecoes';
import { capitaoDe, freioCapitao, iniciarCasa, somarCasa, vestPosJogo, vestSemana, vestVazio } from './vestiario';
import { definirTeto, definirTetos } from './finance';
import { dataLonga, fezAnos, idade, idadeDe } from './idade';
import { reverFormacao, taticaPrevista } from './plano';
export { efeitoBase, efeitoComissao, efeitoTime, taticaPrevista };
export { forcaAlvo, novoClube };
import { sortearNacao } from '../data/nations';
import { curtoClube } from './names';
import { won } from './fmt';

export interface NovaCarreira { seed: number; nome: string; nat: string; face: number; ano: number; dn?: string; clube: string; elencos?: Record<string, Omit<Player, 'clube'>[]>; sub18?: Record<string, Omit<Player, 'clube'>[]> }

export function novoJogo(o: NovaCarreira): Game {
  const r = new Rng(o.seed); const ano = REGRAS.anoInicial;
  const g: Game = {
    versao: 1, seed: o.seed, rng: 0, ano, turno: 0, fase: 'liga', clubes: {}, jogadores: {}, ligas: { k1: K1.map((c) => c.id), k2: K2.map((c) => c.id) }, jogos: [], turnos: [], ties: [], news: [], prox: 1,
    carreira: { nome: o.nome, nat: o.nat, face: o.face, ano: o.ano, ...(o.dn ? { dn: o.dn } : {}), clube: null, rep: 0, confianca: 60, jogosNoClube: 0, meta: 8, hist: [], titulos: [], v: 0, e: 0, d: 0 },
    ofertas: [], convites: [], staffMerc: [], recordes: [], k3: K3.map((c) => c.id), resumo: null, negocios: {},
  };
  for (const lg of ['k1', 'k2'] as const) for (const id of g.ligas[lg]) {
    g.clubes[id] = novoClube(g, r, id, lg); const gerado = gerarElenco(g, r, id, CLUBES[id].forca, ano, id === REGRAS.militar); const mod = o.elencos?.[id];
    if (mod?.length) {
      const l = mod.map((p) => ({ ...p, clube: id })); const falta = Math.max(0, 23 - l.length); const pos = new Map<string, number>(); for (const p of l) pos.set(p.pos, (pos.get(p.pos) ?? 0) + 1);
      const extra = gerado.sort((a, b) => (pos.get(a.pos) ?? 0) - (pos.get(b.pos) ?? 0)).filter((p) => p.pos !== 'GOL' || (pos.get('GOL') ?? 0) < 2).slice(0, falta).map((p) => ({ ...p, num: 0 }));
      numerar([...l, ...extra]); for (const p of [...l, ...extra]) g.jogadores[p.id] = p;
    } else for (const p of gerado) g.jogadores[p.id] = p;
  }
  for (const c of Object.values(g.clubes)) preencherPatro(g, r, c);
  // a manga começa livre: a primeira negociação é do técnico
  { const c = g.clubes[o.clube]; c.patro = [...c.patro.filter((p) => p.slot !== 'manga'), apoiador(g, c, 'manga')]; }
  for (let i = 0; i < 36; i++) { const p = novoJogador(g, r, { pos: r.pick(['GOL', 'ZAG', 'LD', 'LE', 'VOL', 'MC', 'MEI', 'PD', 'PE', 'ATA']), nat: r.chance(0.6) ? 'KOR' : sortearNacao(r), idade: r.int(20, 34), alvo: r.gauss(58, 6), clube: null, ano }); g.jogadores[p.id] = p; }
  if (o.sub18) for (const [id, l] of Object.entries(o.sub18)) if (g.clubes[id] && l.length) (g.sub18 ??= {})[id] = l.map((p) => ({ ...p, clube: id, base: true }));
  g.carreira.rep = Math.round(g.clubes[o.clube].rep * 0.8);
  montarCalendario(g, r); girarMercadoStaff(g, r, 0); for (const id of [...g.ligas.k1, ...g.ligas.k2]) reverFormacao(g, id); definirTetos(g); iniciarCasa(g); assumir(g, r, o.clube); g.rng = r.s; return g;
}
function montarCalendario(g: Game, r: Rng) {
  g.jogos = [...gerarJogos(r, 'k1', g.ligas.k1), ...gerarJogos(r, 'k2', g.ligas.k2)]; g.turnos = gerarTurnos(g.ano, totalRodadas('k1', g.ligas.k1.length), totalRodadas('k2', g.ligas.k2.length)); g.turno = 0; g.ties = []; g.fase = 'liga'; g.resumo = null;
  if (!g.copa || g.copa.camp || g.copa.ano < g.ano - 1) g.copa = copaEmAndamento(g, r); g.jovem = novoJovem(g, r); definirFocos(g);
}
/** Quem apostou na Copa e segue vivo mantém o foco até a final, em junho. Nos demais, cada diretoria escolhe o alvo do ano pela força do elenco na própria liga. */
export function definirFocos(g: Game) { for (const lg of ['k1', 'k2'] as const) for (const [id, f] of Object.entries(focosDe(g.ligas[lg].map((id) => ({ id, f: forcaTime(g, id) })), lg, g.ano))) g.clubes[id].foco = g.clubes[id].foco === 'copa' && situacaoCopa(g.copa, id)?.vivo ? 'copa' : f; }
/** O técnico pode mudar o foco até a 5ª rodada da liga. */
export const podeMudarFoco = (g: Game) => { const c = g.carreira.clube ? g.clubes[g.carreira.clube] : null; return !!c && g.fase === 'liga' && g.jogos.filter((f) => f.ok && (f.h === c.id || f.a === c.id)).length < 5; };

export function metaDe(g: Game, id: string): number {
  const c = g.clubes[id]; const l = g.ligas[c.lg].map((x) => ({ x, f: forcaTime(g, x) })).sort((a, b) => b.f - a.f); const i = l.findIndex((z) => z.x === id) + 1; const n = l.length;
  return i <= 2 ? 3 : i <= 5 ? i + 2 : c.lg === 'k1' ? Math.min(i + 2, n - 3) : Math.min(i + 2, n - 1);
}
export function textoMeta(lg: LeagueId, meta: number) { if (lg === 'k1') return meta <= 3 ? `Brigar pelo título (até ${meta}º)` : meta <= 7 ? `Terminar entre os ${meta} primeiros` : `Fugir do rebaixamento (até ${meta}º)`; return meta <= 3 ? `Brigar pelo acesso (até ${meta}º)` : meta <= 6 ? `Chegar perto do playoff (até ${meta}º)` : `Terminar em ${meta}º ou melhor`; }

/** O técnico (usuário) assume um clube. */
export function assumir(g: Game, r: Rng, id: string) {
  const c = g.clubes[id], k = g.carreira; k.clube = id; k.confianca = 62; k.jogosNoClube = 0; k.meta = metaDe(g, id); c.tecnico = null; g.convites = []; g.ofertas = []; g.negocios = {};
  c.tat = escalar(g, elenco(g, id), { ...taticaPadrao(c.tat.form) }); c.caixaAno = {}; g.patroNeg = {}; garantirPatro(g, c);
  if (g.sub18?.[id]) { for (const p of g.sub18[id]) g.jogadores[p.id] = p; delete g.sub18[id]; } if (!garotos(g, id).length) captarBase(g, r, id); completarBase(g, r, id); definirTeto(g, id); g.vest = vestVazio(); c.cap = capitaoDe(g, id)?.id; delete c.treino;
  noticia(g, 'diretoria', `Bem-vindo ao ${curtoClube(id)}!`, `${CLUBES[id].perfil} Foco do ano: ${textoFoco(c.lg, c.foco)}. Meta na liga: ${textoMeta(c.lg, k.meta)}.`);
}
export function aceitarConvite(g: Game, id: string) {
  const r = new Rng(g.rng); const ant = g.carreira.clube; if (ant) { g.clubes[ant].tecnico = novoTecnico(r, g.ano); soltarBase(g, r, ant); } assumir(g, r, id); g.rng = r.s;
}
function soltarBase(g: Game, r: Rng, id: string) { const mod = garotos(g, id).filter((p) => p.id.startsWith('b_')); if (mod.length) { (g.sub18 ??= {})[id] = mod; for (const p of mod) delete g.jogadores[p.id]; } for (const p of garotos(g, id)) if (r.chance(0.3)) { p.base = false; p.contrato = g.ano + 2; } else delete g.jogadores[p.id]; }
export function captarBase(g: Game, r: Rng, id: string) {
  const c = g.clubes[id]; const ch = nivelStaff(c, 'base'); const n = 4 + c.academia; const novos: Player[] = [];
  for (let i = 0; i < n; i++) { const q = 38 + c.academia * 1.8 + r.gauss(0, 4); const p = novoJogador(g, r, { pos: r.pick(['GOL', 'ZAG', 'ZAG', 'LD', 'LE', 'VOL', 'MC', 'MC', 'MEI', 'PD', 'PE', 'ATA', 'ATA']), nat: r.chance(0.97) ? 'KOR' : sortearNacao(r), idade: r.int(16, 18), alvo: q, clube: id, ano: g.ano, pot: clamp(r.gauss(56 + c.academia * 2.2 + ch * 0.06, 7.5), q, 92) }); p.base = true; p.sal = 5e6; p.contrato = g.ano + 2; g.jogadores[p.id] = p; novos.push(p); }
  return novos;
}

/** Todos os jogos profissionais de uma data: ligas, Copa e playoffs. */
export const jogosDe = (g: Game, n: number): Fixture[] => { const t = g.turnos[n]; if (!t) return []; if (t.po) return g.ties.flatMap((x) => x.legs).filter((f) => f.rod === t.po); return [...g.jogos.filter((f) => (f.lg === 'k1' && f.rod === t.k1) || (f.lg === 'k2' && f.rod === t.k2)), ...(t.copa ? jogosFase(g.copa, t.copa) : [])]; };
export const jogosDoTurno = (g: Game): Fixture[] => jogosDe(g, g.turno).filter((f) => !f.ok);
export const temVar = (f: Fixture) => f.lg !== 'jr' && (f.lg !== 'copa' || f.rod >= REGRAS.copa.varDesde);
export const meuJogo = (g: Game) => (g.carreira.clube ? jogosDoTurno(g).find((f) => f.h === g.carreira.clube || f.a === g.carreira.clube) ?? null : null);
/** Contexto de mata-mata: `mata` indica que precisa de vencedor em campo; `saldo` é a vantagem do mandante. */
export function contexto(g: Game, f: Fixture): { mata: { saldo: number } | null; tie: Tie | null } {
  if (f.lg === 'copa') return { mata: { saldo: 0 }, tie: null }; const t = g.ties.find((x) => x.legs.includes(f)) ?? null; if (!t || t.tipo === 'unico') return { mata: null, tie: t };
  if (t.tipo === 'k3') return { mata: { saldo: 0 }, tie: t }; if (f === t.legs[1]) return { mata: { saldo: t.legs[0].as - t.legs[0].hs }, tie: t }; return { mata: null, tie: t };
}

/** Jogos e chuva castigam o gramado; o descanso e a qualidade recuperam. */
export const gramadoReal = (e: { gramado: number; uso?: number }) => clamp(e.gramado - (e.uso ?? 0) * 0.02, 1, 5);
const DESGASTE: Record<Tempo, number> = { limpo: 8, nublado: 8, chuva: 14, temporal: 22, neve: 14 }, PUBLICO: Record<Tempo, number> = { limpo: 1, nublado: 0.99, chuva: 0.9, temporal: 0.78, neve: 0.84 };
export function aplicar(g: Game, r: Rng, f: Fixture, res: MatchResult) {
  f.hs = res.hs; f.as = res.as; f.ok = true; f.gols = res.gols; f.pens = res.pens; if (res.est.length) f.est = res.est; const H = g.clubes[f.h], A = g.clubes[f.a];
  const ceu = climaDe(f, g.turnos[g.turno]?.data ?? `${g.ano}-06-01`).tempo; H.est.uso = clamp((H.est.uso ?? 0) + DESGASTE[ceu], 0, 100); if (res.ana && (f.h === g.carreira.clube || f.a === g.carreira.clube)) f.ana = res.ana;
  const pub = Math.round(publicoDe(r, H, A) * PUBLICO[ceu]); f.pub = pub; rendaJogo(H, pub); H.publico.push(pub); if (H.publico.length > 25) H.publico.shift();
  for (const [c, x] of [[H, res.hs - res.as], [A, res.as - res.hs]] as const) { c.forma.push(x > 0 ? 'V' : x < 0 ? 'D' : 'E'); if (c.forma.length > 8) c.forma.shift(); if (c.id !== g.carreira.clube) c.pressaoTec = clamp(c.pressaoTec + (x > 0 ? -7 : x < 0 ? 5.5 : 0.5), 0, 100); }
  const J = g.jogadores; const S = (p: Player) => (f.lg === 'copa' || f.lg === 'po' ? (p.stc ??= statsZero()) : p.st);
  const freio = [f.h, f.a].map((id, i) => ((i ? res.hs - res.as : res.as - res.hs) > 0 ? freioCapitao(g, id, g.clubes[id].tat.xi) : 1));
  for (const [id, m] of Object.entries(res.minutos)) { const p = J[id]; if (!p || m <= 0) continue; S(p).j++; S(p).nota += res.notas[id] ?? 6; somarCasa(p); p.cond = Math.round(res.energia[id] ?? p.cond); const dif = p.clube === f.h ? res.hs - res.as : res.as - res.hs; p.moral = clamp(p.moral + (dif > 0 ? 3 : dif < 0 ? -2.5 * freio[p.clube === f.h ? 0 : 1] : 0.3) + ((res.notas[id] ?? 6) - 6.4) * 1.2, 5, 100); }
  for (const x of res.gols) { if (!x.contra && J[x.pid]) S(J[x.pid]).g++; if (x.ast && J[x.ast]) S(J[x.ast]).a++; }
  const verm = new Set(res.cartoes.filter((c) => c.v).map((c) => c.pid)); const am = new Map<string, number>(); for (const c of res.cartoes) if (!c.v) am.set(c.pid, (am.get(c.pid) ?? 0) + 1);
  for (const [id, n] of am) { const p = J[id]; if (!p) continue; S(p).ca += n; if (!verm.has(id) && f.lg !== 'copa') { p.amarelos += n; if (p.amarelos >= REGRAS.amarelosSuspensao) { p.amarelos = 0; p.susp += 1; avisa(g, p, `Suspenso por acumular ${REGRAS.amarelosSuspensao} amarelos.`); } } }
  for (const id of verm) { const p = J[id]; if (!p) continue; S(p).cv++; const n = (am.get(id) ?? 0) >= 2 ? 1 : REGRAS.vermelhoJogos; p.susp += n; avisa(g, p, `Expulso: fora de ${n} jogo(s).`); }
  for (const l of res.lesoes) { const p = J[l.pid]; if (!p) continue; p.lesao = Math.max(1, Math.round(l.turnos * efeitoComissao(g.clubes[p.clube!]).cura)); avisa(g, p, `Lesão: volta em cerca de ${p.lesao} rodada(s).`, 'medico'); }
}
const avisa = (g: Game, p: Player, txt: string, tipo: 'medico' | 'geral' = 'geral') => { if (p.clube === g.carreira.clube) noticia(g, tipo, p.nome, txt); };
/** Placar final do ponto de vista do mata-mata: os pênaltis decidem. */
const decisao = (f: Fixture, casa: boolean) => (f.pens ? (casa ? 1 : -1) * Math.sign(f.pens[0] - f.pens[1]) * 0.6 : 0);

function escalarIA(g: Game, id: string, rival: string, f: Fixture, els?: Record<string, Player[]>) { g.clubes[id].tat = taticaPrevista(g, id, rival, f, els); }
/** Garante escalações válidas nos dois times (a do usuário só muda se `forcar`). */
export function prepararJogo(g: Game, f: Fixture, els?: Record<string, Player[]>) { for (const [a, b] of [[f.h, f.a], [f.a, f.h]]) if (a !== g.carreira.clube) escalarIA(g, a, b, f, els); }

/** Escalação que foi a campo, guardada nos jogos do usuário. */
const ficha = (g: Game, id: string, res: MatchResult): Escalacao => { const t = g.clubes[id].tat; const notas: Record<string, number> = {}; for (const x of [...t.xi, ...t.banco]) if (res.notas[x] !== undefined) notas[x] = Math.round(res.notas[x] * 10) / 10; return { form: t.form, xi: [...t.xi], banco: [...t.banco], notas }; };
/** Fecha o turno: joga o que falta, processa a semana e avança o calendário. */
export function concluirTurno(g: Game, meu?: MatchResult) {
  const r = new Rng(g.rng); const jogos = jogosDoTurno(g); const mj = meuJogo(g); const jogaram = new Set(jogos.flatMap((f) => [f.h, f.a]));
  const cumpriram = Object.values(g.jogadores).filter((p) => p.susp > 0 && p.clube && !p.base && jogaram.has(p.clube)); const t0 = g.turnos[g.turno]; const els = agrupar(g);
  for (const f of jogos) {
    if (!g.clubes[f.h] || !g.clubes[f.a]) { jogoMenor(r, f); continue; }
    let res: MatchResult; if (f === mj && meu) res = meu; else { prepararJogo(g, f, els); if (f === mj) { const c = g.clubes[g.carreira.clube!]; c.tat = escalar(g, elenco(g, c.id), c.tat); } res = quickSim(r, g.clubes[f.h].tat, g.clubes[f.a].tat, g.jogadores, { mata: contexto(g, f).mata, efeitos: [efeitoTime(g, f.h), efeitoTime(g, f.a)], tempo: climaDe(f, t0.data).tempo }); }
    if (f === mj) f.esc = [ficha(g, f.h, res), ficha(g, f.a, res)]; aplicar(g, r, f, res); if (f === mj) vestPosJogo(g, r, g.carreira.clube!, res.minutos, g.clubes[g.carreira.clube!].tat.xi);
  }
  for (const p of cumpriram) p.susp = Math.max(0, p.susp - 1);
  if (t0.copa) { avancarCopa(g, r, t0.copa); fecharCopa(g, t0.copa, mj); }
  if (t0.jr) { rodadaJovem(g, r, t0.jr); fecharJovem(g, t0.jr); }
  if (mj) avaliar(g, r, mj);
  semana(g, r); g.turno++; selecoes(g, r);
  const t = g.turnos[g.turno]; const ligaAcabou = t?.po === 1 && !g.ties.length; if (ligaAcabou) montarPlayoffs(g, r); else if (g.ties.length) avancarPlayoffs(g);
  if (t?.copa) { if (t.copa === 1) sortearCopa(g, r); prepararCopa(g, t.copa); }
  if (!g.turnos[g.turno]) encerrar(g, r);
  g.rng = r.s;
}

function sortearCopa(g: Game, r: Rng) {
  g.copa = novaCopa(g, r); const eu = g.carreira.clube; const s = eu ? situacaoCopa(g.copa, eu) : null; noticia(g, 'liga', `${NOME_COPA} ${nomeEdicao(g.ano)}: chave sorteada`, s ? `Seu time entra na ${FASES_COPA[s.rod].toLowerCase()}. Jogos únicos, com prorrogação e pênaltis.` : 'Jogos únicos, com prorrogação e pênaltis.');
}
/** Notícias, prêmio e efeito do foco depois de cada fase. */
function fecharCopa(g: Game, rod: number, mj: Fixture | null) {
  for (const f of jogosFase(g.copa, rod)) { const v = vencedor(f), p = v === f.h ? f.a : f.h; if (v && g.clubes[v]?.lg === 'k2' && naLiga(g, v) && g.ligas.k1.includes(p)) { g.clubes[v].zebra = g.ano; if (v === g.carreira.clube && g.clubes[v].foco === 'zebra') noticia(g, 'diretoria', 'Foco do ano cumprido', `O ${curtoClube(p)} caiu diante do seu time. A cidade não fala de outra coisa.`); } }
  const c = g.copa!, k = g.carreira, eu = k.clube; if (rod === 5) noticia(g, 'liga', 'Copa: fase final sorteada', 'Quartas, semifinal e final serão em maio e junho do ano que vem.');
  if (rod === 8 && c.camp && c.vice) {
    if (g.clubes[c.camp]) lancar(g.clubes[c.camp], 'Premiação', REGRAS.copa.premio.campeao); if (g.clubes[c.vice]) lancar(g.clubes[c.vice], 'Premiação', REGRAS.copa.premio.vice); noticia(g, 'liga', `${curtoClube(c.camp)} ganha a Copa!`, `Vice: ${curtoClube(c.vice)}. O campeão recebe ${won(REGRAS.copa.premio.campeao)}.`);
    if (c.camp === eu) { const f = g.clubes[eu].foco === 'copa'; k.titulos.unshift({ ano: g.ano, nome: 'Copa' }); k.rep = clamp(k.rep + (f ? 7 : 5), 5, 99); k.confianca = clamp(k.confianca + (f ? 25 : 15), 0, 100); if (f) noticia(g, 'diretoria', 'Foco do ano cumprido', 'A diretoria queria a Copa e a taça está na estante.'); }
  }
  if (eu && mj?.lg === 'copa' && vencedor(mj) !== eu) { const fo = g.clubes[eu].foco; const f = fo === 'copa' || (fo === 'quartas' && rod < 6 && c.ano === g.ano); if (fo === 'copa') k.confianca = clamp(k.confianca - (rod >= 7 ? 3 : 8), 0, 100); noticia(g, 'diretoria', `Fora da Copa: ${FASES_COPA[rod].toLowerCase()}`, f ? 'Era o foco do ano. A diretoria ficou decepcionada.' : 'Agora a atenção vai toda para a liga.'); }
}
function fecharJovem(g: Game, rod: number) {
  const j = g.jovem!, k = g.carreira, eu = k.clube; for (const [q, id, nome] of [[16, j.copa, NOME_VERAO], [25, j.liga, NOME_JOVEM]] as const) if (rod === q && id) { noticia(g, 'base', `${curtoClube(id)} vence a ${nome}`, id === eu ? 'Título da sua base! A garotada ganha moral.' : 'Os garotos fazem a festa.'); if (id === eu) { k.titulos.unshift({ ano: g.ano, nome }); k.rep = clamp(k.rep + 2, 5, 99); k.confianca = clamp(k.confianca + 6, 0, 100); for (const p of garotos(g, eu)) p.moral = 95; } }
}

function semana(g: Game, r: Rng) {
  const a = g.turnos[g.turno], b = g.turnos[g.turno + 1]; const dias = b ? Math.max(3, (Date.parse(b.data) - Date.parse(a.data)) / 864e5) : 7; const eu = g.carreira.clube; const passo = 49 / g.turnos.length;
  const st = (id: string, k: 'prep' | 'gol' | 'base') => nivelStaff(g.clubes[id], k);
  const prep: Record<string, number> = {}; for (const id of Object.keys(g.clubes)) prep[id] = st(id, 'prep'); const els = agrupar(g); const T: Record<string, ReturnType<typeof treinar>> = {}; for (const id of [...g.ligas.k1, ...g.ligas.k2]) T[id] = treinar(g, r, id, els[id] ?? []);
  for (const p of Object.values(g.jogadores)) {
    if (p.lesao > 0) { p.lesao--; if (p.lesao === 0) { p.cond = Math.max(p.cond, 78); if (p.clube === eu && eu) noticia(g, 'medico', `${p.nome} liberado`, 'Recuperado da lesão e pronto para treinar.'); } }
    const tr = p.clube && !p.base && !p.sel ? T[p.clube] : undefined, cg = CARGA[tr?.carga ?? 'normal'];
    p.cond = clamp(p.cond + dias * cg.rec * (3.6 + (p.clube ? prep[p.clube] ?? 30 : 30) * 0.03 + p.at.res * 0.012), 0, Math.max(p.cond, cg.teto));
    p.moral += (65 - p.moral) * 0.03; const c = p.clube ? g.clubes[p.clube] : null;
    evoluir(r, p, idade(p, a.data), (p.pos === 'GOL' && c ? 0.75 + st(c.id, 'gol') * 0.007 : p.base && c ? 0.66 + c.academia * 0.12 + st(c.id, 'base') * 0.003 : 1) * cg.evo, p.base && c ? c.focoBase : tr ? alvoTreino(r, tr, p) : undefined, passo);
  }
  for (const c of Object.values(g.clubes)) if (c.est.uso) c.est.uso = Math.max(0, Math.round((c.est.uso - dias * (0.35 + c.est.gramado * 0.17)) * 10) / 10);
  if (g.turno % 6 === 0) for (const p of Object.values(g.jogadores)) p.valor = valorDe(p, a.data);
  const fl = folhas(g); for (const id of [...g.ligas.k1, ...g.ligas.k2]) financasTurno(g, id, fl[id] ?? 0);
  mercadoIA(g, r); tecnicosIA(g, r); comissaoIA(g, r); if (g.turno % 12 === 11) girarMercadoStaff(g, r); { const l = [...g.ligas.k1, ...g.ligas.k2]; l.forEach((id, i) => { if (id !== eu && (g.turno + i) % 12 === 0) reverFormacao(g, id); }); }
  if (eu) vestSemana(g, r, eu); if (eu) aniversarios(g, eu, a.data, b?.data ?? somaDias(a.data, 7));
  if (!eu) return; const c = g.clubes[eu]; const ob = avancarObra(c); if (ob) noticia(g, 'diretoria', 'Obra concluída', `${OBRAS[ob].nome}: ${OBRAS[ob].desc}.`);
  if (c.caixa < 0 && g.turno % 4 === 0) { g.carreira.confianca -= 5; noticia(g, 'diretoria', 'Caixa no vermelho', `O clube deve ${won(-c.caixa)}. A diretoria está preocupada.`); }
  if (g.turno === 30) { const l = elenco(g, eu).filter((p) => p.contrato <= g.ano); if (l.length) noticia(g, 'diretoria', 'Contratos no fim', `${l.length} jogador(es) ficam livres em dezembro: ${l.slice(0, 5).map((p) => p.nome).join(', ')}.`); }
  if (g.turno === 30) { const l = c.comissao.filter((s) => (s.contrato ?? g.ano) <= g.ano); if (l.length) noticia(g, 'diretoria', 'Comissão técnica: contratos no fim', `${l.map((s) => s.nome).join(', ')} ${l.length > 1 ? 'saem' : 'sai'} em dezembro se você não renovar.`); }
}

/** Aniversários do elenco, da base e da comissão entre duas datas do calendário. */
function aniversarios(g: Game, eu: string, de: string, ate: string) {
  const l = [...elenco(g, eu), ...garotos(g, eu)].filter((p) => fezAnos(p, de, ate)), s = g.clubes[eu].comissao.filter((x) => fezAnos(x, de, ate)); for (const p of l) p.moral = clamp(p.moral + 4, 5, 100); if (!l.length && !s.length) return;
  const t = [...l, ...s].map((p) => `${p.nome} faz ${idade(p, ate)} anos em ${dataLonga(p).slice(0, 5)}`); noticia(g, 'geral', l.length + s.length > 1 ? 'Aniversariantes da semana' : `Aniversário de ${[...l, ...s][0].nome}`, `${t.join('; ')}.`);
}
function avaliar(g: Game, r: Rng, f: Fixture) {
  const k = g.carreira, id = k.clube!, casa = f.h === id, riv = casa ? f.a : f.h; const d = casa ? f.hs - f.as : f.as - f.hs; const esp = (forcaTime(g, id) - forcaTime(g, riv)) * 0.12 + (casa ? 0.25 : -0.25); const v = Math.sign(d) || decisao(f, casa);
  k[d > 0 ? 'v' : d < 0 ? 'd' : 'e']++; k.jogosNoClube++; const foco = g.clubes[id].foco ?? 'liga'; const classico = (CLUBES[id].rival === riv ? 1.6 : 1) * (f.lg === 'po' || (f.lg === 'copa') === focoCopa(foco) ? 1.15 : 0.85);
  k.confianca = clamp(k.confianca + (v * 4 - clamp(esp, -1, 1) * 2.6) * classico - (d <= -3 ? 3 : 0), 0, 100); k.rep = clamp(k.rep + (v - clamp(esp, -0.8, 0.8)) * 0.28, 5, 99);
  if (f.lg !== 'po' && f.lg !== 'copa' && g.turno > 13) { const p = posicao(g, id); k.confianca = clamp(k.confianca + clamp((k.meta - p) * 0.22, -1.6, 1.2), 0, 100); }
  if (k.jogosNoClube >= 8 && k.confianca < 14) demitir(g, r, 'A sequência de resultados pesou.');
  else if (k.confianca < 28 && k.jogosNoClube >= 6 && r.chance(0.4)) noticia(g, 'diretoria', 'Cargo em risco', 'A diretoria cobra reação imediata nos próximos jogos.');
}
export function demitir(g: Game, r: Rng, motivo: string) {
  const k = g.carreira, id = k.clube; if (!id) return; const c = g.clubes[id]; const l = tabela(g, c.lg).find((x) => x.id === id)!; if (l) k.hist.unshift({ ano: g.ano, clube: id, lg: c.lg, pos: posicao(g, id), v: l.v, e: l.e, d: l.d, nota: 'Demitido' });
  soltarBase(g, r, id); c.tecnico = novoTecnico(r, g.ano); k.clube = null; k.rep = clamp(k.rep - 5, 5, 99); k.confianca = 50; g.ofertas = []; g.patroNeg = {};
  noticia(g, 'diretoria', `Demitido do ${curtoClube(id)}`, `${motivo} Avance o calendário e aguarde convites.`); convidar(g, r, 2);
}
function convidar(g: Game, r: Rng, n: number, motivo = 'procura um técnico') {
  const k = g.carreira; const l = [...g.ligas.k1, ...g.ligas.k2].filter((x) => x !== k.clube && x !== REGRAS.militar && !g.convites.some((c) => c.clube === x)).sort((a, b) => Math.abs(g.clubes[a].rep - k.rep) - g.clubes[a].pressaoTec * 0.15 - (Math.abs(g.clubes[b].rep - k.rep) - g.clubes[b].pressaoTec * 0.15));
  for (const id of l.slice(0, n + 2).sort(() => r.next() - 0.5).slice(0, n)) g.convites.push({ clube: id, ate: g.turno + 4, motivo });
}
function tecnicosIA(g: Game, r: Rng) {
  const k = g.carreira; g.convites = g.convites.filter((c) => c.ate >= g.turno); if (!k.clube && g.convites.length < 2) convidar(g, r, 1);
  for (const id of [...g.ligas.k1, ...g.ligas.k2]) {
    const c = g.clubes[id]; if (id === k.clube || id === REGRAS.militar) continue;
    if (!c.tecnico) { if (!g.convites.some((x) => x.clube === id)) { c.tecnico = novoTecnico(r, g.ano); noticia(g, 'geral', `${curtoClube(id)} tem novo técnico`, `${c.tecnico.nome} assume o comando.`); } continue; }
    if (c.pressaoTec > 82 && r.chance(0.22)) { noticia(g, 'geral', `${curtoClube(id)} demite ${c.tecnico.nome}`, 'Os maus resultados custaram o cargo.'); c.tecnico = null; c.pressaoTec = 35; if (k.clube && k.jogosNoClube > 8 && k.rep > c.rep - 6 && r.chance(0.5)) { g.convites.push({ clube: id, ate: g.turno + 3, motivo: 'demitiu o técnico e quer você' }); noticia(g, 'diretoria', `Convite do ${curtoClube(id)}`, 'Veja a proposta em Clube → Carreira.'); } }
  }
}

const perna = (id: string, h: string, a: string, rod: number, n = 1): Fixture => novoFix(`po-${id}-${n}`, 'po', rod, h, a);
export function elegiveis(g: Game) { return tabela(g, 'k2').map((x) => x.id).filter((x) => x !== REGRAS.militar); }
export function montarPlayoffs(g: Game, r: Rng) {
  g.diretas = tabela(g, 'k1').slice(0, REGRAS.copa.diretas).map((x) => x.id);
  g.fase = 'playoff'; const k1 = tabela(g, 'k1').map((x) => x.id), k2 = elegiveis(g); const n = k1.length; const lanterna = k2[k2.length - 1];
  g.ties = [
    { id: 'semi', nome: 'Playoff da Liga 2 · semifinal', a: k2[3], b: k2[4], legs: [perna('semi', k2[3], k2[4], 1)], venc: null, tipo: 'unico' },
    { id: 'final', nome: 'Playoff da Liga 2 · final', a: k2[2], b: null, legs: [], venc: null, tipo: 'unico' },
    { id: 'po13', nome: `Acesso · ${n - 1}º da Liga 1 x 2º da Liga 2`, a: k1[n - 2], b: k2[1], legs: [perna('po13', k2[1], k1[n - 2], 3), perna('po13', k1[n - 2], k2[1], 4, 2)], venc: null, tipo: 'idaevolta' },
    { id: 'po12', nome: `Acesso · ${n - 2}º da Liga 1 x vencedor do playoff`, a: k1[n - 3], b: null, legs: [], venc: null, tipo: 'idaevolta' },
  ];
  if (g.k3.length && r.chance(REGRAS.k3.chanceLicenca)) { const id = r.pick(g.k3); montarMenor(g, id); g.ties.push({ id: 'k3', nome: 'Permanência na Liga 2 · jogo único', a: lanterna, b: id, legs: [perna('k3', lanterna, id, 1)], venc: null, tipo: 'k3' }); }
  else noticia(g, 'liga', 'Sem jogo contra a K3', 'O campeão da terceira divisão não obteve licença. Ninguém cai da Liga 2.');
  const camp = k1[0]; noticia(g, 'liga', `${curtoClube(camp)} é campeão da Liga 1!`, `Na Liga 2, o título ficou com o ${curtoClube(tabela(g, 'k2')[0].id)}. Agora começam os playoffs.`);
}
function avancarPlayoffs(g: Game) {
  for (const t of g.ties) if (!t.venc && t.legs.length && t.legs.every((l) => l.ok)) {
    if (t.tipo === 'idaevolta') { const [i, v] = t.legs; const s = v.hs + i.as - v.as - i.hs; t.venc = s > 0 ? t.a : s < 0 ? t.b : (v.pens?.[0] ?? 1) > (v.pens?.[1] ?? 0) ? t.a : t.b; }
    else { const l = t.legs[0]; t.venc = l.hs > l.as ? l.h : l.hs < l.as ? l.a : t.tipo === 'k3' && l.pens ? (l.pens[0] > l.pens[1] ? l.h : l.a) : t.a; }
  }
  const S = (id: Tie['id']) => g.ties.find((t) => t.id === id)!; const semi = S('semi'), fin = S('final'), p12 = S('po12');
  if (semi.venc && !fin.legs.length) { fin.b = semi.venc; fin.legs = [perna('final', fin.a!, fin.b, 2)]; }
  if (fin.venc && !p12.legs.length) { p12.b = fin.venc; p12.legs = [perna('po12', p12.b, p12.a!, 3), perna('po12', p12.a!, p12.b, 4, 2)]; }
}

const eu0 = (g: Game) => g.carreira.clube;
/** Fim da temporada: prêmios, acessos, quedas e avaliação do técnico. */
function encerrar(g: Game, r: Rng) {
  avancarPlayoffs(g); g.fase = 'fim'; const t1 = tabela(g, 'k1'), t2 = tabela(g, 'k2'), el = elegiveis(g); const sobem = [el[0]], caem = [t1[t1.length - 1].id];
  for (const id of ['po13', 'po12'] as const) { const t = g.ties.find((x) => x.id === id)!; if (t.venc === t.b) { sobem.push(t.b!); caem.push(t.a!); } }
  const k3 = g.ties.find((x) => x.id === 'k3'); const textos: string[] = []; if (k3 && k3.venc === k3.b) textos.push(`O ${curtoClube(k3.b)} chega da K3 no lugar do ${curtoClube(k3.a)}.`);
  const fc = eu0(g) ? g.clubes[eu0(g)!].foco : undefined; t1.forEach((x, i) => lancar(g.clubes[x.id], 'Premiação', premioPos('k1', i + 1))); t2.forEach((x, i) => lancar(g.clubes[x.id], 'Premiação', premioPos('k2', i + 1)));
  const campCopa = g.copaHist?.find((x) => x.ano === g.ano - 1)?.camp; const art = Object.values(g.jogadores).filter((p) => p.clube && !p.base && g.ligas.k1.includes(p.clube)).sort((a, b) => b.st.g - a.st.g)[0]; const k = g.carreira, eu = k.clube; let pos: number | null = null, lg: LeagueId | null = null, premio = 0;
  if (eu) {
    lg = g.clubes[eu].lg; const tb = lg === 'k1' ? t1 : t2; pos = tb.findIndex((x) => x.id === eu) + 1; premio = premioPos(lg, pos) + bonusPatro(g, eu); const l = tb[pos - 1];
    const nota = pos === 1 ? 'Campeão' : sobem.includes(eu) ? 'Acesso' : caem.includes(eu) ? 'Rebaixado' : pos <= k.meta ? 'Meta cumprida' : 'Abaixo da meta'; k.hist.unshift({ ano: g.ano, clube: eu, lg, pos, v: l.v, e: l.e, d: l.d, nota });
    if (pos === 1) k.titulos.unshift({ ano: g.ano, nome: lg === 'k1' ? 'Liga 1' : 'Liga 2' }); k.rep = clamp(k.rep + (k.meta - pos) * 0.7 + (pos === 1 ? 6 : 0) + (sobem.includes(eu) ? 5 : 0) - (caem.includes(eu) ? 5 : 0), 5, 99);
    k.confianca = clamp(k.confianca + (k.meta - pos) * 3 + (sobem.includes(eu) ? 25 : 0) - (caem.includes(eu) ? 25 : 0), 0, 100); const ok = situacaoFoco(g, eu, sobem).ok, d = FOCOS[fc ?? 'liga'], nf = textoFoco(lg, fc); textos.push(ok ? `Foco do ano cumprido: ${nf.toLowerCase()}.` : fc === 'copa' && situacaoCopa(g.copa, eu)?.vivo ? 'Você segue vivo na Copa, o foco do clube: a fase final é em maio e junho.' : `Foco do ano não cumprido: ${nf.toLowerCase()}.`); if (fc !== 'copa') { k.confianca = clamp(k.confianca + (ok ? d.ganha[0] : fc === 'liga' && pos <= 3 ? 0 : -d.perde), 0, 100); if (ok) k.rep = clamp(k.rep + d.ganha[1], 5, 99); } textos.push(pos <= k.meta ? 'A diretoria está satisfeita: meta cumprida.' : 'A diretoria esperava mais desta temporada.');
  }
  g.recordes.unshift({ ano: g.ano, k1: t1[0].id, k2: t2[0].id, sobem, caem, art: art ? { nome: art.nome, clube: art.clube!, g: art.st.g } : null, tec: eu === t1[0].id ? k.nome : g.clubes[t1[0].id].tecnico?.nome ?? '', copa: campCopa, jovem: g.jovem?.liga, verao: g.jovem?.copa });
  g.resumo = { ano: g.ano, k1: t1[0].id, k2: t2[0].id, sobem, caem, pos, lg, premio, textos, copa: campCopa, jovem: g.jovem?.liga };
  if (eu && k.confianca < 18) demitir(g, r, 'A temporada ficou longe da meta.');
}

export function virarTemporada(g: Game) {
  const r = new Rng(g.rng); encerrarEmprestimos(g, r); const k = g.carreira; const res = g.resumo!; const eu = k.clube;
  const pos: Record<string, number> = {}; for (const lg of ['k1', 'k2'] as const) tabela(g, lg).forEach((x, i) => (pos[x.id] = (i + 1) / g.ligas[lg].length));
  // reputação acompanha o desempenho
  for (const lg of ['k1', 'k2'] as const) { const ord = [...g.ligas[lg]].sort((a, b) => g.clubes[b].rep - g.clubes[a].rep); ord.forEach((id, i) => { const c = g.clubes[id]; const base = CLUBES[id].torcida * 0.4 + CLUBES[id].forca * 0.6; c.rep = clamp(c.rep + ((i + 1) / ord.length - pos[id]) * 4 + (base - c.rep) * 0.12, 35, 92); c.torcida = clamp(c.torcida + (0.5 - pos[id]) * 2.4, 15, 98); }); }
  for (const id of res.sobem) { g.ligas.k2 = g.ligas.k2.filter((x) => x !== id); g.ligas.k1.push(id); g.clubes[id].lg = 'k1'; g.clubes[id].rep += 4; }
  for (const id of res.caem) { g.ligas.k1 = g.ligas.k1.filter((x) => x !== id); g.ligas.k2.push(id); g.clubes[id].lg = 'k2'; g.clubes[id].rep -= 4; }
  const k3 = g.ties.find((x) => x.id === 'k3');
  if (k3) { const sai = k3.venc === k3.b ? k3.a! : k3.b!; if (sai === k3.a) { g.ligas.k2 = g.ligas.k2.map((x) => (x === sai ? k3.b! : x)); g.k3 = [...g.k3.filter((x) => x !== k3.b), sai]; if (sai === eu) demitir(g, r, 'O clube perdeu a vaga na Liga 2.'); }
    for (const p of Object.values(g.jogadores)) if (p.clube === sai) { if (p.base) delete g.jogadores[p.id]; else { p.clube = null; p.num = 0; } } delete g.clubes[sai]; g.convites = g.convites.filter((c) => c.clube !== sai); }
  g.ano++; const dono = k.clube; virarStaff(g, r); crescerSub18(g, r);
  const saiu: string[] = [];
  for (const p of Object.values(g.jogadores)) {
    { const x = p.stc, j = p.st.j + (x?.j ?? 0); if (j) p.hist.unshift({ ano: g.ano - 1, clube: p.clube ?? '', j, g: p.st.g + (x?.g ?? 0), a: p.st.a + (x?.a ?? 0), ...(p.base ? { jr: true } : {}) }); if (p.hist.length > 14) p.hist.length = 14; } p.st = statsZero(); delete p.stc; p.paraEmp = false; p.amarelos = 0; p.susp = 0; p.cond = 100; p.lesao = Math.max(0, p.lesao - 9); delete p.sel; p.moral = clamp(p.moral, 45, 85); const id = g.ano - p.ano;
    if (id >= 35 && r.chance(0.25 + (id - 35) * 0.2 - (p.pos === 'GOL' ? 0.2 : 0))) { if (p.clube === dono && dono) noticia(g, 'geral', `${p.nome} se aposenta`, `Encerra a carreira aos ${idade(p, `${g.ano}-01-01`)} anos.`); delete g.jogadores[p.id]; continue; }
    if (p.clube === REGRAS.militar) { delete g.jogadores[p.id]; continue; }
    if (p.clube && !naLiga(g, p.clube)) { p.contrato = g.ano; continue; }
    if (p.base) { if (id >= REGRAS.jovem.idadeSaida) { saiu.push(p.nome); delete g.jogadores[p.id]; } continue; }
    if (p.clube && p.contrato < g.ano) { if (p.clube === dono) { noticia(g, 'mercado', `${p.nome} está livre`, 'O contrato terminou sem renovação.'); p.clube = null; p.num = 0; } else if (!renovaIA(g, r, p, p.clube)) { p.clube = null; p.num = 0; p.aVenda = p.paraEmp = false; } }
    if (!p.clube && (id > 33 || r.chance(0.3))) delete g.jogadores[p.id];
  }
  if (saiu.length) noticia(g, 'base', 'Garotos liberados', `Passaram da idade da base: ${saiu.join(', ')}.`);
  for (const p of gerarElenco(g, r, REGRAS.militar, 64, g.ano, true)) g.jogadores[p.id] = p;
  montarCalendario(g, r); for (const f of g.copa?.jogos ?? []) delete f.ana; for (const c of Object.values(g.clubes)) delete c.est.uso;
  for (const id of [...g.ligas.k1, ...g.ligas.k2]) {
    const c = g.clubes[id]; c.caixaAno = {}; c.forma = []; c.publico = []; const saiu = vencerPatro(g, c); if (id === dono) { if (saiu.queda.length) noticia(g, 'diretoria', 'Marcas rompem com o clube', `Não patrocinam a Liga 2: ${saiu.queda.join(', ')}.`); if (saiu.fim.length) noticia(g, 'diretoria', 'Patrocínios vencidos', `${saiu.fim.join(', ')}. Negocie novos contratos em Clube → Patrocínios.`); garantirPatro(g, c); } c.tat.xi = c.tat.xi.map((x) => (g.jogadores[x]?.clube === id ? x : '')); c.tat.banco = c.tat.banco.filter((x) => g.jogadores[x]?.clube === id);
    if (id === dono) continue; const v = novoClube({ ...g, prox: 0 } as Game, new Rng(1), id, c.lg).caixa; c.caixa = Math.round(c.caixa * 0.3 + v * 0.7); c.pressaoTec = Math.min(c.pressaoTec, 45);
    preencherPatro(g, r, c); if (id !== REGRAS.militar) reporElenco(g, r, id, forcaAlvo(c));
  }
  girarMercadoStaff(g, r, 0.4); g.ofertas = []; g.negocios = {};
  if (dono) {
    const c = g.clubes[dono]; k.meta = metaDe(g, dono); k.confianca = clamp(k.confianca * 0.6 + 26, 35, 90); g.patroNeg = {}; const nv = captarBase(g, r, dono); completarBase(g, r, dono); const top = [...nv].sort((a, b) => b.pot - a.pot)[0];
    noticia(g, 'base', `Peneira ${g.ano}: ${nv.length} garotos`, `O mais comentado é ${top.nome}, ${top.pos}, ${idadeDe(g, top)} anos.`); noticia(g, 'diretoria', `Temporada ${g.ano}`, `Foco do ano: ${textoFoco(c.lg, c.foco)}. Meta na liga: ${textoMeta(c.lg, k.meta)}. Confira patrocínios e contratos.`);
    // elenco mínimo: a diretoria completa com contratos curtos
    while (elenco(g, dono).length < REGRAS.elenco.min || elenco(g, dono).filter((p) => p.pos === 'GOL').length < 2) { const gol = elenco(g, dono).filter((p) => p.pos === 'GOL').length < 2; const p = novoJogador(g, r, { pos: gol ? 'GOL' : r.pick(['ZAG', 'LD', 'LE', 'VOL', 'MC', 'PD', 'PE', 'ATA']), nat: 'KOR', idade: r.int(20, 26), alvo: forcaAlvo(c) - 6, clube: dono, ano: g.ano }); p.contrato = g.ano; g.jogadores[p.id] = p; }
    c.tat = escalar(g, elenco(g, dono), c.tat);
  } else convidar(g, r, 3);
  definirTetos(g); selecoes(g, r);
  g.rng = r.s;
}
/** Completa saves criados antes da Copa, do Sub-18 e dos focos. Só acrescenta; nada do que já foi jogado muda. */
export function migrar(g: Game): Game { migrarBase(g); migrarPatro(g); migrarStaff(g); g.feitos ??= []; if (!g.vest) { g.vest = vestVazio(); iniciarCasa(g); } if ([...g.ligas.k1, ...g.ligas.k2].some((id) => g.clubes[id].teto === undefined)) definirTetos(g); return g; }
function migrarBase(g: Game): Game {
  if (g.jovem !== undefined) return g; const r = new Rng(g.rng); const hoje = g.turnos[g.turno]?.data ?? `${g.ano}-12-31`; g.copaHist ??= []; g.copa = null; g.jovem = null; definirFocos(g); const eu = g.carreira.clube;
  if (g.fase !== 'liga') { g.rng = r.s; return g; }
  const [q, p] = [`${g.ano}-05-01`, `${g.ano}-06-10`]; if (hoje < q) g.copa = copaEmAndamento(g, r); const vale = (f: number) => (f >= 6 ? hoje < q : hoje < p); g.turnos = [...g.turnos.slice(0, g.turno + 1), ...encaixarCopa(g.ano, g.turnos, somaDias(hoje, 1), (f) => !vale(f)).filter((t) => t.data > hoje)];
  marcarJovem(g.ano, g.turnos); g.jovem = novoJovem(g, r); if (eu) completarBase(g, r, eu); for (const t of g.turnos.slice(0, g.turno)) if (t.jr) rodadaJovem(g, r, t.jr); g.rng = r.s; return g;
}
/** Garotos de mod dos outros clubes: evoluem um ano, os melhores viram profissionais ao passar da idade e os demais saem. */
function crescerSub18(g: Game, r: Rng) {
  if (!g.sub18) return; for (const [id, l] of Object.entries(g.sub18)) { if (!g.clubes[id]) { delete g.sub18[id]; continue; } for (const p of l) for (let i = 0; i < 40; i++) evoluir(r, p, g.ano - 1 - p.ano, 1 + g.clubes[id].academia * 0.08); const fora = l.filter((p) => g.ano - p.ano > REGRAS.jovem.idadeMax).sort((a, b) => b.pot - a.pot); g.sub18[id] = l.filter((p) => !fora.includes(p)); if (id === REGRAS.militar) continue; for (const p of fora.slice(0, 3)) { const q = { ...p, base: false, num: 0, contrato: g.ano + 2, sal: Math.max(36e6, Math.round((salarioDe(ovr(p)) * 0.9) / 1e6) * 1e6) }; g.jogadores[q.id] = q; if (q.pot >= 74) registrar(g, q, null, id, 0, 'livre'); } }
}
export const destaque = (g: Game, id: string) => [...elenco(g, id)].sort((a, b) => ovr(b) - ovr(a))[0];
export type { Coach };
