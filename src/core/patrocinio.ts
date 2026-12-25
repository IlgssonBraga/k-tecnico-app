/**
 * Patrocínios. Cada marca só fala com clubes da sua faixa; o clube nunca fica sem parceiro,
 * porque um apoiador da cidade cobre qualquer espaço vago pagando pouco.
 */
import type { ClubState, Game, Sponsor, SponsorSlot } from './types';
import { Rng, clamp, hash } from './rng';
import { CLUBES } from '../data/clubs';
import { MARCA, MARCAS, type Marca, type NivelMarca } from '../data/sponsors';
import { lancar } from './finance';
import { won } from './fmt';

export const SLOTS: SponsorSlot[] = ['master', 'material', 'manga', 'placas'];
export const SLOT_NOMES: Record<SponsorSlot, string> = { master: 'Patrocínio máster', manga: 'Manga da camisa', material: 'Material esportivo', placas: 'Placas do estádio' };
const PESO: Record<SponsorSlot, number> = { master: 1, material: 0.55, manga: 0.32, placas: 0.25 };
/** Faixa comercial do clube. Na Liga 2 ninguém passa de Regional. */
export const categoriaClube = (c: Pick<ClubState, 'lg' | 'rep'>): NivelMarca => (c.lg === 'k1' ? (c.rep >= 70 ? 'elite' : c.rep >= 57 ? 'nacional' : 'regional') : c.rep >= 52 ? 'regional' : 'local');
/** Faixas de clube que cada nível de marca aceita. */
export const ACEITA: Record<NivelMarca, NivelMarca[]> = { elite: ['elite'], nacional: ['elite', 'nacional'], regional: ['nacional', 'regional', 'local'], local: ['regional', 'local'] };
/** Marcas que só existem na Liga 1: rompem o contrato se o clube cair. */
export const soLiga1 = (m: Marca) => m.nivel === 'elite' || m.nivel === 'nacional';
const MULT: Record<NivelMarca, number> = { elite: 1.12, nacional: 1.02, regional: 0.96, local: 0.88 };
export const TENTATIVAS = 3;
const arred = (v: number) => Math.round(v / 1e7) * 1e7;

const base = (c: ClubState, slot: SponsorSlot) => PESO[slot] * (c.lg === 'k1' ? 1.75e9 : 1.15e9) * Math.exp((c.rep - 60) / 34) * (0.7 + c.torcida / 160);
/** Posição esperada pela reputação: serve para medir o risco dos bônus. */
export const posEsperada = (g: Game, c: ClubState) => 1 + g.ligas[c.lg].filter((x) => x !== c.id && g.clubes[x].rep > c.rep).length;
const chance = (g: Game, c: ClubState, meta: number) => clamp(0.5 + (meta - posEsperada(g, c)) * 0.09, 0.05, 0.95);
const justo = (g: Game, c: ClubState, slot: SponsorSlot, m: Marca) => base(c, slot) * MULT[m.nivel] * (0.92 + (hash(`${g.seed}-${g.ano}-${c.id}-${m.id}`) % 100) / 500);

export interface Termos { anual: number; bonus: number; meta: number; anos: number }
/** O máximo que a marca topa gastar por ano, somando o bônus pela chance de pagá-lo. */
function teto(g: Game, c: ClubState, slot: SponsorSlot, m: Marca, anos: number) { const atual = c.patro.find((p) => p.slot === slot); return justo(g, c, slot, m) * 1.08 * (1 + 0.03 * (anos - 1)) * (atual?.marca === m.id ? 1.05 : 1); }
const chaveNeg = (slot: SponsorSlot, m: string) => `${slot}:${m}`;
export const tentativas = (g: Game, slot: SponsorSlot, m: string) => TENTATIVAS - (g.patroNeg?.[chaveNeg(slot, m)] ?? 0);

/** Marcas dispostas a conversar sobre um espaço, com preferência para as do mesmo nível do clube. Um clube não junta duas marcas do mesmo setor. */
export function interessadas(g: Game, id: string, slot: SponsorSlot, n = 6): Marca[] {
  const c = g.clubes[id], cat = categoriaClube(c); const setores = new Set(c.patro.filter((p) => p.slot !== slot && p.marca).map((p) => MARCA[p.marca!]?.setor)); const atual = c.patro.find((p) => p.slot === slot)?.marca;
  return MARCAS.filter((m) => !!m.material === (slot === 'material') && ACEITA[m.nivel].includes(cat) && !setores.has(m.setor) && m.id !== atual && (id !== g.carreira.clube || tentativas(g, slot, m.id) > 0))
    .map((m) => ({ m, h: hash(`${g.seed}-${g.ano}-${id}-${slot}-${m.id}`) * (m.nivel === cat ? 0.45 : 1) })).sort((a, b) => a.h - b.h).slice(0, n).map((x) => x.m);
}
/** Primeira oferta da marca: segura, equilibrada ou arriscada. */
export function proposta(g: Game, id: string, slot: SponsorSlot, m: Marca): Termos & { perfil: string } {
  const c = g.clubes[id], v = justo(g, c, slot, m), n = g.ligas[c.lg].length, e = posEsperada(g, c), i = hash(`${m.id}-${slot}-${id}-${g.ano}`) % 3;
  const [perfil, f, b, d, anos] = ([['Segura', 0.92, 0.12, 3, 1], ['Equilibrada', 0.8, 0.4, 0, 2], ['Arriscada', 0.7, 0.9, -2, 3]] as const)[i]; const meta = clamp(e + d, 1, n - 1); return { perfil, anual: arred(v * f), bonus: arred(v * Math.min(b, (1.02 - f) / chance(g, c, meta))), meta, anos };
}
export const contrato = (g: Game, slot: SponsorSlot, m: Marca, t: Termos): Sponsor => ({ marca: m.id, nome: m.nome, cor: m.cor, slot, anual: t.anual, bonus: t.bonus, meta: t.meta, ate: g.ano + t.anos - 1 });
const por = (c: ClubState, s: Sponsor) => { c.patro = [...c.patro.filter((p) => p.slot !== s.slot), s]; };

/** Apoiador da cidade: sempre aceita, paga pouco e sai quando aparece coisa melhor. */
export function apoiador(g: Game, c: ClubState, slot: SponsorSlot): Sponsor { const cid = CLUBES[c.id]?.cidade ?? 'cidade'; return { padrao: true, nome: { master: `Mercado Tradicional de ${cid}`, manga: `Táxis de ${cid}`, material: `Confecções de ${cid}`, placas: `Comércio de ${cid}` }[slot], cor: '#6b7280', slot, anual: Math.max(1e7, arred(base(c, slot) * 0.55)), bonus: 0, meta: 0, ate: g.ano }; }
export function garantirPatro(g: Game, c: ClubState) { for (const s of SLOTS) if (!c.patro.some((p) => p.slot === s)) c.patro.push(apoiador(g, c, s)); }
/** Clubes da IA fecham sozinhos com marcas da sua faixa. */
export function preencherPatro(g: Game, r: Rng, c: ClubState) {
  for (const s of SLOTS) { const at = c.patro.find((p) => p.slot === s); if (at && !at.padrao) continue; const l = interessadas(g, c.id, s, 4); if (l.length && r.chance(0.94)) { const m = r.pick(l); por(c, contrato(g, s, m, proposta(g, c.id, s, m))); } }
  garantirPatro(g, c);
}

export type RespPatro = { ok: boolean; msg: string; contra?: Termos };
/** Por que o espaço não pode ser negociado agora (ou null). */
export function bloqueio(g: Game, slot: SponsorSlot, marca: string): string | null {
  const c = g.clubes[g.carreira.clube!], at = c.patro.find((p) => p.slot === slot); if (!at || at.padrao) return null;
  if (at.marca === marca) return at.ate > g.ano ? `A renovação abre no último ano do contrato (${at.ate}).` : null; return `Rescinda com ${at.nome} antes de fechar com outra marca.`;
}
export function negociar(g: Game, slot: SponsorSlot, marca: string, t: Termos): RespPatro {
  const c = g.clubes[g.carreira.clube!], m = MARCA[marca]; const b = bloqueio(g, slot, marca); if (b) return { ok: false, msg: b };
  if (!m || !!m.material !== (slot === 'material') || !ACEITA[m.nivel].includes(categoriaClube(c))) return { ok: false, msg: 'Esta marca não patrocina clubes da sua categoria.' };
  if (c.patro.some((p) => p.slot !== slot && p.marca && MARCA[p.marca]?.setor === m.setor)) return { ok: false, msg: 'O clube já tem uma marca desse setor.' };
  if (tentativas(g, slot, marca) <= 0) return { ok: false, msg: `${m.nome} só volta a conversar no ano que vem.` };
  const p = chance(g, c, t.meta), lim = teto(g, c, slot, m, t.anos), custo = t.anual + t.bonus * p;
  if (custo <= lim) { por(c, contrato(g, slot, m, t)); return { ok: true, msg: `${m.nome} fechou até ${g.ano + t.anos - 1}.` }; }
  const k = chaveNeg(slot, marca); (g.patroNeg ??= {})[k] = (g.patroNeg[k] ?? 0) + 1; const resta = tentativas(g, slot, marca); if (resta <= 0) return { ok: false, msg: `${m.nome} encerrou a conversa. Tente outra marca.` };
  const aviso = ` Você tem mais ${resta} tentativa${resta > 1 ? 's' : ''}.`; if (custo > lim * 1.35) return { ok: false, msg: `${m.nome} achou o pedido alto demais.${aviso}` };
  const bonus = Math.min(t.bonus, arred((lim * 0.5) / p)); const anual = Math.floor((lim * 0.985 - bonus * p) / 1e7) * 1e7; return { ok: false, msg: `Contraproposta: ${won(anual)} por ano e bônus de ${won(bonus)}.${aviso}`, contra: { ...t, anual, bonus } };
}
/** Multa: metade do que falta neste ano mais um quarto de cada ano seguinte. */
export const multaPatro = (g: Game, s: Sponsor) => arred(s.anual * (0.5 * (1 - Math.min(1, g.turno / Math.max(1, g.turnos.length))) + 0.25 * (s.ate - g.ano)));
export function rescindirPatro(g: Game, slot: SponsorSlot): RespPatro {
  const c = g.clubes[g.carreira.clube!], s = c.patro.find((p) => p.slot === slot); if (!s || s.padrao) return { ok: false, msg: 'Não há contrato para rescindir.' }; const v = multaPatro(g, s); if (c.caixa < v) return { ok: false, msg: 'Caixa insuficiente para a multa.' };
  lancar(c, 'Rescisões', -v); if (s.marca) (g.patroNeg ??= {})[chaveNeg(slot, s.marca)] = TENTATIVAS; por(c, apoiador(g, c, slot)); return { ok: true, msg: `Contrato com ${s.nome} encerrado. Um apoiador da cidade cobre o espaço.` };
}
/** Virada do ano: vencem contratos e, na queda para a Liga 2, marcas de elite e nacionais saem. Devolve quem saiu. */
export function vencerPatro(g: Game, c: ClubState): { fim: string[]; queda: string[] } {
  const fim: string[] = [], queda: string[] = []; c.patro = c.patro.filter((p) => { if (p.ate < g.ano) { if (!p.padrao) fim.push(p.nome); return false; } const m = p.marca ? MARCA[p.marca] : null; if (m && c.lg === 'k2' && soLiga1(m)) { queda.push(p.nome); return false; } return true; }); return { fim, queda };
}
/** Contratos de versões antigas ganham uma marca atual da faixa certa, com os mesmos valores. */
export function migrarPatro(g: Game) {
  delete (g as { patroOf?: unknown }).patroOf;
  for (const c of Object.values(g.clubes)) { const velhos = c.patro.filter((p) => !p.marca && !p.padrao); if (velhos.length) { c.patro = c.patro.filter((p) => p.marca || p.padrao); for (const p of velhos) { const m = interessadas(g, c.id, p.slot, 1)[0]; if (m) c.patro.push({ ...p, marca: m.id, nome: m.nome, cor: m.cor }); } } garantirPatro(g, c); }
}
