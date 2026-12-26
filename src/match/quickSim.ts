/**
 * Simulador rápido dos jogos que ninguém assiste. Anda minuto a minuto com as mesmas ideias do motor 2D:
 * escalação, fôlego, trocas, cartões, placar e comissão mudam as chances ao longo do jogo.
 */
import type { FocoTreino, GoalEv, Player, Pos, Tactics } from '../core/types';
import { Rng, clamp } from '../core/rng';
import { FORMACOES } from '../data/formations';
import { ovrEm } from '../core/players';
import { REGRAS } from '../data/rules';
import type { Analise } from '../core/analise';
import type { Tempo } from '../core/calendar';
import { PISO, PREPARO, SIM as K } from './tuning';

export interface MatchResult {
  hs: number; as: number; gols: GoalEv[]; cartoes: { pid: string; t: 0 | 1; m: number; v: boolean }[]; lesoes: { pid: string; turnos: number }[];
  notas: Record<string, number>; minutos: Record<string, number>; energia: Record<string, number>; pens?: [number, number]; faltas: [number, number];
  /** [chutes, chutes, no alvo, no alvo, gols esperados ×100 (2), escanteios (2), posse do mandante em %, faltas (2)] */
  est: number[];
  /** Só do motor completo. */ ana?: Analise;
}
/** Peso da comissão técnica (ver core/comissao). */
export interface EfeitoTime { rend: number; gol: number; fol: number; les: number; /** Foco treinado na semana (ver core/treino). */ foco?: FocoTreino }
export const SEM_EFEITO: EfeitoTime = { rend: 1, gol: 1, fol: 1, les: 1 };
const SETOR: Record<Pos, 'd' | 'm' | 'a' | 'g'> = { GOL: 'g', ZAG: 'd', LD: 'd', LE: 'd', VOL: 'm', MC: 'm', MEI: 'm', PD: 'a', PE: 'a', ATA: 'a' };

/** Pênaltis: devolve o placar da disputa. */
export function disputa(r: Rng, ga: number, gb: number): [number, number] {
  const p = (gk: number) => clamp(0.77 - (gk - 65) * 0.004, 0.55, 0.88); let a = 0, b = 0;
  for (let i = 0; i < 5; i++) { if (r.chance(p(gb))) a++; if (a > b + 5 - i || b > a + 4 - i) break; if (r.chance(p(ga))) b++; if (a > b + 4 - i || b > a + 4 - i) break; }
  while (a === b) { if (r.chance(p(gb))) a++; if (r.chance(p(ga))) b++; }
  return [a, b];
}
export const duracaoLesao = (r: Rng) => (r.chance(0.6) ? r.int(1, 3) : r.chance(0.8) ? r.int(4, 9) : r.int(12, 26));

// quem finaliza, quem cabeceia na bola parada, quem dá o passe e quem faz falta
const CHUTA: Record<Pos, number> = { GOL: 0, ZAG: 0.35, LD: 0.9, LE: 0.9, VOL: 1.4, MC: 2.7, MEI: 6.5, PD: 6.6, PE: 6.6, ATA: 8.6 };
const CABECEIA: Record<Pos, number> = { GOL: 0, ZAG: 4.6, LD: 1, LE: 1, VOL: 2, MC: 1.4, MEI: 1.2, PD: 1.2, PE: 1.2, ATA: 6 };
const SERVE: Record<Pos, number> = { GOL: 0.08, ZAG: 0.5, LD: 2.4, LE: 2.4, VOL: 1.5, MC: 2.6, MEI: 4.2, PD: 4, PE: 4, ATA: 2.6 };
const FALTA: Record<Pos, number> = { GOL: 0.12, ZAG: 1.3, LD: 1.1, LE: 1.1, VOL: 1.7, MC: 1.2, MEI: 0.8, PD: 0.7, PE: 0.7, ATA: 0.8 };

interface EmCampo { p: Player; pos: Pos; en: number; de: number; am: boolean; nota: number }
interface Lado { t: 0 | 1; tat: Tactics; l: EmCampo[]; banco: Player[]; trocas: number; paradas: number; ef: EfeitoTime; ment: number; s: Record<'d' | 'm' | 'a' | 'g', number>; quando: number[]; fora: EmCampo[] }

export function quickSim(r: Rng, ta: Tactics, tb: Tactics, P: Record<string, Player>, o: { mata?: { saldo: number } | null; neutro?: boolean; efeitos?: [EfeitoTime, EfeitoTime]; tempo?: Tempo } = {}): MatchResult {
  const piso = PISO[o.tempo ?? 'limpo'];
  const res: MatchResult = { hs: 0, as: 0, gols: [], cartoes: [], lesoes: [], notas: {}, minutos: {}, energia: {}, faltas: [0, 0], est: [] }; const gols: [number, number] = [0, 0]; const ch = [0, 0], alvo = [0, 0], xgs = [0, 0], esc = [0, 0]; let posse = 0, min = 0;
  const lado = (t: 0 | 1, tat: Tactics): Lado => { const sl = FORMACOES[tat.form] ?? FORMACOES['4-2-3-1']; const l: EmCampo[] = []; sl.forEach((s, i) => { const p = P[tat.xi[i]]; if (p) l.push({ p, pos: s.pos, en: p.cond, de: 0, am: false, nota: 6.3 + r.gauss(0, 0.3) }); }); return { t, tat, l, banco: tat.banco.map((x) => P[x]).filter(Boolean), trocas: 0, paradas: 0, ef: o.efeitos?.[t] ?? SEM_EFEITO, ment: tat.ment, s: { d: 40, m: 40, a: 40, g: 40 }, quando: [r.int(55, 64), r.int(66, 74), r.int(76, 85)], fora: [] }; };
  const T: [Lado, Lado] = [lado(0, ta), lado(1, tb)];
  /** Força por setor com quem está em campo agora. */
  const medir = (L: Lado) => { const q = { d: [0, 0], m: [0, 0], a: [0, 0], g: [0, 0] }; for (const e of L.l) { const k = SETOR[e.pos]; q[k][0] += ovrEm(e.p, e.pos) * (0.8 + 0.2 * e.en / 100) * (0.975 + e.p.moral / 2600) * L.ef.rend * (k === 'g' ? L.ef.gol : 1); q[k][1]++; } const f = L.ef.foco; for (const k of ['d', 'm', 'a', 'g'] as const) L.s[k] = (f === 'defesa' && k === 'd') || (f === 'ataque' && k === 'a') || (f === 'passe' && k === 'm') ? 1 + PREPARO : 1; for (const k of ['d', 'm', 'a', 'g'] as const) L.s[k] *= q[k][1] ? q[k][0] / q[k][1] : k === 'g' ? 25 : k === 'a' ? L.s.m * 0.86 : 42; };
  const sai = (L: Lado, e: EmCampo, m: number) => { L.l = L.l.filter((x) => x !== e); L.fora.push(e); res.minutos[e.p.id] = Math.max(1, m - e.de); };
  const troca = (L: Lado, e: EmCampo, m: number, atac: number) => {
    if (L.trocas >= REGRAS.subs.max) return false; const l = L.banco.filter((p) => (p.pos === 'GOL') === (e.pos === 'GOL')); if (!l.length) return false; const n = l.reduce((a, b) => (ovrEm(b, e.pos) + atac * b.at.fin * 0.08 > ovrEm(a, e.pos) + atac * a.at.fin * 0.08 ? b : a));
    L.banco = L.banco.filter((x) => x !== n); L.trocas++; sai(L, e, m); L.l.push({ p: n, pos: e.pos, en: n.cond, de: m, am: false, nota: 6.25 + r.gauss(0, 0.25) }); return true;
  };
  /** Perde alguém: as chances próprias caem e as do rival sobem. */
  const homens = (L: Lado, U: Lado) => Math.pow(0.8, Math.max(0, 11 - L.l.length)) * Math.pow(1.2, Math.max(0, 11 - U.l.length));
  const chance = (L: Lado, U: Lado, m: number, fim: number) => {
    const dif = gols[L.t] - gols[U.t]; const apuro = m > fim * 0.6 ? (m - fim * 0.6) / (fim * 0.4) : 0; const estado = dif < 0 ? 1 + 0.2 * apuro * (dif === -1 ? 1 : 0.7) : dif > 0 ? 1 - 0.12 * apuro - (dif > 1 ? 0.06 : 0) : 1;
    const at = L.s.a * 0.62 + L.s.m * 0.38 - (U.s.d * 0.68 + U.s.m * 0.32); const meio = 1 / (1 + Math.exp(-(L.s.m - U.s.m) * 0.055)); if (L.t === 0) posse += meio;
    const casa = o.neutro ? 1 : L.t === 0 ? K.casa : 1 / K.casa; const tat = (1 + (L.ment - 3) * 0.075 + (U.ment - 3) * 0.045) * (1 + (L.tat.press - 3) * 0.02 + (L.tat.ritmo - 3) * 0.015) * (1 + (L.tat.larg - 3) * 0.008);
    const p = ((K.chutes * piso.chutes) / 90) * Math.exp(at * K.abismo) * (0.62 + 0.76 * meio) * casa * tat * estado * homens(L, U) * (0.88 + 0.24 * (m / fim)); if (!r.chance(Math.min(0.6, p))) return;
    // de onde sai a finalização
    const tipo = r.next(); const pen = tipo < K.penalti, bola = !pen && tipo < K.penalti + K.parada; const pos = bola ? CABECEIA : CHUTA; const campo = L.l.filter((e) => e.pos !== 'GOL'); if (!campo.length) return; if (bola || r.chance(0.2)) esc[L.t]++;
    const batedor = pen ? campo.find((e) => e.p.id === L.tat.pen) ?? campo.reduce((a, b) => (b.p.at.fin > a.p.at.fin ? b : a)) : null; const e = batedor ?? r.weighted(campo.map((x) => [x, (pos[x.pos] + 0.01) * Math.exp(((bola ? x.p.at.cab : x.p.at.fin) - 60) / (bola ? 15 : 24))] as const));
    const espaco = Math.exp(at * 0.012 + (U.tat.linha - 3) * 0.02 * clamp((L.s.a - U.s.d) / 8 + 0.4, -1, 1.6) + (dif > 0 ? 0.08 * apuro : 0)); const x = pen ? 0.77 : clamp((0.025 - Math.log(1 - r.next()) * K.qualidade) * espaco * (bola ? 0.95 : 1), 0.015, 0.75);
    ch[L.t]++; xgs[L.t] += x; const hab = (bola ? e.p.at.cab * (L.ef.foco === 'parada' ? 1 + PREPARO : 1) : e.p.at.fin * (L.ef.foco === 'ataque' ? 1 + PREPARO : 1)) * L.ef.rend, gk = U.s.g - piso.gk; const pg = clamp(x * Math.exp((hab - 64) * (pen ? 0.003 : 0.009) - (gk - 64) * (pen ? 0.004 : 0.012)), 0.005, 0.93); const G = U.l.find((q) => q.pos === 'GOL');
    if (r.chance(pg)) {
      alvo[L.t]++; gols[L.t]++; const l = L.l.filter((q) => q !== e).map((q) => [q, SERVE[q.pos] * Math.exp((q.p.at.pas - 60) / 16)] as const); const ass = !pen && l.length && r.chance(0.74) ? r.weighted(l) : undefined; res.gols.push({ m, pid: e.p.id, t: L.t, pen: pen || undefined, ast: ass?.p.id });
      e.nota += 0.95; if (ass) ass.nota += 0.55; for (const q of U.l) if (SETOR[q.pos] === 'd' || q.pos === 'GOL') q.nota -= 0.2; medir(L); medir(U);
    } else if (r.chance(pen ? 0.75 : 0.31)) { alvo[L.t]++; if (G) G.nota += 0.16; e.nota += 0.07; } else e.nota -= 0.02;
  };
  const minuto = (m: number, fim: number) => {
    min++; if (m % 9 === 1) { medir(T[0]); medir(T[1]); } const ord = r.chance(0.5) ? [0, 1] : [1, 0]; for (const i of ord) chance(T[i], T[i ? 0 : 1], m, fim);
    for (const L of T) {
      const U = T[L.t ? 0 : 1]; for (const e of L.l) e.en = Math.max(15, e.en - (e.pos === 'GOL' ? 0.05 : K.cansaco * piso.cansa * (1.42 - e.p.at.res / 170) * (0.88 + L.tat.press * 0.04) * L.ef.fol));
      if (r.chance((K.faltas / 90) * (1 + (L.tat.press - 3) * 0.06))) {
        res.faltas[L.t]++; const e = r.weighted(L.l.map((x) => [x, FALTA[x.pos] * Math.max(8, x.p.at.agr) * (x.am ? 0.5 : 1)] as const)); const am = r.chance(K.amarelo * (0.8 + 0.4 * (m / fim))), dir = !am && r.chance(0.0045);
        if (am) { res.cartoes.push({ pid: e.p.id, t: L.t, m, v: false }); e.nota -= 0.25; } if (dir || (am && e.am)) { res.cartoes.push({ pid: e.p.id, t: L.t, m, v: true }); e.nota -= 1.3; sai(L, e, m); if (e.pos === 'GOL') { const v = L.l.filter((x) => x.pos === 'ATA' || x.pos === 'PD' || x.pos === 'PE')[0]; const gk = L.banco.find((p) => p.pos === 'GOL'); if (v && gk && L.trocas < REGRAS.subs.max) { sai(L, v, m); L.banco = L.banco.filter((x) => x !== gk); L.trocas++; L.l.push({ p: gk, pos: 'GOL', en: gk.cond, de: m, am: false, nota: 6.2 }); } } L.ment = Math.min(L.ment, 2); medir(L); } else if (am) e.am = true;
      }
      if (r.chance((K.lesao / 90) * L.ef.les)) { const e = r.weighted(L.l.map((x) => [x, (x.pos === 'GOL' ? 0.25 : 1) * (1.6 - x.en / 125)] as const)); res.lesoes.push({ pid: e.p.id, turnos: duracaoLesao(r) }); if (troca(L, e, m, 0)) L.paradas++; else if (e.pos !== 'GOL') sai(L, e, m); medir(L); }
      if (L.quando.length && m >= L.quando[0]) {
        L.quando.shift(); if (L.paradas >= REGRAS.subs.paradas) continue; const dif = gols[L.t] - gols[U.t]; const n = Math.min(REGRAS.subs.max - L.trocas, L.quando.length ? r.int(1, 2) : r.int(1, 3)); const l = L.l.filter((e) => e.pos !== 'GOL' && !e.de).sort((a, b) => a.en - (a.am ? 14 : 0) + a.nota * 3 - (b.en - (b.am ? 14 : 0) + b.nota * 3)); let k = 0; for (const e of l.slice(0, n)) if (troca(L, e, m, dif < 0 ? 1 : dif > 0 ? -1 : 0)) k++; if (k) L.paradas++;
        L.ment = dif < 0 ? Math.min(5, L.tat.ment + (m > 74 ? 2 : 1)) : dif > 0 && m > 70 ? Math.max(1, L.tat.ment - 1) : L.tat.ment; medir(L);
      }
    }
  };
  const FIM = 94; for (let m = 1; m <= FIM; m++) minuto(m, 90); let dur = 90;
  if (o.mata && gols[0] - gols[1] + o.mata.saldo === 0) { dur = 120; for (let m = 91; m <= 121; m++) minuto(m, 120); if (gols[0] - gols[1] + o.mata.saldo === 0) res.pens = disputa(r, T[0].s.g, T[1].s.g); }
  for (const L of T) { const sf = gols[L.t ? 0 : 1], v = Math.sign(gols[L.t] - sf); for (const e of L.l) res.minutos[e.p.id] = Math.max(1, dur - Math.min(dur - 1, e.de)); for (const e of [...L.l, ...L.fora]) { res.energia[e.p.id] = Math.round(e.en); res.notas[e.p.id] = clamp(e.nota + v * 0.3 + (sf === 0 && (e.pos === 'GOL' || SETOR[e.pos] === 'd') && res.minutos[e.p.id] > 60 ? 0.4 : 0), 3.5, 10); } }
  res.hs = gols[0]; res.as = gols[1]; res.est = [ch[0], ch[1], alvo[0], alvo[1], Math.round(xgs[0] * 100), Math.round(xgs[1] * 100), esc[0], esc[1], Math.round((posse / Math.max(1, min)) * 100), res.faltas[0], res.faltas[1]]; return res;
}
