import type { Game, Negocio, Player } from './types';
import { Rng, clamp } from './rng';
import { REGRAS } from '../data/rules';
import { elenco, estrangeiro, limiteEst, sub22 } from './lineup';
import { CLUBES } from '../data/clubs';
import { cabeNaFolha } from './finance';
import { hoje, idadeDe } from './idade';
import { descontoOlheiro } from './comissao';
import { noticia } from './noticias';
import { minimoPos, vontade } from './transferencias';
export { noticia };
import { naLiga } from './clube';
import { novoJogador, numerar, ovr, salarioDe, statsZero, valorDe, POSICOES } from './players';
import { lancar } from './finance';
import { curtoClube } from './names';
import { won } from './fmt';
import { sortearNacao } from '../data/nations';

export const dataAtual = hoje;
export const janelaAberta = (g: Game) => { const d = dataAtual(g).slice(5); return g.fase === 'liga' && REGRAS.janelas.some(([a, b]) => d >= a && d <= b); };
const dm = (x: string) => `${x.slice(3)}/${x.slice(0, 2)}`;
/** Frase curta sobre a janela: quando fecha ou quando abre. */
export function textoJanela(g: Game) { const d = dataAtual(g).slice(5); const at = REGRAS.janelas.find(([a, b]) => d >= a && d <= b); if (at && janelaAberta(g)) return `Janela aberta até ${dm(at[1])}`; const px = REGRAS.janelas.find(([a]) => a > d); return `Janela fechada: abre em ${dm((px ?? REGRAS.janelas[0])[0])}`; }

/** Guarda um negócio fechado para a lista do Mercado. */
export function registrar(g: Game, p: Player, de: string | null, para: string | null, valor: number, tipo: Negocio['tipo']) { (g.feitos ??= []).unshift({ ano: g.ano, turno: g.turno, pid: p.id, nome: p.nome, de, para, valor, tipo }); if (g.feitos.length > 240) g.feitos.length = 240; }
/** Quanto o clube dono pede: importância no elenco, falta de substituto, prazo do contrato, moral, caixa do clube e quem está comprando. */
export function pedida(g: Game, p: Player, para: string | null = g.carreira.clube): number {
  if (!p.clube) return 0; const c = g.clubes[p.clube], o = ovr(p), l = elenco(g, p.clube); const i = l.filter((x) => ovr(x) > o).length, sub = l.filter((x) => x !== p && x.pos === p.pos).reduce((m, x) => Math.max(m, ovr(x)), 0);
  let f = i < 5 ? 1.6 : i < 11 ? 1.35 : i < 18 ? 1.08 : 0.9; if (o - sub > 5) f *= 1.12; const anos = p.contrato - g.ano; f *= anos <= 0 ? (hoje(g).slice(5) > '06-30' ? 0.5 : 0.65) : anos === 1 ? 0.88 : 1.05; if (p.aVenda) f *= 0.8; if (p.moral < 35) f *= 0.9; if (c && c.caixa < 0) f *= 0.85;
  if (para && (CLUBES[p.clube]?.rival === para || CLUBES[para]?.rival === p.clube)) f *= 1.35; if (para && para === g.carreira.clube) f *= 1 - descontoOlheiro(g.clubes[para]); return Math.round((valorDe(p, hoje(g)) * f) / 1e7) * 1e7;
}
export type Resposta = { ok: boolean; tipo: 'aceita' | 'contra' | 'recusa'; valor?: number; msg: string };
export function propor(g: Game, pid: string, valor: number): Resposta {
  const p = g.jogadores[pid], c = g.carreira.clube!; const club = g.clubes[c];
  if (!janelaAberta(g)) return { ok: false, tipo: 'recusa', msg: 'A janela de transferências está fechada.' };
  if (p.clube === REGRAS.militar) return { ok: false, tipo: 'recusa', msg: 'Ele está no serviço militar e não pode ser negociado.' };
  if (p.emp) return { ok: false, tipo: 'recusa', msg: `Ele está emprestado pelo ${curtoClube(p.emp.dono)} até dezembro.` };
  if (p.clube && !naLiga(g, p.clube)) return { ok: false, tipo: 'recusa', msg: 'O clube dele só negocia fora da temporada.' };
  if (elenco(g, c).length >= REGRAS.elenco.max) return { ok: false, tipo: 'recusa', msg: `Seu elenco já tem ${REGRAS.elenco.max} jogadores.` };
  if (valor > club.caixa) return { ok: false, tipo: 'recusa', msg: 'O clube não tem esse valor em caixa.' };
  if (!p.clube) { g.negocios[pid] = 1; return { ok: true, tipo: 'aceita', valor: 0, msg: 'Jogador livre: é só acertar o salário.' }; }
  if ((g.negocios['x' + pid] ?? 0) >= 3) return { ok: false, tipo: 'recusa', msg: `O ${curtoClube(p.clube)} encerrou a conversa por esta semana.` };
  const ask = pedida(g, p);
  if (valor >= ask * 0.96) { g.negocios[pid] = Math.max(1, valor); return { ok: true, tipo: 'aceita', valor, msg: `O ${curtoClube(p.clube)} aceitou ${won(valor)}. Agora acerte com o jogador.` }; }
  g.negocios['x' + pid] = (g.negocios['x' + pid] ?? 0) + 1;
  if (valor >= ask * 0.65) return { ok: false, tipo: 'contra', valor: ask, msg: `Eles gostaram da conversa, mas pedem ${won(ask)}.` };
  return { ok: false, tipo: 'recusa', msg: 'Proposta muito abaixo do que eles esperam.' };
}
/** Salário pedido para assinar ou renovar. */
export function pedidaSalario(g: Game, p: Player, clube: string): number {
  const d = p.clube && p.clube !== clube ? (g.clubes[p.clube].rep - g.clubes[clube].rep) * 0.012 : p.clube === clube ? 0.04 + (60 - p.moral) * 0.003 : -0.05;
  const b = Math.max(p.sal * (p.clube ? 1.02 : 0.8), salarioDe(ovr(p))); return Math.max(36e6, Math.round((b * (1 + clamp(d, -0.1, 0.5))) / 1e6) * 1e6);
}
export function assinar(g: Game, pid: string, sal: number, anos: number): Resposta {
  const p = g.jogadores[pid], id = g.carreira.clube!, c = g.clubes[id]; const val = g.negocios[pid];
  if (val === undefined) return { ok: false, tipo: 'recusa', msg: 'Acerte primeiro com o clube dele.' };
  if (ovr(p) > 60 && vontade(g, p, id) < -0.75) return { ok: false, tipo: 'recusa', msg: `${p.nome} não quer a mudança: ${CLUBES[p.clube!]?.rival === id ? 'não joga no rival' : 'prefere ficar onde está'}.` };
  const q = pedidaSalario(g, p, id); if (sal < q * 0.96) return { ok: false, tipo: 'contra', valor: q, msg: `Ele quer pelo menos ${won(q)} por ano.` };
  const preco = p.clube ? val : 0; if (preco > c.caixa) return { ok: false, tipo: 'recusa', msg: 'O clube não tem esse valor em caixa.' }; const orc = cabeNaFolha(g, id, sal); if (orc) return { ok: false, tipo: 'recusa', msg: orc };
  const de = p.clube; transferir(g, p, id, preco); p.sal = sal; p.contrato = g.ano + anos - 1; p.moral = 80; delete g.negocios[pid]; registrar(g, p, de, id, preco, de ? 'compra' : 'livre');
  noticia(g, 'mercado', `${p.nome} é do ${curtoClube(id)}`, de ? `Contratado junto ao ${curtoClube(de)} por ${won(preco)}.` : 'Chega sem custo de transferência.');
  return { ok: true, tipo: 'aceita', msg: `${p.nome} assinou até ${p.contrato}!` };
}
export function transferir(g: Game, p: Player, para: string | null, preco: number) {
  if (p.clube && preco) lancar(g.clubes[p.clube], 'Venda de jogadores', preco); if (para && preco) lancar(g.clubes[para], 'Compra de jogadores', -preco);
  const de = p.clube; p.clube = para; p.aVenda = false; p.paraEmp = false; delete p.emp; p.base = false; p.num = 0; if (para) numerar(elenco(g, para));
  if (de) limparTatica(g, de, p.id); g.ofertas = g.ofertas.filter((o) => o.pid !== p.id);
}
export function limparTatica(g: Game, id: string, pid: string) { const t = g.clubes[id]?.tat; if (!t) return; t.xi = t.xi.map((x) => (x === pid ? '' : x)); t.banco = t.banco.filter((x) => x !== pid); }
export function renovar(g: Game, pid: string, anos: number): Resposta {
  const p = g.jogadores[pid]; if (p.emp && p.emp.dono !== g.carreira.clube) return { ok: false, tipo: 'recusa', msg: 'Ele pertence a outro clube.' }; const q = pedidaSalario(g, p, p.clube!); if (p.moral < 30) return { ok: false, tipo: 'recusa', msg: `${p.nome} está insatisfeito e não quer renovar agora.` }; const orc = cabeNaFolha(g, g.carreira.clube!, q - p.sal); if (orc) return { ok: false, tipo: 'recusa', msg: orc };
  p.sal = q; p.contrato = g.ano + anos; p.moral = Math.min(100, p.moral + 6); return { ok: true, tipo: 'aceita', msg: `${p.nome} renovou até ${p.contrato} por ${won(q)} ao ano.` };
}
export const multaRescisao = (g: Game, p: Player) => Math.round((p.sal * Math.max(0.3, (p.contrato - g.ano + 1) * 0.5)) / 1e6) * 1e6;
export function dispensar(g: Game, pid: string): Resposta {
  const p = g.jogadores[pid], id = p.clube!; if (p.emp) return devolver(g, pid); if (!p.base && elenco(g, id).length <= REGRAS.elenco.min) return { ok: false, tipo: 'recusa', msg: `O elenco precisa ter ao menos ${REGRAS.elenco.min} jogadores.` };
  const m = p.base ? 0 : multaRescisao(g, p); if (m) lancar(g.clubes[id], 'Rescisões', -m); transferir(g, p, null, 0); if (!p.base) registrar(g, p, id, null, 0, 'saida'); return { ok: true, tipo: 'aceita', msg: `${p.nome} foi liberado.` };
}
export function promover(g: Game, pid: string): Resposta {
  const p = g.jogadores[pid]; if (elenco(g, p.clube!).length >= REGRAS.elenco.max) return { ok: false, tipo: 'recusa', msg: 'O elenco profissional está cheio.' };
  if (p.st.j) p.hist.unshift({ ano: g.ano, clube: p.clube!, j: p.st.j, g: p.st.g, a: p.st.a, jr: true }); p.st = statsZero(); p.num = 0; p.base = false; p.contrato = g.ano + 2; p.sal = Math.max(36e6, Math.round(salarioDe(ovr(p)) * 0.9 / 1e6) * 1e6); p.moral = 90; numerar(elenco(g, p.clube!));
  noticia(g, 'base', `${p.nome} sobe para o profissional`, `O garoto de ${idadeDe(g, p)} anos assinou até ${p.contrato}.`); return { ok: true, tipo: 'aceita', msg: `${p.nome} agora é profissional!` };
}
export function responderOferta(g: Game, id: number, aceita: boolean): Resposta {
  const o = g.ofertas.find((x) => x.id === id); if (!o) return { ok: false, tipo: 'recusa', msg: 'A oferta expirou.' }; const p = g.jogadores[o.pid];
  if (!aceita) { g.ofertas = g.ofertas.filter((x) => x !== o); if (o.valor > p.valor * 1.3) p.moral = Math.max(20, p.moral - 5); return { ok: true, tipo: 'recusa', msg: 'Oferta recusada.' }; }
  if (elenco(g, p.clube!).length <= REGRAS.elenco.min) return { ok: false, tipo: 'recusa', msg: 'Seu elenco está no tamanho mínimo.' };
  if (o.emp) { emprestar(g, p, o.de, o.valor, o.emp.opcao, o.emp.pct); return { ok: true, tipo: 'aceita', msg: `${p.nome} vai jogar no ${curtoClube(o.de)} até dezembro.` }; }
  const eu = p.clube; transferir(g, p, o.de, o.valor); registrar(g, p, eu, o.de, o.valor, 'compra'); p.contrato = g.ano + 2; noticia(g, 'mercado', `${p.nome} vendido`, `O ${curtoClube(o.de)} pagou ${won(o.valor)}.`); return { ok: true, tipo: 'aceita', msg: `Negócio fechado por ${won(o.valor)}.` };
}

// ------------------------------------------------------------------ empréstimos
const E = REGRAS.emprestimo; const nao = (msg: string): Resposta => ({ ok: false, tipo: 'recusa', msg });
/** Taxa pedida pelo dono para ceder o jogador até dezembro. */
export const pedidaEmprestimo = (g: Game, p: Player, comOpcao: boolean) => Math.max(1e7, Math.round((p.valor * (sub22(p, g.ano) ? E.taxaJovem : E.taxa) * (comOpcao ? E.extraOpcao : 1)) / 1e7) * 1e7);
export const precoOpcao = (g: Game, p: Player) => Math.round((pedida(g, p) * E.precoOpcao) / 1e7) * 1e7;
export function emprestar(g: Game, p: Player, para: string, taxa: number, opcao: number | null, pct: number) {
  const dono = p.clube!; if (taxa) { lancar(g.clubes[dono], 'Empréstimos', taxa); lancar(g.clubes[para], 'Empréstimos', -taxa); } transferir(g, p, para, 0); p.emp = { dono, ate: g.ano, opcao, pct }; p.contrato = Math.max(p.contrato, g.ano); p.moral = Math.max(p.moral, 70); registrar(g, p, dono, para, taxa, 'emprestimo');
  const eu = g.carreira.clube; if (dono === eu || para === eu || ovr(p) > 66) noticia(g, 'mercado', `${p.nome} emprestado`, `O ${curtoClube(dono)} cede o jogador ao ${curtoClube(para)} até dezembro${opcao ? `, com opção de compra por ${won(opcao)}` : ''}.`);
}
/** O usuário pede um jogador emprestado. */
export function pedirEmprestimo(g: Game, pid: string, o: { taxa: number; opcao: boolean; pct: number }): Resposta {
  const p = g.jogadores[pid], eu = g.carreira.clube!, c = g.clubes[eu]; if (!janelaAberta(g)) return nao('A janela de transferências está fechada.'); if (!p.clube) return nao('Ele está sem contrato: é só contratar.');
  if (p.clube === REGRAS.militar) return nao('Ele está no serviço militar e não pode ser negociado.'); if (p.emp) return nao('Ele já está emprestado.'); if (!naLiga(g, p.clube) || p.base) return nao('O clube não aceita emprestar este jogador.');
  if (elenco(g, eu).length >= REGRAS.elenco.max) return nao(`Seu elenco já tem ${REGRAS.elenco.max} jogadores.`); if (elenco(g, eu).filter((x) => x.emp).length >= E.maxRecebidos) return nao(`Você já tem ${E.maxRecebidos} jogadores emprestados.`);
  if ((g.negocios['x' + pid] ?? 0) >= 3) return nao(`O ${curtoClube(p.clube)} encerrou a conversa por esta semana.`); const l = elenco(g, p.clube).sort((a, b) => ovr(b) - ovr(a)); if (l.indexOf(p) < 11 && !p.aVenda) return nao(`O ${curtoClube(p.clube)} conta com ele como titular e não empresta.`); if (l.length <= REGRAS.elenco.min) return nao('O elenco deles está curto demais para emprestar.');
  if (g.clubes[p.clube].rep - c.rep > 32 && ovr(p) > 68) return nao(`${p.nome} prefere brigar por espaço onde está.`); if (o.taxa > c.caixa) return nao('O clube não tem esse valor em caixa.'); const orc = cabeNaFolha(g, eu, p.sal * o.pct); if (orc) return nao(orc);
  // pagar menos salário encarece a taxa
  const ask = Math.round((pedidaEmprestimo(g, p, o.opcao) + p.sal * (1 - o.pct) * 0.6) / 1e7) * 1e7; if (o.taxa >= ask * 0.95) { emprestar(g, p, eu, o.taxa, o.opcao ? precoOpcao(g, p) : null, o.pct); return { ok: true, tipo: 'aceita', msg: `${p.nome} chega por empréstimo até dezembro!` }; }
  g.negocios['x' + pid] = (g.negocios['x' + pid] ?? 0) + 1; return o.taxa >= ask * 0.5 ? { ok: false, tipo: 'contra', valor: ask, msg: `Para esse acordo, eles pedem taxa de ${won(ask)}.` } : nao('A taxa oferecida está muito abaixo do que eles esperam.');
}
export function exercerOpcao(g: Game, pid: string): Resposta {
  const p = g.jogadores[pid], e = p.emp; if (!e?.opcao) return nao('Este empréstimo não tem opção de compra.'); const para = p.clube!, c = g.clubes[para]; if (e.opcao > c.caixa) return nao('O clube não tem esse valor em caixa.'); if (para === g.carreira.clube) { const orc = cabeNaFolha(g, para, pedidaSalario(g, p, para) - p.sal * e.pct); if (orc) return nao(orc); }
  const { dono, opcao } = e, num = p.num; lancar(g.clubes[dono], 'Venda de jogadores', opcao); lancar(c, 'Compra de jogadores', -opcao); delete p.emp; p.sal = pedidaSalario(g, p, para); p.contrato = g.ano + 2; p.num = num; registrar(g, p, dono, para, opcao, 'compra');
  if (para === g.carreira.clube || dono === g.carreira.clube) noticia(g, 'mercado', `${p.nome} comprado em definitivo`, `O ${curtoClube(para)} exerceu a opção e pagou ${won(opcao)} ao ${curtoClube(dono)}.`); return { ok: true, tipo: 'aceita', msg: `${p.nome} agora é do ${curtoClube(para)}, com contrato até ${p.contrato}.` };
}
/** Fim do empréstimo: volta ao dono. */
export function devolver(g: Game, pid: string): Resposta {
  const p = g.jogadores[pid], e = p.emp; if (!e) return nao('Ele não está emprestado.'); const de = p.clube!; if (de === g.carreira.clube && g.fase === 'liga' && elenco(g, de).length <= REGRAS.elenco.min) return nao(`O elenco precisa ter ao menos ${REGRAS.elenco.min} jogadores.`);
  transferir(g, p, g.clubes[e.dono] ? e.dono : null, 0); return { ok: true, tipo: 'aceita', msg: `${p.nome} voltou ao ${curtoClube(e.dono)}.` };
}
/** Virada do ano: quem recebe decide a opção e os demais voltam. Clubes da IA compram quem rendeu e cabe no caixa. */
export function encerrarEmprestimos(g: Game, r: Rng) {
  const eu = g.carreira.clube; for (const p of Object.values(g.jogadores)) {
    const e = p.emp; if (!e) continue; const j = p.st.j + (p.stc?.j ?? 0); if (j) p.hist.unshift({ ano: g.ano, clube: p.clube!, j, g: p.st.g + (p.stc?.g ?? 0), a: p.st.a + (p.stc?.a ?? 0) }); p.st = statsZero(); delete p.stc;
    if (e.opcao && p.clube !== eu && j >= 14 && g.clubes[p.clube!].caixa > e.opcao * 1.2 && r.chance(0.6)) { exercerOpcao(g, p.id); continue; }
    const de = p.clube; devolver(g, p.id); if (de === eu || e.dono === eu) noticia(g, 'mercado', `Fim do empréstimo: ${p.nome}`, `O jogador volta ao ${curtoClube(e.dono)}.`);
  }
}
// ------------------------------------------------------------------ camisa
/** Troca o número. Se já tiver dono no elenco, os dois trocam entre si. */
export function mudarCamisa(g: Game, pid: string, n: number): Resposta {
  const p = g.jogadores[pid]; if (!Number.isInteger(n) || n < 1 || n > 99) return nao('Escolha um número de 1 a 99.'); const o = Object.values(g.jogadores).find((x) => x.clube === p.clube && !!x.base === !!p.base && x.num === n && x !== p); if (o) o.num = p.num; p.num = n;
  return { ok: true, tipo: 'aceita', msg: o ? `${p.nome} fica com a ${n} e ${o.nome} com a ${o.num}.` : `${p.nome} agora veste a ${n}.` };
}

/** Mantém elencos da IA completos e próximos da força que o clube sustenta. */
export function reporElenco(g: Game, r: Rng, id: string, alvo: number) {
  let el = elenco(g, id); const livres = Object.values(g.jogadores).filter((p) => !p.clube);
  for (const pos of POSICOES) while (el.filter((p) => p.pos === pos).length < minimoPos[pos] + (pos === 'GOL' ? 1 : 0)) {
    const l = livres.filter((p) => !p.clube && p.pos === pos && Math.abs(ovr(p) - alvo) < 7)[0];
    if (l) { l.clube = id; l.contrato = g.ano + r.int(0, 2); l.sal = salarioDe(ovr(l)); l.num = 0; } else { const p = novoJogador(g, r, { pos, nat: 'KOR', idade: r.int(19, 25), alvo: alvo + r.gauss(-2, 3), clube: id, ano: g.ano }); g.jogadores[p.id] = p; }
    el = elenco(g, id);
  }
  for (let i = 0; i < 9; i++) {
    const t = el.map(ovr).sort((a, b) => b - a).slice(0, 15); const m = t.reduce((a, b) => a + b, 0) / t.length;
    if (m < alvo - 0.6) { const est = el.filter(estrangeiro).length < limiteEst(g, id) && r.chance(0.6); const pos = r.pick(POSICOES.filter((x) => x !== 'GOL')); const p = novoJogador(g, r, { pos, nat: est ? sortearNacao(r) : 'KOR', idade: r.int(21, 29), alvo: alvo + r.range(2, 6), clube: id, ano: g.ano }); g.jogadores[p.id] = p; const pior = el.filter((x) => x.pos === pos && !x.emp).sort((a, b) => ovr(a) - ovr(b))[0]; if (pior && el.length > 28) { pior.clube = null; pior.aVenda = pior.paraEmp = false; } }
    else if (m > alvo + 2.2) { const v = el.filter((x) => g.ano - x.ano < 30 && !x.emp).sort((a, b) => ovr(b) - ovr(a))[r.int(0, 2)]; if (!v) break; noticia(g, 'mercado', `${v.nome} vai para o exterior`, `O destaque deixa o ${curtoClube(id)}.`); registrar(g, v, id, null, 0, 'saida'); delete g.jogadores[v.id]; }
    else break; el = elenco(g, id);
  }
  while (el.length < 27) { const p = novoJogador(g, r, { pos: r.pick(POSICOES), nat: 'KOR', idade: r.int(18, 20), alvo: alvo - r.range(7, 13), clube: id, ano: g.ano }); g.jogadores[p.id] = p; el = elenco(g, id); }
  if (el.length > 32) for (const p of [...el].sort((a, b) => ovr(a) - ovr(b))) { if (elenco(g, id).length <= 30) break; if (elenco(g, id).filter((x) => x.pos === p.pos).length > minimoPos[p.pos] + 1 && g.ano - p.ano > 20 && !p.emp) { p.clube = null; } }
  numerar(elenco(g, id));
}
