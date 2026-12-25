/** Comissão técnica: peso no time, contratos e contratações (livres ou de outros clubes). */
import type { ClubState, Game, Staff, StaffRole } from './types';
import { Rng, clamp, hash } from './rng';
import { CLUBES } from '../data/clubs';
import { REGRAS } from '../data/rules';
import { cabeNaFolha, lancar } from './finance';
import { naLiga } from './clube';
import { hoje, idade } from './idade';
import { curtoClube } from './names';
import { novoStaff, PAPEIS, STAFF_NOMES } from './players';
import { noticia } from './noticias';
import { won } from './fmt';

/** Nível de quem improvisa em um cargo vago. */
export const VAGO = 20;
/** Nível em que o profissional não ajuda nem atrapalha. */
export const NEUTRO = 55;
export const membro = (c: ClubState | undefined, role: StaffRole) => c?.comissao.find((s) => s.role === role);
export const nivelStaff = (c: ClubState | undefined, role: StaffRole) => membro(c, role)?.nivel ?? VAGO;

/** Efeito em campo, igual para todos os clubes. `rend` e `gol` multiplicam atributos; `fol`, `les` e `cura` multiplicam cansaço, risco e tempo de lesão. */
export interface Efeito { rend: number; gol: number; fol: number; les: number; cura: number; aux: number }
export function efeitoComissao(c: ClubState | undefined): Efeito {
  const n = (r: StaffRole) => nivelStaff(c, r) - NEUTRO; return { rend: 1 + n('aux') * 0.0007, gol: 1 + n('gol') * 0.001, fol: 1 - n('prep') * 0.0032, les: clamp(1 - n('prep') * 0.008, 0.6, 1.4), cura: 1 - n('med') * 0.006, aux: nivelStaff(c, 'aux') };
}
/** No Sub-18 quem manda é o treinador da base. */
export function efeitoBase(c: ClubState | undefined): Efeito { const n = nivelStaff(c, 'base') - NEUTRO; return { rend: 1 + n * 0.0009, gol: 1, fol: 1, les: 1, cura: 1, aux: nivelStaff(c, 'base') }; }
const pct = (v: number, txt: string) => { const x = Math.round(Math.abs(v) * 1000) / 10; return x < 0.1 ? 'Efeito neutro' : `${v > 0 ? '+' : '−'}${x.toLocaleString('pt-BR')}% ${txt}`; };
/** Peso do cargo em palavras e números, para as telas. `bom` diz se ajuda. */
export function pesoStaff(c: ClubState | undefined, role: StaffRole): { txt: string; bom: boolean } {
  const e = efeitoComissao(c), n = nivelStaff(c, role); const bom = n >= NEUTRO;
  switch (role) {
    case 'aux': return { bom, txt: pct(e.rend - 1, 'no rendimento do time inteiro') };
    case 'gol': return { bom, txt: pct(e.gol - 1, 'no nível dos goleiros') };
    case 'prep': return { bom, txt: `${pct(1 - e.fol, 'de fôlego em campo')}; risco de lesão ${e.les <= 1 ? '−' : '+'}${Math.round(Math.abs(1 - e.les) * 100)}%` };
    case 'med': return { bom, txt: `Lesões ${Math.round(Math.abs(1 - e.cura) * 100)}% mais ${e.cura <= 1 ? 'curtas' : 'longas'}` };
    case 'olh': { const d = descontoOlheiro(c); return { bom: d >= 0, txt: `Compras ${Math.round(Math.abs(d) * 1000) / 10}% mais ${d >= 0 ? 'baratas' : 'caras'}` .replace('.', ',') }; }
    case 'base': return { bom, txt: `${pct(efeitoBase(c).rend - 1, 'no rendimento do Sub-18')}` };
  }
}
/** O olheiro sabe quanto cada jogador vale de verdade e negocia melhor. */
export const descontoOlheiro = (c: ClubState | undefined) => (nivelStaff(c, 'olh') - NEUTRO) * 0.0018;

export type Resp = { ok: boolean; msg: string; valor?: number };
const nao = (msg: string, valor?: number): Resp => ({ ok: false, msg, valor }); const arred = (v: number) => Math.round(v / 1e6) * 1e6;
const restam = (g: Game, s: Staff) => Math.max(0, (s.contrato ?? g.ano) - g.ano) + 1 - Math.min(1, g.turno / Math.max(1, g.turnos.length));
/** Custo de demitir: metade do que ainda falta receber. */
export const rescisaoStaff = (g: Game, s: Staff) => arred(s.sal * restam(g, s) * 0.5);
/** Compensação pedida pelo clube atual. Rival cobra mais. */
export const multaStaff = (g: Game, s: Staff, de: string, para: string) => arred(s.sal * (0.35 + restam(g, s) * 0.75) * (CLUBES[de]?.rival === para || CLUBES[para]?.rival === de ? 1.5 : 1));
/** Salário pedido: quem está empregado quer aumento, e mais ainda para descer de nível. */
export function pedidaStaff(g: Game, s: Staff, de: string | null, para: string) {
  const r = g.clubes[para].rep; if (!de) return arred(s.sal * 0.95); if (de === para) return arred(s.sal * 1.06); return arred(s.sal * (1.12 + clamp((g.clubes[de].rep - r) * 0.02, -0.06, 0.5)));
}
/** Encontra um profissional pelo código, com o clube em que trabalha (null = livre). */
export function acharStaff(g: Game, id: string): { s: Staff; de: string | null } | null {
  const l = g.staffMerc.find((s) => s.id === id); if (l) return { s: l, de: null }; for (const c of Object.values(g.clubes)) { const s = c.comissao.find((x) => x.id === id); if (s) return { s, de: c.id }; } return null;
}
/** Todos os que podem ser contratados para o cargo, livres primeiro. */
export function candidatos(g: Game, role: StaffRole): { s: Staff; de: string | null }[] {
  const eu = g.carreira.clube; const ord = (a: { s: Staff }, b: { s: Staff }) => b.s.nivel - a.s.nivel;
  return [...g.staffMerc.filter((s) => s.role === role).map((s) => ({ s, de: null as string | null })).sort(ord), ...[...g.ligas.k1, ...g.ligas.k2].filter((id) => id !== eu && id !== REGRAS.militar).flatMap((id) => g.clubes[id].comissao.filter((s) => s.role === role).map((s) => ({ s, de: id as string | null }))).sort(ord)];
}
function sair(c: ClubState, s: Staff) { c.comissao = c.comissao.filter((x) => x !== s); }
function liberar(g: Game, s: Staff) { delete s.contrato; g.staffMerc.push(s); }
export function contratarStaff(g: Game, sid: string, sal: number, anos: number): Resp {
  const eu = g.carreira.clube; if (!eu) return nao('Assuma um clube primeiro.'); const c = g.clubes[eu], a = acharStaff(g, sid); if (!a || a.de === eu) return nao('Este profissional não está mais disponível.'); const { s, de } = a;
  if (de === REGRAS.militar || (de && !naLiga(g, de))) return nao('Ele não pode sair do clube atual.'); if ((g.negocios['s' + sid] ?? 0) >= 3) return nao(`${s.nome} encerrou a conversa por esta semana.`);
  if (de && g.clubes[de].rep - c.rep > 20 && s.nivel > 60) return nao(`${s.nome} prefere continuar em um clube maior.`);
  const quer = pedidaStaff(g, s, de, eu); if (sal < quer * 0.96) { g.negocios['s' + sid] = (g.negocios['s' + sid] ?? 0) + 1; return nao(`${s.nome} quer pelo menos ${won(quer)} por ano.`, quer); }
  const at = membro(c, s.role), multa = de ? multaStaff(g, s, de, eu) : 0, resc = at ? rescisaoStaff(g, at) : 0; if (multa + resc > c.caixa) return nao(`Faltam ${won(multa + resc - c.caixa)} em caixa para a operação.`); const f = cabeNaFolha(g, eu, sal - (at?.sal ?? 0)); if (f) return nao(f);
  if (at) { if (resc) lancar(c, 'Rescisões', -resc); sair(c, at); liberar(g, at); }
  if (de) { lancar(c, 'Contratação de comissão', -multa); lancar(g.clubes[de], 'Saída de comissão', multa); sair(g.clubes[de], s); } else g.staffMerc = g.staffMerc.filter((x) => x !== s);
  s.sal = sal; s.contrato = g.ano + anos - 1; c.comissao = [...c.comissao, s].sort((x, y) => PAPEIS.indexOf(x.role) - PAPEIS.indexOf(y.role)); delete g.negocios['s' + sid];
  noticia(g, 'geral', `${s.nome} na comissão`, `${STAFF_NOMES[s.role]}, ${de ? `sai do ${curtoClube(de)} por ${won(multa)}` : 'estava sem clube e chega sem custo'}. Contrato até ${s.contrato}.`); return { ok: true, msg: `${s.nome} assinou até ${s.contrato}.` };
}
export function demitirStaff(g: Game, role: StaffRole): Resp {
  const c = g.clubes[g.carreira.clube!], s = membro(c, role); if (!s) return nao('O cargo já está vago.'); const m = rescisaoStaff(g, s); if (m > c.caixa) return nao('O clube não tem caixa para a rescisão.'); if (m) lancar(c, 'Rescisões', -m); sair(c, s); liberar(g, s); return { ok: true, msg: `${s.nome} deixou o clube. O cargo ficou vago.` };
}
export function renovarStaff(g: Game, role: StaffRole, anos: number): Resp {
  const eu = g.carreira.clube!, c = g.clubes[eu], s = membro(c, role); if (!s) return nao('O cargo está vago.'); const q = pedidaStaff(g, s, eu, eu), f = cabeNaFolha(g, eu, q - s.sal); if (f) return nao(f); s.sal = q; s.contrato = g.ano + anos; return { ok: true, msg: `${s.nome} renovou até ${s.contrato}.` };
}
/** Mantém de três a seis nomes livres por cargo; parte da lista gira com o tempo. */
export function girarMercadoStaff(g: Game, r: Rng, troca = 0.35) {
  g.staffMerc = g.staffMerc.filter((s) => !r.chance(troca)); for (const p of PAPEIS) { let l = g.staffMerc.filter((s) => s.role === p); if (l.length > 6) { const fica = new Set([...l].sort((a, b) => b.nivel - a.nivel).slice(0, 6)); g.staffMerc = g.staffMerc.filter((s) => s.role !== p || fica.has(s)); l = [...fica]; } for (let i = l.length; i < 3; i++) g.staffMerc.push(novoStaff(g, r, p, r.gauss(54, 14), g.ano)); }
}
const alvoStaff = (c: ClubState) => 28 + c.rep * 0.42;
/** Clubes da IA preenchem vagas e, de vez em quando, melhoram um cargo fraco com alguém livre ou de um clube menor. */
export function comissaoIA(g: Game, r: Rng) {
  const eu = g.carreira.clube; const ids = [...g.ligas.k1, ...g.ligas.k2].filter((x) => x !== eu);
  for (const id of ids) {
    const c = g.clubes[id]; const vagos = PAPEIS.filter((p) => !membro(c, p)); const fraco = !vagos.length && id !== REGRAS.militar && r.chance(0.025) ? PAPEIS.filter((p) => nivelStaff(c, p) < alvoStaff(c) - 4)[0] : undefined; const p = vagos[0] ?? fraco; if (!p) continue; const at = membro(c, p);
    const lim = alvoStaff(c) + 14; const l = g.staffMerc.filter((s) => s.role === p && s.nivel <= lim && s.nivel > (at?.nivel ?? alvoStaff(c) - 16)).sort((a, b) => b.nivel - a.nivel);
    let s = l[0]; if (s) g.staffMerc = g.staffMerc.filter((x) => x !== s);
    else { const m = ids.filter((x) => x !== id && x !== REGRAS.militar && g.clubes[x].rep < c.rep - 6).map((x) => ({ x, s: membro(g.clubes[x], p) })).filter((q) => q.s && q.s.nivel > (at?.nivel ?? 0) + 4 && q.s.nivel <= lim && multaStaff(g, q.s, q.x, id) < c.caixa * 0.1).sort((a, b) => b.s!.nivel - a.s!.nivel)[0]; if (m && r.chance(0.5)) { s = m.s!; const v = multaStaff(g, s, m.x, id); lancar(c, 'Contratação de comissão', -v); lancar(g.clubes[m.x], 'Saída de comissão', v); sair(g.clubes[m.x], s); s.sal = pedidaStaff(g, s, m.x, id); } else if (!at) s = novoStaff(g, r, p, r.gauss(alvoStaff(c) - 3, 7), g.ano); }
    if (!s) continue; if (at) { sair(c, at); liberar(g, at); } s.contrato = g.ano + r.int(0, 2); c.comissao = [...c.comissao, s].sort((a, b) => PAPEIS.indexOf(a.role) - PAPEIS.indexOf(b.role));
  }
}
/** Virada do ano, já com `g.ano` novo: contratos vencidos e aposentadorias. Os níveis mudam um pouco com a experiência. */
export function virarStaff(g: Game, r: Rng) {
  const eu = g.carreira.clube, dia = `${g.ano}-01-01`; g.staffMerc = g.staffMerc.filter((s) => idade(s, dia) < 68);
  for (const c of Object.values(g.clubes)) for (const s of [...c.comissao]) {
    const id = idade(s, dia); s.nivel = Math.round(clamp(s.nivel + (id < 50 ? r.gauss(0.8, 1.3) : r.gauss(-0.4, 1.2)), 15, 96)); const meu = c.id === eu;
    if (id >= 68 || (id >= 63 && r.chance(0.2))) { sair(c, s); if (meu) noticia(g, 'geral', `${s.nome} se aposenta`, `${STAFF_NOMES[s.role]}: o cargo está vago. Procure alguém em Clube → Comissão técnica.`); continue; }
    if ((s.contrato ?? g.ano) >= g.ano) continue; if (meu || r.chance(0.2)) { sair(c, s); liberar(g, s); if (meu) noticia(g, 'geral', `${s.nome} deixa a comissão`, `O contrato venceu. O cargo de ${STAFF_NOMES[s.role].toLowerCase()} está vago.`); } else s.contrato = g.ano + r.int(0, 2);
  }
}
/** Saves antigos: a comissão não tinha prazo de contrato. */
export function migrarStaff(g: Game) { for (const c of Object.values(g.clubes)) for (const s of c.comissao) s.contrato ??= g.ano + (hash(s.id + s.nome) % 3); }
export const idadeStaff = (g: Game, s: Staff) => idade(s, hoje(g));
