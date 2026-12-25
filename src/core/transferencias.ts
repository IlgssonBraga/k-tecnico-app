/** Mercado dos clubes da IA: cada um olha o que falta no elenco, procura quem resolve, cabe no bolso e aceita ir. */
import type { Game, Negocio, Player, Pos } from './types';
import { Rng, clamp } from './rng';
import { CLUBES } from '../data/clubs';
import { REGRAS } from '../data/rules';
import { elenco, emprestados, estrangeiro, limiteEst, sub22 } from './lineup';
import { ovr, salarioDe, valorDe, POSICOES } from './players';
import { custoComissao, folhas, tetoFolha } from './finance';
import { hoje, idadeDe } from './idade';
import { noticia } from './noticias';
import { curtoClube } from './names';
import { won } from './fmt';
import { emprestar, janelaAberta, pedida, pedidaEmprestimo, pedidaSalario, precoOpcao, registrar, transferir } from './market';

export const minimoPos: Record<Pos, number> = { GOL: 2, ZAG: 4, LD: 1, LE: 1, VOL: 2, MC: 3, MEI: 1, PD: 1, PE: 1, ATA: 2 };
const IDEAL: Record<Pos, number> = { GOL: 3, ZAG: 5, LD: 2, LE: 2, VOL: 3, MC: 4, MEI: 2, PD: 2, PE: 2, ATA: 4 };
const TITULARES: Record<Pos, number> = { GOL: 1, ZAG: 2, LD: 1, LE: 1, VOL: 1, MC: 2, MEI: 1, PD: 1, PE: 1, ATA: 1 };
const arred = (v: number) => Math.max(1e7, Math.round(v / 1e7) * 1e7);

export interface Carencia { pos: Pos; peso: number; /** Força do pior titular da posição. */ nivel: number; titular: boolean }
/** O que o elenco precisa, da maior carência para a menor. Titular fraco pesa mais do que falta de reserva. */
export function carencias(g: Game, id: string, el = elenco(g, id)): Carencia[] {
  const top = el.map(ovr).sort((a, b) => b - a).slice(0, 14); const media = top.reduce((a, b) => a + b, 0) / Math.max(1, top.length);
  return POSICOES.map((pos) => {
    const l = el.filter((p) => p.pos === pos).sort((a, b) => ovr(b) - ovr(a)), n = TITULARES[pos]; const nivel = l[n - 1] ? ovr(l[n - 1]) : 38; const velhos = l.slice(0, n).filter((p) => idadeDe(g, p) >= 33 || p.contrato <= g.ano).length;
    const quali = clamp(media - nivel + 1.5, 0, 9), prof = Math.max(0, IDEAL[pos] - l.length) * (l.length < minimoPos[pos] ? 5 : 1.6); return { pos, nivel, titular: quali + velhos >= prof, peso: quali + prof + velhos * 1.2 };
  }).sort((a, b) => b.peso - a.peso);
}
/** Posição do jogador na fila do clube, contando só quem joga na mesma função (0 = melhor). */
const fila = (g: Game, p: Player, id: string, el = elenco(g, id)) => el.filter((x) => x !== p && x.pos === p.pos && ovr(x) >= ovr(p)).length;
/** Disposição do jogador para a mudança: tamanho do clube, minutos, moral e rivalidade. Acima de zero, ele quer ir. */
export function vontade(g: Game, p: Player, para: string, els?: Record<string, Player[]>): number {
  if (!p.clube) return 1; const a = g.clubes[p.clube], b = g.clubes[para]; if (!a || !b) return 1; const la = fila(g, p, p.clube, els?.[p.clube]) < TITULARES[p.pos], lb = fila(g, p, para, els?.[para]) < TITULARES[p.pos]; const velho = idadeDe(g, p) >= 30 ? 1.3 : 1;
  return 0.35 + (b.rep - a.rep) * 0.04 + (a.lg === b.lg ? 0 : b.lg === 'k1' ? 0.3 : -0.3) + ((lb ? 0.6 : -0.5) + (la ? -0.35 : 0.5)) * velho + (p.moral < 40 ? 0.7 : p.moral > 85 ? -0.2 : 0) + (p.aVenda ? 0.4 : 0) - (CLUBES[p.clube]?.rival === para ? 0.9 : 0);
}
/** O clube pode perder o jogador sem ficar descoberto. */
const podeCeder = (el: Player[], p: Player) => el.length > 23 && el.filter((x) => x.pos === p.pos).length > minimoPos[p.pos];

interface Alvo { p: Player; ganho: number; nota: number }
/** Quem melhora a posição, cabe no orçamento e combina com o perfil: clubes grandes querem gente pronta; os menores, futuro e revenda. */
function alvos(g: Game, r: Rng, id: string, q: Carencia, todos: Player[], verba: number, espaco: number, els: Record<string, Player[]>): Alvo[] {
  const c = g.clubes[id], el = els[id], cheio = el.filter(estrangeiro).length >= limiteEst(g, id), futuro = c.rep < 62 ? 0.3 : 0.14, eu = g.carreira.clube; const piso = q.titular ? q.nivel + 0.5 : Math.min(q.nivel - 1, 36 + c.rep * 0.47 - 6); const l: Alvo[] = [];
  for (const p of todos) {
    if (p.pos !== q.pos || p.clube === id) continue; const o = ovr(p); if (o < piso || o > q.nivel + 11 || (cheio && estrangeiro(p))) continue; if (salarioDe(o) > espaco || (p.clube && p.valor * 0.85 > verba)) continue;
    if (p.clube && (g.clubes[p.clube].rep > c.rep + 16 || (p.clube !== eu && !podeCeder(els[p.clube] ?? [], p)))) continue; const id0 = idadeDe(g, p); if (id0 > 33 && q.titular && o < q.nivel + 3) continue;
    const ganho = o - q.nivel; l.push({ p, ganho, nota: clamp(ganho, -4, 7) + Math.max(0, p.pot - o) * futuro - Math.max(0, id0 - 28) * 0.7 - (p.clube ? (p.valor / Math.max(verba, 1)) * 2.5 : -0.8) + (p.aVenda ? 1.2 : 0) + r.gauss(0, 1.4) });
  }
  return l.sort((a, b) => b.nota - a.nota).slice(0, 4);
}
/** O máximo que o clube pagaria: sobe com a carência, com o ganho em campo e no fim da janela. */
const limite = (g: Game, r: Rng, a: Alvo, q: Carencia, pressa: boolean) => valorDe(a.p, hoje(g)) * (1.05 + clamp(a.ganho, 0, 8) * 0.06 + Math.min(q.peso, 10) * 0.025 + (pressa ? 0.15 : 0)) * r.range(0.9, 1.15);

const ativos = (g: Game) => [...g.ligas.k1, ...g.ligas.k2].filter((x) => x !== g.carreira.clube && x !== REGRAS.militar);
/** Quantos dias faltam para a janela fechar. */
function faltam(g: Game) { const d = hoje(g), j = REGRAS.janelas.find(([a, b]) => d.slice(5) >= a && d.slice(5) <= b); return j ? (Date.parse(`${d.slice(0, 5)}${j[1]}`) - Date.parse(d)) / 864e5 : 99; }

/** Movimentação dos outros clubes durante a janela. Chamado uma vez por data. */
export function mercadoIA(g: Game, r: Rng) {
  g.ofertas = g.ofertas.filter((o) => o.ate >= g.turno && janelaAberta(g)); for (const k of Object.keys(g.negocios)) if (k[0] === 'x' || k[0] === 's') delete g.negocios[k];
  if (!janelaAberta(g)) { g.negocios = {}; return; }
  const eu = g.carreira.clube, ids = r.shuffle(ativos(g)), pressa = faltam(g) <= 10; const els: Record<string, Player[]> = {}; for (const id of [...ids, ...(eu ? [eu] : [])]) els[id] = elenco(g, id);
  // quem já trocou de clube neste ano não troca de novo entre clubes da IA
  const mudou = new Set((g.feitos ?? []).filter((n) => n.ano === g.ano && n.para).map((n) => n.pid));
  const todos = Object.values(g.jogadores).filter((p) => !p.base && !mudou.has(p.id) && !p.emp && p.clube !== REGRAS.militar && (!p.clube || !!els[p.clube])); const fl = folhas(g);
  for (const id of ids) listar(g, r, id, els[id], (fl[id] ?? 0) + custoComissao(g.clubes[id]));
  for (const id of ids) {
    if (!r.chance(pressa ? 0.42 : 0.27) || els[id].length >= 33) continue; const c = g.clubes[id], cs = carencias(g, id, els[id]).slice(0, 4).filter((q) => q.peso > 1.5); if (!cs.length) continue; const q = r.weighted(cs.map((x) => [x, x.peso * x.peso] as const));
    const verba = Math.max(0, c.caixa) * (pressa ? 0.55 : 0.4), espaco = tetoFolha(g, id) - custoComissao(c) - (fl[id] ?? 0);
    for (const a of alvos(g, r, id, q, todos, verba, espaco, els)) {
      const p = a.p; if (mudou.has(p.id)) continue; if (vontade(g, p, id, els) < -0.1) continue; const de = p.clube; if (!de) { contratar(g, r, p, id, 0, els, fl); mudou.add(p.id); break; }
      const mx = Math.min(verba, limite(g, r, a, q, pressa)); if (de === eu) { if (g.ofertas.filter((o) => !o.emp).length < 4 && !g.ofertas.some((o) => o.pid === p.id) && r.chance(p.aVenda ? 0.9 : 0.55)) { ofertar(g, r, p, id, mx); break; } continue; }
      const ask = pedida(g, p, id); if (ask > mx) continue; contratar(g, r, p, id, arred(ask + (mx - ask) * r.range(0, 0.4)), els, fl); mudou.add(p.id); break;
    }
  }
  for (let i = 0; i < 2; i++) if (r.chance(0.5)) emprestimoIA(g, r, ids);
  if (!eu) return;
  for (const p of elenco(g, eu)) {
    if (p.emp || g.ofertas.some((o) => o.pid === p.id)) continue; if (p.paraEmp && r.chance(0.45)) { ofertaEmprestimo(g, r, p, ids); continue; } if (!p.aVenda || !r.chance(0.4)) continue;
    // quem está à venda atrai clubes em que teria lugar no elenco
    const l = ids.filter((x) => fila(g, p, x, els[x]) < TITULARES[p.pos] + 1 && els[x].length < 34 && g.clubes[x].caixa * 0.6 > p.valor * 0.6 && vontade(g, p, x, els) > -0.6); if (l.length) { const de = r.pick(l); ofertar(g, r, p, de, Math.min(g.clubes[de].caixa * 0.6, valorDe(p, hoje(g)) * r.range(0.8, 1.15))); }
  }
}
function contratar(g: Game, r: Rng, p: Player, id: string, preco: number, els: Record<string, Player[]>, fl: Record<string, number>) {
  const de = p.clube; if (de) { fl[de] = (fl[de] ?? 0) - p.sal; els[de] = els[de].filter((x) => x !== p); } const sal = pedidaSalario(g, p, id); transferir(g, p, id, preco); p.sal = sal; p.contrato = g.ano + (idadeDe(g, p) >= 31 ? r.int(0, 1) : r.int(1, 3)); p.moral = Math.max(p.moral, 72); fl[id] = (fl[id] ?? 0) + sal; els[id].push(p); registrar(g, p, de, id, preco, de ? 'compra' : 'livre');
  if (ovr(p) > 68 || (de && CLUBES[de]?.rival === id)) noticia(g, 'mercado', `${p.nome} troca de clube`, `Sai do ${de ? curtoClube(de) : 'mercado livre'} para o ${curtoClube(id)}${preco ? ` por ${won(preco)}` : ''}.`);
}
function ofertar(g: Game, r: Rng, p: Player, de: string, mx: number) {
  const v = arred(mx * r.range(0.78, 0.95)); g.ofertas.push({ id: g.prox++, pid: p.id, de, valor: v, max: arred(mx), ate: g.turno + 2 }); const q = carencias(g, de).findIndex((x) => x.pos === p.pos); noticia(g, 'mercado', `Proposta por ${p.nome}`, `O ${curtoClube(de)} ${q >= 0 && q < 3 ? 'procura um jogador da posição e ' : ''}oferece ${won(v)}. Responda no Mercado.`);
}
/** Diretoria da IA decide quem pode sair: excedente, insatisfeito ou caro demais para a folha. */
function listar(g: Game, r: Rng, id: string, el: Player[], folha: number) {
  const aperto = folha > tetoFolha(g, id) || g.clubes[id].caixa < 0; const ord = [...el].sort((a, b) => ovr(b) - ovr(a)); ord.forEach((p, i) => {
    if (p.emp) return; const mesma = ord.slice(0, i).filter((x) => x.pos === p.pos).length; const sobra = mesma >= IDEAL[p.pos] - 1 && i > 17, triste = p.moral < 32 && i > 3; const quer = podeCeder(el, p) && (sobra || triste || (aperto && i > 6 && p.sal > salarioDe(ovr(p)) * 1.1));
    if (quer && !p.aVenda) p.aVenda = r.chance(0.3); else if (!quer && p.aVenda) p.aVenda = false; p.paraEmp = !p.aVenda && sub22(p, g.ano) && mesma >= TITULARES[p.pos] + 1 && i > 15;
  });
}
function ofertaEmprestimo(g: Game, r: Rng, p: Player, ids: string[]) {
  const E = REGRAS.emprestimo; if (emprestados(g, g.carreira.clube!).length >= E.maxCedidos) return; const l = ids.filter((x) => Math.abs(g.clubes[x].rep - 36 - ovr(p)) < 22 && fila(g, p, x) <= TITULARES[p.pos] + 1 && elenco(g, x).length < 34); if (!l.length) return; const de = r.pick(l); const op = r.chance(0.6); const pct = r.pick([0.5, 0.7, 1]);
  g.ofertas.push({ id: g.prox++, pid: p.id, de, valor: arred(pedidaEmprestimo(g, p, op) * r.range(0.6, 1.1)), ate: g.turno + 2, emp: { opcao: op ? arred(valorDe(p, hoje(g)) * r.range(0.95, 1.4)) : null, pct } }); noticia(g, 'mercado', `Empréstimo de ${p.nome}`, `O ${curtoClube(de)} quer o jogador até dezembro. Responda no Mercado.`);
}
/** Jovens sem espaço ganham minutos em times onde seriam titulares ou primeira opção. */
function emprestimoIA(g: Game, r: Rng, ids: string[]) {
  const dono = r.pick(ids), el = elenco(g, dono); if (el.length <= 25) return; const c = el.filter((p) => p.paraEmp && !p.emp && p.pos !== 'GOL').sort((a, b) => b.pot - a.pot)[0]; if (!c) return;
  const l = ids.filter((x) => x !== dono && g.clubes[x].rep < g.clubes[dono].rep && elenco(g, x).length < 33 && fila(g, c, x) <= TITULARES[c.pos]); if (l.length) emprestar(g, c, r.pick(l), 0, r.chance(0.35) ? precoOpcao(g, c) : null, r.pick([0.5, 1]));
}
/** Fim de contrato em clube da IA: renova quem é útil; destaque de time menor pode sair de graça. Devolve true se fica. */
export function renovaIA(g: Game, r: Rng, p: Player, id: string): boolean {
  const el = elenco(g, id), i = el.filter((x) => ovr(x) > ovr(p)).length, a = g.ano - p.ano; if (a >= 36) return false; const ch = i < 11 ? (ovr(p) - (36 + g.clubes[id].rep * 0.47) > 5 ? 0.68 : 0.88) : i < 20 ? 0.8 : i < 26 ? 0.5 : 0.25;
  if (!r.chance(ch - (a >= 33 ? 0.25 : 0))) return false; p.contrato = g.ano + (a >= 32 ? 0 : r.int(0, 2)); p.sal = Math.max(p.sal * 0.95, salarioDe(ovr(p))); return true;
}
/** O usuário pede mais por uma proposta recebida. */
export function pedirMais(g: Game, oid: number, valor: number): { ok: boolean; msg: string } {
  const o = g.ofertas.find((x) => x.id === oid); if (!o) return { ok: false, msg: 'A oferta expirou.' }; const n = curtoClube(o.de), mx = o.max ?? o.valor * 1.1; o.pediu = (o.pediu ?? 0) + 1;
  if (valor <= mx) { o.valor = valor; return { ok: true, msg: `O ${n} subiu a proposta para ${won(valor)}.` }; } if (valor > mx * 1.6 || o.pediu >= 3) { g.ofertas = g.ofertas.filter((x) => x !== o); return { ok: false, msg: `O ${n} achou caro demais e desistiu.` }; }
  const v = arred(o.valor + (mx - o.valor) * 0.7); if (v <= o.valor) return { ok: false, msg: `O ${n} mantém ${won(o.valor)}: é o limite deles.` }; o.valor = v; return { ok: false, msg: `O ${n} não chega a tanto, mas sobe para ${won(v)}.` };
}
export const TIPO_NEGOCIO: Record<Negocio['tipo'], string> = { compra: 'Compra', emprestimo: 'Empréstimo', livre: 'Sem custo', saida: 'Saída' };
