/** Vestiário: capitão, papel de cada um, conversas, promessas e entrosamento. */
import type { Game, Papel, Player, Promessa, Vestiario } from './types';
import { Rng, clamp, hash } from './rng';
import { idadeDe } from './idade';
import { elenco } from './lineup';
import { nivelStaff } from './comissao';
import { ovr } from './players';
import { noticia } from './noticias';

export type Temper = 'Líder' | 'Calmo' | 'Explosivo' | 'Exigente' | 'Discreto';
export const PAPEIS_ELENCO: Papel[] = ['titular', 'rodizio', 'reserva', 'promessa'];
export const PAPEL_NOMES: Record<Papel, string> = { titular: 'Titular', rodizio: 'Rodízio', reserva: 'Reserva', promessa: 'Promessa' };
export const PAPEL_TXT: Record<Papel, string> = { titular: 'Espera jogar quase sempre.', rodizio: 'Espera entrar com frequência.', reserva: 'Aceita jogar pouco.', promessa: 'Quer minutos de vez em quando para crescer.' };
/** Quanto cada papel espera jogar, de 0 a 100 (100 = todos os minutos). */
const ALVO: Record<Papel, number> = { titular: 60, rodizio: 30, reserva: 4, promessa: 14 }, ORDEM: Record<Papel, number> = { titular: 3, rodizio: 2, promessa: 1, reserva: 0 };
export const PROMESSA = { meta: 4, jogos: 8 };
/** Semana em número crescente, também de um ano para o outro. */
const semanaAbs = (g: Game) => g.ano * 100 + g.turno;
export const vestVazio = (): Vestiario => ({ falou: 0, papel: {}, uso: {}, prom: [], calma: {}, queixa: {} });
export const vestDe = (g: Game) => (g.vest ??= vestVazio());

export function temper(p: Player): Temper {
  const h = hash(`gênio-${p.face}`) % 100; if (p.at.agr >= 72 && h < 55) return 'Explosivo'; return h < 14 ? 'Líder' : h < 42 ? 'Calmo' : h < 54 ? 'Explosivo' : h < 74 ? 'Exigente' : 'Discreto';
}
/** Jogos que ele já fez pelo clube atual. A conta recomeça quando troca de time. */
export const jogosEmCasa = (p: Player) => (p.casa && p.casa[0] === p.clube ? p.casa[1] : 0);
export function somarCasa(p: Player, n = 1) { if (p.clube) p.casa = [p.clube, Math.min(99, jogosEmCasa(p) + n)]; }
/** De 0 a 100: quantos jogos o time que vai a campo tem junto. Entre dois jogadores vale quem está há menos tempo na casa. */
export function entrosamento(g: Game, xi: string[]): number {
  const l = xi.map((x) => g.jogadores[x]).filter(Boolean).map((p) => jogosEmCasa(p)).sort((a, b) => a - b); if (l.length < 2) return 0;
  let s = 0; l.forEach((v, i) => { s += v * (l.length - 1 - i); }); return Math.round(100 * (1 - Math.exp(-s / ((l.length * (l.length - 1)) / 2) / 26)));
}
/** Peso em campo: de −2% a +2%. */
export const pesoEntrosa = (e: number) => clamp((e - 58) * 0.0006, -0.02, 0.02);

export function lideranca(g: Game, p: Player): number { const t = temper(p); return Math.round(clamp(20 + (idadeDe(g, p) - 20) * 3 + Math.min(40, jogosEmCasa(p)) * 0.5 + (t === 'Líder' ? 20 : t === 'Calmo' ? 6 : t === 'Explosivo' ? -10 : 0), 5, 99)); }
const lider = (g: Game, l: Player[]) => (l.length ? l.reduce((a, b) => (lideranca(g, b) > lideranca(g, a) ? b : a)) : null);
/** Quem usa a faixa: o escolhido, se estiver em campo; senão, o maior líder do time. */
export function capitaoDe(g: Game, id: string, xi?: string[]): Player | null {
  const c = g.clubes[id]; if (!c) return null; const l = (xi ?? elenco(g, id).map((p) => p.id)).map((x) => g.jogadores[x]).filter((p) => !!p && p.clube === id); return l.find((p) => p.id === c.cap) ?? lider(g, l);
}
/** Um bom capitão segura o grupo depois da derrota: multiplica a queda de moral. */
export const freioCapitao = (g: Game, id: string, xi: string[]) => { const c = capitaoDe(g, id, xi); return c ? 1 - lideranca(g, c) * 0.004 : 1; };
export interface RespVest { ok: boolean; msg: string }
export function escolherCapitao(g: Game, pid: string): RespVest {
  const eu = g.carreira.clube!, p = g.jogadores[pid], c = g.clubes[eu]; if (!p || p.clube !== eu || p.base) return { ok: false, msg: 'Ele não está no elenco.' }; const ant = capitaoDe(g, eu); if (ant === p) { c.cap = pid; return { ok: true, msg: `${p.nome} continua com a faixa.` }; }
  const novo = lideranca(g, p), velho = ant ? lideranca(g, ant) : 0; c.cap = pid; p.moral = clamp(p.moral + 6, 5, 100); if (ant) ant.moral = clamp(ant.moral - (novo >= velho + 8 ? 3 : 9), 5, 100);
  if (novo < 45) { for (const q of elenco(g, eu)) if (q !== p) q.moral = clamp(q.moral - 1.5, 5, 100); return { ok: true, msg: `${p.nome} é o capitão, mas o grupo estranhou: ele ainda tem pouca voz.` }; }
  return { ok: true, msg: ant && novo < velho + 8 ? `${p.nome} é o capitão. ${ant.nome} não gostou de perder a faixa.` : `${p.nome} é o novo capitão. O grupo aprovou.` };
}

/** O papel que cada um acha que merece, pela força dentro do elenco. */
export function papeisJustos(g: Game, id: string): Record<string, Papel> {
  const o: Record<string, Papel> = {}, l = elenco(g, id).sort((a, b) => ovr(b) - ovr(a)); let n = 0, gk = 0;
  for (const p of l) { const q: Papel = p.pos === 'GOL' ? (gk++ ? 'reserva' : 'titular') : n < 10 ? 'titular' : n < 16 ? 'rodizio' : 'reserva'; if (p.pos !== 'GOL') n++; o[p.id] = ORDEM[q] < 2 && g.ano - p.ano <= 21 && p.pot - ovr(p) >= 8 ? 'promessa' : q; }
  return o;
}
export const papelDe = (g: Game, p: Player, justos = papeisJustos(g, p.clube!)): Papel => vestDe(g).papel[p.id]?.[0] ?? justos[p.id] ?? 'reserva';
export function definirPapel(g: Game, pid: string, papel: Papel): RespVest {
  const v = vestDe(g), p = g.jogadores[pid], justo = papeisJustos(g, p.clube!)[pid], at = papelDe(g, p), ja = v.papel[pid]; if (at === papel) return { ok: true, msg: `${p.nome} já tem esse papel.` };
  if (ja && semanaAbs(g) - ja[1] < 6 && ja[1] <= semanaAbs(g)) return { ok: false, msg: `Você mudou o papel de ${p.nome} há pouco. Espere algumas semanas.` };
  const d = ORDEM[papel] - ORDEM[at]; p.moral = clamp(p.moral + (d > 0 ? 4 : ORDEM[papel] < ORDEM[justo] ? -5 * -d : -1), 5, 100); v.papel[pid] = [papel, semanaAbs(g)];
  return { ok: true, msg: d > 0 ? `${p.nome} gostou: agora é ${PAPEL_NOMES[papel].toLowerCase()} e vai cobrar minutos.` : ORDEM[papel] < ORDEM[justo] ? `${p.nome} aceitou contrariado. Ele acha que merece mais.` : `${p.nome} entendeu o novo papel.` };
}
/** Diferença entre o que espera e o que joga: acima de 12 ele começa a reclamar. */
export function faltaMinutos(g: Game, p: Player, justos?: Record<string, Papel>) { const u = vestDe(g).uso[p.id]; return u === undefined ? 0 : ALVO[papelDe(g, p, justos)] - u; }
export type Humor = 'bem' | 'normal' | 'mal';
export const humor = (p: Player): Humor => (p.moral >= 68 ? 'bem' : p.moral >= 42 ? 'normal' : 'mal');
export const HUMOR_NOMES: Record<Humor, string> = { bem: 'Satisfeito', normal: 'Tranquilo', mal: 'Insatisfeito' };

export type Papo = 'elogiar' | 'cobrar' | 'prometer' | 'explicar';
export const PAPOS: [Papo, string, string][] = [['elogiar', 'Elogiar', 'Funciona melhor com quem vem jogando bem.'], ['cobrar', 'Cobrar', 'Mexe com líderes e exigentes. Pode irritar os outros.'], ['prometer', 'Prometer minutos', `Titular em ${PROMESSA.meta} dos próximos ${PROMESSA.jogos} jogos. Quebrar sai caro.`], ['explicar', 'Explicar a reserva', 'Se ele aceitar, reclama menos por oito semanas.']];
export const podeFalar = (g: Game) => vestDe(g).falou !== semanaAbs(g);
/** Uma conversa particular por semana. O auxiliar ajuda a acertar o tom. */
export function falar(g: Game, pid: string, papo: Papo): RespVest {
  const v = vestDe(g), p = g.jogadores[pid], eu = g.carreira.clube; if (!p || p.clube !== eu || !eu || p.base) return { ok: false, msg: 'Ele não está no elenco.' }; if (!podeFalar(g)) return { ok: false, msg: 'Você já teve a conversa particular desta semana.' };
  if (papo === 'prometer' && v.prom.some((x) => x.pid === pid)) return { ok: false, msg: `Já existe uma promessa em aberto com ${p.nome}.` };
  const r = new Rng(g.rng), t = temper(p), aj = (nivelStaff(g.clubes[eu], 'aux') - 55) * 0.05, m = p.st.j ? p.st.nota / p.st.j : 6.4; v.falou = semanaAbs(g); let d = 0, msg = '';
  if (papo === 'elogiar') { d = (m > 6.7 ? 6 : m > 6.3 ? 3 : 0.5) + (t === 'Discreto' ? 2 : t === 'Exigente' ? -1 : 0) + aj + r.gauss(0, 1); msg = d > 4 ? 'saiu da conversa sorrindo.' : d > 1.5 ? 'agradeceu o elogio.' : 'achou o elogio vazio.'; d = Math.max(-1, d); }
  else if (papo === 'cobrar') { d = ({ Líder: 5, Exigente: 5, Calmo: 1.5, Discreto: -3, Explosivo: -6 })[t] + (m < 6.3 ? 1 : m > 6.8 ? -4 : 0) + aj + r.gauss(0, 1.5); msg = d > 2.5 ? 'aceitou a cobrança e quer responder em campo.' : d > -1 ? 'ouviu calado.' : 'não gostou do tom.'; }
  else if (papo === 'prometer') { d = 9 + (t === 'Exigente' ? 2 : 0); v.prom.push({ pid, tit: 0, jogos: 0 }); msg = `gostou. Precisa ser titular em ${PROMESSA.meta} dos próximos ${PROMESSA.jogos} jogos.`; }
  else { const ok = r.chance(clamp(0.45 + (p.moral - 50) * 0.006 + aj * 0.05 + (t === 'Calmo' || t === 'Discreto' ? 0.2 : t === 'Líder' ? 0.1 : -0.15), 0.1, 0.92)); d = ok ? 2 : -3; if (ok) v.calma[pid] = semanaAbs(g) + 8; msg = ok ? 'entendeu e vai esperar a vez dele.' : 'não se convenceu.'; }
  p.moral = clamp(p.moral + d, 5, 100); g.rng = r.s; return { ok: true, msg: `${p.nome} ${msg}` };
}

/** Depois de cada jogo do usuário: minutos de cada um e promessas. `min` vem do resultado. */
export function vestPosJogo(g: Game, r: Rng, eu: string, min: Record<string, number>, xi: string[]) {
  const v = vestDe(g), fora = (p: Player) => p.lesao > 0 || p.susp > 0 || !!p.sel; const justos = papeisJustos(g, eu);
  for (const p of elenco(g, eu)) { const m = Math.min(1, (min[p.id] ?? 0) / 90); if (!m && fora(p)) continue; const u = v.uso[p.id] ?? ALVO[papelDe(g, p, justos)] + 8; v.uso[p.id] = Math.round((u + (m * 100 - u) * 0.17) * 10) / 10; }
  const fica: Promessa[] = [];
  for (const x of v.prom) {
    const p = g.jogadores[x.pid]; if (!p || p.clube !== eu) continue; const tit = xi.includes(x.pid); if (!tit && fora(p)) { fica.push(x); continue; } x.jogos++; if (tit) x.tit++;
    if (x.tit >= PROMESSA.meta) { p.moral = clamp(p.moral + 8, 5, 100); noticia(g, 'geral', `Promessa cumprida com ${p.nome}`, 'Ele ganhou os minutos combinados e confia mais em você.'); }
    else if (PROMESSA.meta - x.tit > PROMESSA.jogos - x.jogos) {
      p.moral = clamp(p.moral - 20, 5, 100); const am = elenco(g, eu).filter((q) => q !== p && (q.nat !== 'KOR' ? q.nat === p.nat : q.pos === p.pos)).slice(0, 4); for (const q of am) q.moral = clamp(q.moral - 4, 5, 100); const sai = !p.emp && r.chance(temper(p) === 'Exigente' || temper(p) === 'Explosivo' ? 0.6 : 0.25); if (sai) p.aVenda = true;
      noticia(g, 'geral', `${p.nome} cobra a promessa`, sai ? 'Você não deu os jogos combinados. Ele pediu para sair e está à venda.' : `Você não deu os jogos combinados${am.length ? ' e os amigos dele ficaram do lado dele' : ''}.`);
    } else fica.push(x);
  }
  v.prom = fica;
}
/** Uma semana no vestiário do usuário: quem joga menos do que o combinado perde moral e reclama. */
export function vestSemana(g: Game, r: Rng, eu: string) {
  const v = vestDe(g), ag = semanaAbs(g), justos = papeisJustos(g, eu); let falou = false;
  for (const k of ['papel', 'uso', 'calma', 'queixa'] as const) for (const id of Object.keys(v[k])) if (g.jogadores[id]?.clube !== eu) delete v[k][id];
  for (const p of elenco(g, eu)) {
    const f = faltaMinutos(g, p, justos); if (f <= 12 || p.lesao > 0 || p.sel) continue; const t = temper(p); p.moral = clamp(p.moral - Math.min(2.6, f * 0.055) * ((v.calma[p.id] ?? 0) > ag ? 0.35 : 1) * (t === 'Exigente' || t === 'Explosivo' ? 1.25 : t === 'Discreto' ? 0.7 : 1), 5, 100);
    if (falou || p.aVenda || p.moral > 40 || ag - (v.queixa[p.id] ?? 0) < 9 || !r.chance(0.5)) continue; falou = true; v.queixa[p.id] = ag;
    if (p.moral < 20 && !p.emp && !p.aVenda) { p.aVenda = true; noticia(g, 'geral', `${p.nome} pede para sair`, 'Cansou de esperar uma chance e quer ser negociado.'); } else noticia(g, 'geral', `${p.nome} quer jogar mais`, `Ele se vê como ${PAPEL_NOMES[papelDe(g, p, justos)].toLowerCase()}. Converse com ele em Elenco → Vestiário.`);
  }
}
/** Quem precisa de atenção, do mais grave ao menos. */
export function insatisfeitos(g: Game, id: string) { const j = papeisJustos(g, id); return elenco(g, id).filter((p) => p.moral < 42 || (faltaMinutos(g, p, j) > 12 && p.moral < 55)).sort((a, b) => a.moral - b.moral); }
/** Carreira nova ou save antigo: supõe um tempo de casa para quem já estava no elenco. */
export function iniciarCasa(g: Game) { for (const p of Object.values(g.jogadores)) if (p.clube && !p.base && !p.casa) p.casa = [p.clube, 4 + (hash(`casa-${p.id}`) % 40)]; }
