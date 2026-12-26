/**
 * Motor 2D da partida. Sem DOM: roda no navegador e no Node, sempre igual para a mesma seed.
 * Unidades: metros e segundos. Um minuto de jogo dura SEG_MIN segundos de simulação.
 */
import type { FocoTreino, GoalEv, Player, Tactics } from '../core/types';
import { Rng, clamp } from '../core/rng';
import { FORMACOES, type Slot } from '../data/formations';
import { REGRAS } from '../data/rules';
import { adaptacao } from '../data/formations';
import { ovrEm } from '../core/players';
import { disputa, duracaoLesao, SEM_EFEITO, type EfeitoTime, type MatchResult } from './quickSim';
import { empacotarCalor, FINS, type Analise, type FimChute } from '../core/analise';
import type { Tempo } from '../core/calendar';
import { CONFIG as K, PISO, PREPARO } from './tuning';

const FOCO_AT: Partial<Record<FocoTreino, (keyof Player['at'])[]>> = { ataque: ['fin', 'dri'], defesa: ['des'], passe: ['pas'], parada: ['cab'] };
export const CAMPO = { L: 105, W: 68 };
export const DT = 0.05;
export const SEG_MIN = 5;
const GOLW = 7.32, CY = 34;

export type TipoEv = 'gol' | 'chute' | 'defesa' | 'falta' | 'amarelo' | 'vermelho' | 'escanteio' | 'impedimento' | 'penalti' | 'sub' | 'lesao' | 'info' | 'vantagem' | 'trave' | 'var';
export interface Ev { m: number; tipo: TipoEv; t: 0 | 1 | -1; txt: string; pid?: string; pid2?: string }
export type Pausa = 'hidratacao' | 'intervalo' | 'prorrogacao' | 'penaltis' | 'fim';
export type Conversa = 'motivar' | 'acalmar' | 'cobrar' | 'orientar';

export interface Agente {
  p: Player; t: 0 | 1; slot: number; x: number; y: number; vx: number; vy: number; tx: number; ty: number; corre: number;
  en: number; am: number; fora: boolean; gk: boolean; nota: number; min: number; entrou: number; cd: number; tcd: number; f: number; correndo: number; machucado: boolean; mergulho: number; /** Escorregões, para o desenho. */ esc: number;
}
export interface TimeM {
  id: string; tat: Tactics; slots: Slot[]; ag: Agente[]; banco: string[]; usados: number; paradas: number; pend: { sai: string; entra: string }[]; sairam: Agente[];
  boost: number; conversa: number; ia: boolean; proxIA: number; ef: EfeitoTime; ment0: number; press0: number; ritmo0: number; fechou?: boolean;
}
export interface Stats { chutes: number; alvo: number; faltas: number; esc: number; passes: number; certos: number; posse: number; xg: number; imp: number }
const st0 = (): Stats => ({ chutes: 0, alvo: 0, faltas: 0, esc: 0, passes: 0, certos: 0, posse: 0, xg: 0, imp: 0 });

interface Bola { x: number; y: number; z: number; vx: number; vy: number; vz: number; dono: Agente | null; ult: 0 | 1; chutou: Agente | null; alvo: Agente | null; alto: boolean; ass: Agente | null; tentou: Set<string>; imp: Agente | null; t: number }
interface Chute { por: Agente; fim: 'gol' | 'defesa' | 'fora' | 'trave' | 'bloqueio'; y: number; z: number; gk: Agente | null; pen: boolean; x: number; blq?: Agente; cab: boolean }
interface Reinicio { tipo: 'saida' | 'lateral' | 'meta' | 'escanteio' | 'falta' | 'penalti'; t: 0 | 1; x: number; y: number; espera: number; quem: Agente | null; ind?: boolean }

export interface OpcoesPartida { seed: number; times: [{ id: string; tat: Tactics }, { id: string; tat: Tactics }]; jogadores: Record<string, Player>; humano: 0 | 1 | null; mata?: { saldo: number } | null; auxiliar?: number; gramado?: number; var?: boolean; temp?: number; tempo?: Tempo; /** Peso da comissão de cada time. */ efeitos?: [EfeitoTime, EfeitoTime] }
/** Revisão em andamento: o jogo espera e `fim` aplica a decisão. */
export interface Revisao { motivo: string; t: 0 | 1; espera: number; fim: () => void }

export class Partida {
  r: Rng; T: [TimeM, TimeM]; J: Record<string, Player>; b: Bola; s: [Stats, Stats] = [st0(), st0()];
  placar: [number, number] = [0, 0]; tempo = 1; relogio = 0; acres = 0; evs: Ev[] = []; gols: GoalEv[] = []; cartoes: MatchResult['cartoes'] = []; lesoes: MatchResult['lesoes'] = [];
  pausa: Pausa | null = null; rei: Reinicio | null = null; chute: Chute | null = null; hidratou = [false, false]; pens: [number, number] | null = null; decide = 0; cartPend: { a: Agente; v: boolean }[] = [];
  humano: 0 | 1 | null; mata: { saldo: number } | null; tick = 0; aux: number; gramado: number; perdido = 0; temVar: boolean; revisao: Revisao | null = null; revisoes = 0; calor: number; piso: (typeof PISO)['limpo'];
  /** Só anotação para a análise: não interfere no jogo. */ chutes: { m: number; t: 0 | 1; x: number; y: number; xg: number; fim: FimChute; tipo: number; pid: string }[] = []; mapa: [Uint16Array, Uint16Array] = [new Uint16Array(96), new Uint16Array(96)]; tkParada = -999;

  constructor(o: OpcoesPartida) {
    this.r = new Rng(o.seed); this.J = o.jogadores; this.humano = o.humano; this.mata = o.mata ?? null; this.aux = o.auxiliar ?? 40; this.gramado = o.gramado ?? 3; this.temVar = o.var ?? false; this.calor = clamp(1 + ((o.temp ?? 18) - 18) * 0.008, 0.95, 1.12); this.piso = PISO[o.tempo ?? 'limpo']; this.calor *= this.piso.cansa;
    const mk = (t: 0 | 1): TimeM => {
      const { id, tat } = o.times[t]; const slots = FORMACOES[tat.form];
      const T: TimeM = { id, tat: { ...tat, xi: [...tat.xi], func: [...tat.func] }, slots, ag: [], banco: tat.banco.filter((x) => this.J[x]), usados: 0, paradas: 0, pend: [], sairam: [], boost: t === 0 ? K.mando : 0, conversa: 0, ia: o.humano !== t, proxIA: 55, ef: o.efeitos?.[t] ?? SEM_EFEITO, ment0: tat.ment, press0: tat.press, ritmo0: tat.ritmo };
      T.ag = tat.xi.filter((x) => this.J[x]).map((pid) => this.agente(this.J[pid], t, tat.xi.indexOf(pid), 0)); return T;
    };
    this.T = [mk(0), mk(1)]; this.b = { x: 52.5, y: 34, z: 0, vx: 0, vy: 0, vz: 0, dono: null, ult: 0, chutou: null, alvo: null, alto: false, ass: null, tentou: new Set(), imp: null, t: 0 };
    for (const a of this.todos()) { const p = this.ancora(a, true); a.x = p[0]; a.y = p[1]; }
    this.reiniciar('saida', 0, 52.5, 34, 1.2); this.ev('info', -1, 'Começa a partida!');
  }
  agente(p: Player, t: 0 | 1, slot: number, entrou: number): Agente { return { p, t, slot, x: 52.5, y: t ? 70 : -2, vx: 0, vy: 0, tx: 0, ty: 0, corre: 0.5, en: p.cond, am: 0, fora: false, gk: slot === 0, nota: 6.3, min: 0, entrou, cd: 0, tcd: 0, f: 0, correndo: 0, machucado: false, mergulho: 0, esc: 0 }; }
  todos() { return [...this.T[0].ag, ...this.T[1].ag]; }
  dir(t: 0 | 1) { return (this.tempo % 2 === 1 ? 1 : -1) * (t === 0 ? 1 : -1); }
  golX(t: 0 | 1) { return this.dir(t) > 0 ? CAMPO.L : 0; } // gol que o time t ataca
  minuto() { const base = [0, 0, 45, 90, 105][this.tempo] ?? 105; return Math.min(Math.floor(base + this.relogio / SEG_MIN) + 1, 130); }
  rotuloMin() { const lim = [0, 45, 90, 105, 120][this.tempo] ?? 120; const base = [0, 0, 45, 90, 105][this.tempo] ?? 105; const m = Math.floor(base + this.relogio / SEG_MIN); return m >= lim ? `${lim}+${m - lim + 1}'` : `${m + 1}'`; }
  ev(tipo: TipoEv, t: 0 | 1 | -1, txt: string, pid?: string, pid2?: string) { this.evs.push({ m: this.minuto(), tipo, t, txt, pid, pid2 }); }
  nm(a: Agente) { const p = a.p; const s = p.nome.split(' '); return p.nat === 'KOR' || s.length === 1 ? p.nome : s.slice(1).join(' '); }

  /** Atributo efetivo: cansaço, moral, improviso, mando e conversa. */
  at(a: Agente, k: keyof Player['at']) {
    const T = this.T[a.t]; const s = T.slots[a.slot]; const ad = a.gk && k === 'gol' ? 1 : s ? 0.55 + 0.45 * adaptacao(a.p.pos, s.pos) : 1;
    return a.p.at[k] * (0.8 + 0.2 * a.en / 100) * (0.975 + a.p.moral / 2600) * ad * (1 + T.boost + T.conversa) * T.ef.rend * (T.ef.foco && FOCO_AT[T.ef.foco]?.includes(k) ? 1 + PREPARO : 1) * (a.gk && k === 'gol' ? T.ef.gol : 1) * (a.machucado ? 0.6 : 1);
  }
  velMax(a: Agente) { return (5.2 + a.p.at.vel * 0.034) * (0.82 + 0.18 * a.en / 100) * (a.machucado ? 0.5 : 1); }

  // ---------------------------------------------------------------- posicionamento
  /** Posição-base no campo, em metros, já deslocada pela bola e pela tática. */
  ancora(a: Agente, inicio = false): [number, number] {
    const T = this.T[a.t]; const s = T.slots[a.slot]; const cust = T.tat.pos?.[a.slot]; let fx = cust ? cust[0] : s.x, fy = cust ? cust[1] : s.y; const d = this.dir(a.t);
    if (inicio) { fx = Math.min(fx * 0.72, 0.485); return this.paraCampo(fx, fy, d); }
    if (a.gk) return this.posGol(a);
    const bx = d > 0 ? this.b.x / CAMPO.L : 1 - this.b.x / CAMPO.L, by = d > 0 ? this.b.y / CAMPO.W : 1 - this.b.y / CAMPO.W; const tem = (this.b.dono ? this.b.dono.t : this.b.ult) === a.t; const t = T.tat; const fun = t.func[a.slot] ?? 0;
    const larg = tem ? 0.9 + t.larg * 0.055 : 0.66 + t.larg * 0.035; fy = 0.5 + (fy - 0.5) * larg; const ata = s.x > 0.62, def = s.x < 0.3;
    if (tem) fx += (bx - 0.35) * (def ? 0.42 : 0.5) + 0.06 + (t.ment - 3) * 0.028 + fun * (def ? 0.075 : 0.055);
    else fx += (bx - 0.55) * (def ? 0.42 : ata ? 0.36 : 0.5) - (ata ? 0.1 : 0.045) + (t.linha - 3) * 0.026 + (t.ment - 3) * 0.016 + Math.min(fun, 0) * 0.03;
    // no terço final, o ponta do lado oposto fecha e os meias encostam na área
    if (tem && bx > 0.6) { const k = Math.min(1, (bx - 0.6) / 0.2); if (s.x > 0.45 && Math.abs(s.y - 0.5) > 0.3 && (by - 0.5) * (s.y - 0.5) < 0.04) { fy = 0.5 + (fy - 0.5) * (1 - K.fecha * k); fx = Math.max(fx, bx); } else if (!def && !ata && s.x > 0.4) fx = Math.max(fx, bx - 0.04 - (s.x < 0.5 ? 0.06 : 0)); }
    // lateral do lado da bola passa e dá opção de linha de fundo
    if (tem && bx > 0.58 && Math.abs(s.y - 0.5) > 0.3 && s.x < 0.46 && (by - 0.5) * (s.y - 0.5) > 0.02 && fun >= 0) fx = Math.max(fx, bx - K.lateral + fun * 0.08);
    fy += (by - 0.5) * (tem ? 0.16 : 0.34); return this.paraCampo(clamp(fx, 0.06, 0.95), clamp(fy, 0.04, 0.96), d);
  }
  paraCampo(fx: number, fy: number, d: number): [number, number] { return d > 0 ? [fx * CAMPO.L, fy * CAMPO.W] : [(1 - fx) * CAMPO.L, (1 - fy) * CAMPO.W]; }
  posGol(a: Agente): [number, number] {
    const g = this.golX(a.t === 0 ? 1 : 0), s = g === 0 ? 1 : -1; const dx = this.b.x - g, dy = this.b.y - CY, d = Math.hypot(dx, dy) || 1; const fora = clamp(d * 0.1 + (this.T[a.t].tat.func[0] ?? 0) * 1.5, 1, d > 50 ? 13 : 5.5);
    return [g + s * Math.max(0.6, Math.abs(dx / d) * fora), CY + clamp((dy / d) * fora, -3, 3)];
  }
  linhaImp(t: 0 | 1): number { // coordenada x a partir da qual o atacante de t está impedido
    const d = this.dir(t); const l = this.T[t ? 0 : 1].ag.map((a) => a.x * d).sort((a, b) => b - a); const pen = l[1] ?? l[0] ?? 0; return Math.max(pen, this.b.x * d, 52.5 * d) * d;
  }

  mover() {
    const b = this.b; const dono = b.dono; const viva = !this.rei;
    if (this.tick % 4 === 0) {
      for (const T of this.T) { const lin = this.linhaImp(T.ag[0]?.t ?? 0); for (const a of T.ag) { const [x, y] = this.ancora(a, this.rei?.tipo === 'saida'); a.tx = x; a.ty = y; a.corre = 0.62; const s = T.slots[a.slot]; const d = this.dir(a.t);
        if (viva && !a.gk && a !== dono && (dono?.t ?? b.ult) === a.t) {
          // sem a bola, no ataque: oferece opção, infiltra e respeita a linha
          a.tx += Math.sin(this.tick * 0.013 + a.slot * 2.1) * 3; a.ty += Math.cos(this.tick * 0.011 + a.slot * 1.7) * 3;
          const perto = Math.abs(this.golX(a.t) - b.x) < 38, ponta = s.x > 0.45 && Math.abs(s.y - 0.5) > 0.3, meia = s.x > 0.3 && s.x < 0.65 && !ponta;
          if (a.correndo > 0) { a.tx = this.golX(a.t) - d * (meia ? 13 : 8); a.ty = CY + (a.y - CY) * (ponta ? K.segundoPau : 0.55); a.corre = 1; a.correndo -= 4 * DT; }
          else if (s.x > 0.3 && this.r.chance((s.x > 0.4 ? 0.022 : 0.006) + (s.x > 0.65 && !ponta ? 0.02 : 0) + (perto && (ponta || meia) ? K.sobe : 0) + (T.tat.func[a.slot] ?? 0) * 0.008)) a.correndo = 1.8;
          if ((a.tx - lin) * d > -0.6 && a.correndo < 0.6) a.tx = lin - d * 0.2;
        } } }
      if (viva && dono && !dono.gk) this.marcar(dono.t ? 0 : 1, dono); if (viva && dono?.gk) for (const a of this.T[dono.t ? 0 : 1].ag) if (!a.gk) a.corre = 0.55;
      if (viva && !dono) this.disputar();
      if (this.rei) this.posReinicio();
    }
    if (dono) { this.conduzir(dono); }
    if (this.chute?.gk) { const g = this.chute.gk; if (Math.abs(b.x - g.x) < 14) { g.ty = this.chute.fim === 'gol' ? CY + (this.chute.y - CY) * 0.55 : this.chute.y; g.tx = g.x; g.corre = 1.25; g.mergulho = 0.5; } }
    for (const a of this.todos()) {
      const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy); let v = this.velMax(a) * a.corre * (a === dono ? 0.86 : 1); if (d < 2) v *= Math.max(d / 2, 0.12); if (a.tcd > 0.35) v *= 0.35;
      const ux = d > 0.05 ? (dx / d) * v : 0, uy = d > 0.05 ? (dy / d) * v : 0; const ac = Math.min(1, 6.5 * DT); a.vx += (ux - a.vx) * ac; a.vy += (uy - a.vy) * ac; a.x = clamp(a.x + a.vx * DT, -3, CAMPO.L + 3); a.y = clamp(a.y + a.vy * DT, -3, CAMPO.W + 3);
      if (a.cd > 0) a.cd -= DT; if (a.tcd > 0) a.tcd -= DT; if (a.mergulho > 0) a.mergulho -= DT; if (Math.hypot(a.vx, a.vy) > 0.4) a.f = Math.atan2(a.vy, a.vx);
      const T = this.T[a.t]; a.en = Math.max(12, a.en - DT / SEG_MIN * (a.gk ? 0.06 : K.cansaco * this.calor * (1.42 - a.p.at.res / 170) * (0.55 + 0.5 * Math.hypot(a.vx, a.vy) / 6) * (0.88 + T.tat.press * 0.04) * T.ef.fol));
    }
    // evita sobreposição
    const l = this.todos(); for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], c = l[j], dx = c.x - a.x, dy = c.y - a.y, d2 = dx * dx + dy * dy; if (d2 < 1.2 && d2 > 0.0001) { const d = Math.sqrt(d2), p = (1.095 - d) * 0.25; a.x -= dx / d * p; a.y -= dy / d * p; c.x += dx / d * p; c.y += dy / d * p; } }
  }
  marcar(t: 0 | 1, dono: Agente) {
    const T = this.T[t]; const g = this.golX(dono.t); const d = this.dir(dono.t); const l = T.ag.filter((a) => !a.gk).sort((a, c) => this.dist(a, dono) - this.dist(c, dono)); const alt = (dono.x * d + (d < 0 ? CAMPO.L : 0)) / CAMPO.L; // 0..1 avanço do adversário
    const pressiona = alt > 0.62 - T.tat.press * 0.09; const n = alt > 0.72 || T.tat.press >= 4 ? 2 : 1;
    l.forEach((a, i) => {
      if (a.tcd > 0.35) return;
      if (i < n && (pressiona || this.dist(a, dono) < 7)) { const k = i === 0 ? 0.9 : 2.6; const ux = g - dono.x, uy = CY - dono.y, q = Math.hypot(ux, uy) || 1; a.tx = dono.x + dono.vx * 0.25 + (ux / q) * k; a.ty = dono.y + dono.vy * 0.25 + (uy / q) * k; a.corre = i === 0 ? 0.97 : 0.88; return; }
      // marcação: cola no rival mais perigoso da sua zona, entre ele e o gol
      let m: Agente | null = null, md = 11; for (const o of this.T[dono.t].ag) { if (o === dono || o.gk) continue; const q = Math.hypot(o.x - a.tx, o.y - a.ty) - (o.correndo > 0 ? 3 : 0); if (q < md) { md = q; m = o; } }
      if (m) { const per = clamp((alt - 0.3) * 1.4, 0.1, K.marcacao); const ux = g - m.x, uy = CY - m.y, q = Math.hypot(ux, uy) || 1; a.tx += (m.x + (ux / q) * 2.3 - a.tx) * per; a.ty += (m.y + (uy / q) * 2.3 - a.ty) * per; a.corre = m.correndo > 0 ? 0.98 : 0.74; }
    });
  }
  dist(a: { x: number; y: number }, c: { x: number; y: number }) { return Math.hypot(a.x - c.x, a.y - c.y); }
  /** Bola solta: quem chega antes vai nela. */
  disputar() {
    const b = this.b; if (this.chute) return; let px = b.x, py = b.y, vx = b.vx, vy = b.vy; const pts: [number, number, number][] = [];
    for (let i = 0; i < 24; i++) { const at = b.z > 0.3 && b.alto ? 0.985 : 0.92; px += vx * 0.125; py += vy * 0.125; vx *= at; vy *= at; pts.push([px, py, (i + 1) * 0.125]); }
    for (const T of this.T) {
      let m: Agente | null = null, mt = 99, mp: [number, number] = [b.x, b.y];
      for (const a of T.ag) { if (a.tcd > 0.4 || a.cd > 0) continue; const vm = this.velMax(a); for (const [x, y, t] of pts) { if (x < 0 || x > CAMPO.L || y < 0 || y > CAMPO.W) break; if (a.gk && Math.abs(x - this.golX(a.t ? 0 : 1)) > 14) continue; const q = Math.max(0, Math.hypot(a.x - x, a.y - y) - 0.8) / vm; const pt = q <= t ? t + (a === b.alvo ? -0.4 : 0) : t + (q - t) * 3; if (pt < mt) { mt = pt; m = a; mp = [x, y]; } } }
      if (m) { m.tx = mp[0]; m.ty = mp[1]; m.corre = 1; } if (b.alvo && b.alvo.t === m?.t && b.alvo !== m) { b.alvo.tx = mp[0]; b.alvo.ty = mp[1]; b.alvo.corre = 1; }
    }
  }
  conduzir(a: Agente) {
    const d = this.dir(a.t), g = this.golX(a.t); if (a.gk) { a.tx = a.x; a.ty = a.y; return; } if (this.tick % 4) return;
    // direção livre: testa ângulos à frente
    let bs = -99, bx = a.x + d * 5, by = a.y; for (const an of [-1.2, -0.7, -0.35, 0, 0.35, 0.7, 1.2]) { const bas = Math.atan2(CY - a.y, g - a.x) * 0.55 + (d > 0 ? 0 : a.y > CY ? -Math.PI * 0.45 : Math.PI * 0.45); const q = (Math.abs(g - a.x) > 30 ? (d > 0 ? 0 : Math.PI) : bas) + an; const x = a.x + Math.cos(q) * 6, y = a.y + Math.sin(q) * 6; if (x < 1 || x > 104 || y < 1 || y > 67) continue; let livre = 9; for (const o of this.T[a.t ? 0 : 1].ag) livre = Math.min(livre, Math.hypot(o.x - x, o.y - y)); const s = livre * 0.5 + (Math.hypot(g - a.x, CY - a.y) - Math.hypot(g - x, CY - y)) * 0.42 + this.r.next() * 0.5; if (s > bs) { bs = s; bx = x; by = y; } }
    a.tx = bx; a.ty = by; a.corre = 0.95;
  }

  // ---------------------------------------------------------------- decisões com a bola
  xg(x: number, y: number, t: 0 | 1, cab = false) { const g = this.golX(t); const d = Math.hypot(g - x, CY - y); const ang = Math.abs(Math.atan2(GOLW * Math.abs(g - x), (g - x) ** 2 + (CY - y) ** 2 - (GOLW / 2) ** 2)); const ideal = 2 * Math.atan(GOLW / 2 / Math.max(d, 1)); return (1 / (1 + Math.exp(-(0.3 - 0.142 * d)))) * clamp(ang / ideal, 0.15, 1) * (cab ? 0.62 : 1); }
  pressao(a: Agente) { let m = 99; for (const o of this.T[a.t ? 0 : 1].ag) m = Math.min(m, this.dist(a, o)); return m; }
  decidir(a: Agente) {
    const posA = this.T[a.t].slots[a.slot].pos, nove = posA === 'ATA'; const T = this.T[a.t], t = T.tat, r = this.r, d = this.dir(a.t), g = this.golX(a.t); const pr = this.pressao(a), dg = Math.hypot(g - a.x, CY - a.y);
    if (!a.gk && dg < 32) { const x = this.xg(a.x, a.y, a.t); const quer = x * K.vontadeChute * (1 + (this.at(a, 'fin') - 60) * 0.008) * (1 + (t.ment - 3) * 0.08 + (t.func[a.slot] ?? 0) * 0.07) * (pr < 1.2 ? 0.6 : 1) + (dg < 26 ? K.chuteLonge * (1 + t.ritmo * 0.1) * (nove ? 0.5 : posA === 'MEI' || posA === 'MC' || posA === 'VOL' ? K.meiaBate : 1.1) : 0); if (r.chance(nove && dg > 13 ? quer * K.espera9 : quer)) return this.chutar(a, false); }
    const op = this.T[a.t ? 0 : 1].ag; let melhor: Agente | null = null, ms = -99, mAlto = false; const vis = this.at(a, 'pas'); const lin = this.linhaImp(a.t);
    for (const m of T.ag) {
      if (m === a || (m.gk && dg < 60) || m.machucado) continue; const dm = this.dist(a, m); if (dm < 3.5 || dm > 46) continue; if ((m.x - lin) * d > 0.2 && r.chance(K.impArrisca + vis * 0.003)) continue;
      const lx = m.x + m.vx * 0.5 - a.x, ly = m.y + m.vy * 0.5 - a.y, L2 = lx * lx + ly * ly; let ris = 0, perto = 99; for (const o of op) { const k = clamp(((o.x - a.x) * lx + (o.y - a.y) * ly) / L2, 0, 1); const q = Math.hypot(a.x + lx * k - o.x, a.y + ly * k - o.y); if (k > 0.08 && k < 0.97) ris += q < 0.9 + dm * 0.05 ? 1 : q < 1.8 + dm * 0.07 ? 0.4 : 0; perto = Math.min(perto, this.dist(o, m)); }
      const av = (m.x - a.x) * d; const alto = dm > 27 || (ris >= 1 && dm > 14); const dgm = Math.hypot(g - m.x, CY - m.y); const cruz = Math.abs(a.y - CY) > 17 && Math.abs(g - a.x) < 26 && dgm < 14;
      let s = av * (K.avanco + t.ritmo * 0.012 + (t.ment - 3) * 0.01) + Math.min(perto, 8) * 0.24 - ris * (alto ? 0.35 : 1.6) - (alto ? (cruz ? 0.9 : K.freioLonga) : 0) - Math.abs(dm - 14) * 0.025 + (dgm < 18 ? 1.1 : 0) + (cruz ? 1.5 + K.cruza : 0) + (m.correndo > 0 ? 0.6 : 0) - (dgm < 20 && perto < 1.8 ? K.lota : 0) - (T.slots[m.slot].pos === 'ATA' ? K.pivo : 0) - (m.gk ? 1.6 : 0) + (nove && dg > 13 && dg < 34 && !m.gk && perto > 2.6 && dgm < 30 ? K.parede : 0) + r.gauss(0, 1.1 - vis * 0.006); if (a.gk && av > 30) s += 0.3;
      if (s > ms) { ms = s; melhor = m; mAlto = alto; }
    }
    const frente = op.some((o) => (o.x - a.x) * d > -0.5 && (o.x - a.x) * d < 7 && Math.abs(o.y - a.y) < 4); const drible = (frente ? 0.1 : 1.9) + (this.at(a, 'dri') - 60) * 0.028 - (pr < 2 ? 0.5 : 0) - t.ritmo * 0.12;
    if (a.gk || !melhor || ms > drible || (pr < 1.6 && r.chance(0.5))) { if (melhor) return this.passar(a, melhor, mAlto); if (a.gk) return this.chutao(a); }
    this.decide = r.range(0.3, 0.6);
  }
  soltar(a: Agente) { const b = this.b; b.dono = null; b.ult = a.t; b.chutou = a; a.cd = 0.45; b.tentou.clear(); b.t = 0; b.imp = null; }
  passar(a: Agente, m: Agente, alto: boolean, precisao = 1) {
    const b = this.b, r = this.r; this.s[a.t].passes++; const d0 = this.dist(a, m); const tv = alto ? 0.75 + d0 / 26 : d0 / 17; const d = this.dir(a.t);
    const er = (1.5 - this.at(a, 'pas') * 0.0115 + (3 - this.gramado) * 0.05 + this.piso.passe) * (alto ? 1.6 : 1) * (this.pressao(a) < 1.6 ? 1.35 : 1) * (0.35 + d0 / 24) / precisao; let x = m.x + m.vx * tv * 0.75 + (m.correndo > 0 ? d * 2.2 : 0) + r.gauss(0, er), y = m.y + m.vy * tv * 0.75 + r.gauss(0, er); x = clamp(x, 0.5, 104.5); 
    const alem = (m.x - this.linhaImp(a.t)) * d; const imp = !this.reinicioSemImp && (alem > 0.15 || (m.correndo > 0 && alem > -2.4 && (m.x - a.x) * d > 3 && r.chance(K.impCorre * (0.7 + this.T[a.t ? 0 : 1].tat.linha * 0.1)))); this.soltar(a); b.alvo = m; b.ass = a; b.imp = imp ? m : null; b.alto = alto;
    // cruzamento travado pela marcação: a bola sai pela linha de fundo
    const gx = this.golX(a.t); if (alto && !this.reinicioSemImp && Math.abs(gx - a.x) < 24 && Math.abs(a.y - CY) > 14 && this.pressao(a) < 3.2 && r.chance(K.trava)) { b.ult = a.t ? 0 : 1; b.chutou = null; b.alvo = null; b.ass = null; b.imp = null; b.alto = false; b.z = 0.2; b.vx = Math.sign(gx - a.x) * r.range(11, 15); b.vy = (a.y > CY ? 1 : -1) * r.range(1, 5); b.vz = 2; return; } const dx = x - a.x, dy = y - a.y, q = Math.hypot(dx, dy) || 1;
    if (alto) { b.vx = dx / tv; b.vy = dy / tv; b.vz = 9.8 * tv / 2; b.z = 0.3; } else { const v = q * 0.62 + 9; b.vx = dx / q * v; b.vy = dy / q * v; b.vz = 0; b.z = 0; }
  }
  reinicioSemImp = false;
  chutao(a: Agente) { const d = this.dir(a.t); const m = this.T[a.t].ag.filter((x) => !x.gk && (x.x - this.linhaImp(a.t)) * d < 0).sort((x, y) => (y.x - x.x) * d)[this.r.int(0, 2)] ?? this.T[a.t].ag[1]; if (m) this.passar(a, m, true); }

  chutar(a: Agente, cab: boolean, pen = false, livre = false) {
    const b = this.b, r = this.r, g = this.golX(a.t), S = this.s[a.t]; const gk = this.T[a.t ? 0 : 1].ag.find((x) => x.gk) ?? null; let x = pen ? 0.77 : this.xg(b.dono ? a.x : b.x, a.y, a.t, cab); if (livre) x *= 0.62; S.chutes++; S.xg += x; if (pen) this.ev('penalti', a.t, `${this.nm(a)} vai para a cobrança...`, a.p.id);
    const pr = this.pressao(a); const hab = this.at(a, cab ? 'cab' : 'fin'), hg = gk ? this.at(gk, 'gol') : 5; const pg = clamp(x * (pen ? 1 : K.golXg) * Math.exp((hab - 62) * (pen ? 0.004 : 0.0125) - (hg - 62) * (pen ? 0.005 : 0.0145)) * (pr < 1.3 && !pen && !livre ? 0.78 : 1), 0.004, 0.94);
    let blq: Agente | undefined; if (!pen && !livre) for (const o of this.T[a.t ? 0 : 1].ag) { if (o.gk) continue; const q = this.dist(o, a); if (q > 7 || (g - o.x) * Math.sign(g - a.x) < 0) continue; const k = Math.abs((o.y - a.y) - (CY - a.y) * ((o.x - a.x) / (g - a.x || 1))); if (k < 1.1 && r.chance(0.26)) { blq = o; break; } }
    const pAlvo = clamp(0.36 + (hab - 60) * 0.004 + x * 0.5, 0.2, 0.92); const u = r.next(); let fim: Chute['fim'];
    if (blq) fim = 'bloqueio'; else if (u < pg) fim = 'gol'; else fim = r.chance(pen ? 0.75 : Math.max(0.05, (pAlvo - pg) / (1 - pg))) ? 'defesa' : r.chance(0.07) ? 'trave' : 'fora';
    { const d = this.dir(a.t), sx = b.dono ? a.x : b.x; this.chutes.push({ m: this.minuto(), t: a.t, x: Math.abs(g - sx), y: d > 0 ? a.y : CAMPO.W - a.y, xg: x, fim, pid: a.p.id, tipo: pen ? 1 : livre ? 2 : this.tick - this.tkParada < 100 ? 3 : cab ? 4 : 0 }); } if (fim === 'gol' || fim === 'defesa') S.alvo++; const lado = r.chance(0.5) ? 1 : -1;
    const y = fim === 'gol' ? CY + lado * r.range(1.2, 3.35) : fim === 'defesa' ? CY + lado * r.range(0, 2.9) : fim === 'trave' ? CY + lado * 3.66 : CY + lado * r.range(4.2, 9); const z = fim === 'fora' && r.chance(0.4) ? r.range(2.7, 5) : r.range(0.1, 2.2);
    const as = b.ass; this.soltar(a); if (as && as !== a && as.t === a.t) b.ass = as; else b.ass = null; b.alvo = null; b.alto = false; const alvoX = fim === 'bloqueio' ? blq!.x : fim === 'defesa' && gk ? gk.x : g; const yy = fim === 'bloqueio' ? blq!.y : fim === 'defesa' && gk ? b.y + (y - b.y) * ((gk.x - b.x) / (g - b.x || 1)) : y;
    const dx = alvoX - b.x, dy = yy - b.y, q = Math.hypot(dx, dy) || 1, v = cab ? 15 : pen ? 25 : r.range(21, 27), T = q / v; b.vx = dx / q * v; b.vy = dy / q * v; b.vz = (z - b.z) / T + 4.9 * T; this.chute = { por: a, fim, y: yy, z, gk, pen, x: alvoX, blq, cab };
    if (!pen) a.nota += fim === 'defesa' ? 0.1 : fim === 'fora' ? -0.03 : 0;
  }
  resolverChute() {
    const c = this.chute!, b = this.b, a = c.por, r = this.r, outro = (a.t ? 0 : 1) as 0 | 1; this.chute = null; const N = this.nm(a);
    if (c.fim === 'gol') return this.gol(a, c.pen, c.cab);
    if (c.fim === 'defesa' && c.gk) {
      const G = this.nm(c.gk); c.gk.nota += 0.22; c.gk.mergulho = 0.6; this.ev('defesa', outro, r.pick(c.pen ? [`DEFENDEU! ${G} pega o pênalti de ${N}!`] : [`${N} arrisca e ${G} defende.`, `${G} voa e evita o gol de ${N}!`, `Boa chance de ${N}, segura ${G}.`, `${G} aparece bem no chute de ${N}.`]), c.gk.p.id);
      if (r.chance(K.segura - this.piso.solta)) { this.dominar(c.gk); this.decide = 1.1; } else if (r.chance(0.8)) { b.vx = Math.sign(this.golX(a.t) - b.x) * 9; b.vy = Math.sign(b.y - CY || 1) * 9; b.vz = 3; b.ult = outro; b.chutou = c.gk; b.alvo = null; } else { b.vx = -b.vx * 0.28; b.vy = r.range(-7, 7); b.vz = 1; b.ult = outro; b.chutou = c.gk; c.gk.cd = 0.7; } return;
    }
    if (c.fim === 'bloqueio' && c.blq) { c.blq.nota += 0.08; b.ult = outro; b.chutou = c.blq; const q = r.next(); if (q < 0.55) { b.vx = Math.sign(this.golX(a.t) - b.x) * r.range(8, 13); b.vy = Math.sign(b.y - CY || 1) * r.range(6, 11); b.vz = 3; } else { b.vx *= -0.3; b.vy = r.range(-8, 8); b.vz = 2; } this.ev('chute', a.t, r.pick([`${N} bate e a zaga trava.`, `Chute de ${N} explode na marcação.`]), a.p.id); return; }
    if (c.fim === 'trave') { this.ev('trave', a.t, `NA TRAVE! ${N} quase marca!`, a.p.id); b.vx *= -0.4; b.vy = r.range(-6, 6); b.vz = 1; return; }
    this.ev('chute', a.t, r.pick(c.cab ? [`${N} cabeceia para fora.`] : [`${N} chuta para fora.`, `${N} tenta de longe, sem direção.`, `${N} finaliza por cima!`, `Passou perto a bola de ${N}.`]), a.p.id); if (!c.pen && r.chance(K.desvio)) b.ult = outro; // desvio na zaga vira escanteio
  }
  gol(a: Agente, pen: boolean, cab: boolean) {
    this.placar[a.t]++; const as = this.b.ass && this.b.ass !== a && this.b.ass.t === a.t && !pen ? this.b.ass : null; a.nota += 1; if (as) as.nota += 0.6; const m = this.minuto(); this.gols.push({ m, pid: a.p.id, t: a.t, ast: as?.p.id, pen: pen || undefined });
    for (const o of this.T[a.t ? 0 : 1].ag) if (o.gk || this.T[o.t].slots[o.slot].x < 0.3) o.nota -= 0.18; for (const o of this.T[a.t].ag) o.nota += 0.06;
    this.ev('gol', a.t, `GOOOL! ${this.nm(a)}${pen ? ' de pênalti' : cab ? ' de cabeça' : ''}!${as ? ` Passe de ${this.nm(as)}.` : ''}`, a.p.id, as?.p.id); this.perdido += 2.2; this.b.vx *= 0.1; this.b.vy *= 0.1; this.reiniciar('saida', a.t ? 0 : 1, 52.5, 34, 3.4); this.checarGol(a, as, pen);
  }
  // ---------------------------------------------------------------- VAR
  /** Para o jogo para checagem. O tempo gasto volta nos acréscimos. */
  revisar(motivo: string, t: 0 | 1, fim: () => void) {
    this.revisoes++; const espera = this.r.range(6, 10); this.revisao = { motivo, t, espera, fim }; this.perdido += espera / SEG_MIN; if (this.acres) this.acres += Math.ceil(espera / SEG_MIN); for (const a of this.todos()) a.vx = a.vy = 0; this.ev('var', -1, `VAR em ação: ${motivo}.`);
  }
  /** Depois do gol: parte vai para checagem e uma minoria é anulada por impedimento ou falta na origem. */
  checarGol(a: Agente, as: Agente | null, pen: boolean) {
    const r = this.r; if (!this.temVar || pen || !r.chance(K.varGol)) return; const cai = r.chance(K.varAnula); const imp = r.chance(0.65);
    this.revisar(imp ? 'possível impedimento no gol' : 'possível falta na origem do gol', a.t, () => {
      if (!cai) return this.ev('var', a.t, `GOL CONFIRMADO! Vale o gol de ${this.nm(a)}.`, a.p.id);
      this.placar[a.t]--; this.gols.pop(); for (let i = this.chutes.length - 1; i >= 0; i--) if (this.chutes[i].fim === 'gol') { this.chutes[i].fim = 'anulado'; break; } a.nota -= 1; if (as) as.nota -= 0.6; for (const o of this.T[a.t].ag) o.nota -= 0.06; for (const o of this.T[a.t ? 0 : 1].ag) if (o.gk || this.T[o.t].slots[o.slot].x < 0.3) o.nota += 0.18; if (imp) this.s[a.t].imp++;
      const outro = (a.t ? 0 : 1) as 0 | 1; this.ev('var', outro, `GOL ANULADO! ${imp ? 'Impedimento' : 'Falta na origem da jogada'}. Volta tudo.`, a.p.id); this.reiniciar('falta', outro, clamp(this.golX(a.t) - this.dir(a.t) * r.range(8, 20), 6, 99), CY + r.range(-12, 12), 1.4, true);
    });
  }
  dominar(a: Agente) { const b = this.b; b.dono = a; b.vx = b.vy = b.vz = 0; b.z = 0; b.alvo = null; b.alto = false; b.imp = null; if (b.ult !== a.t) b.ass = null; b.ult = a.t; a.correndo = 0; this.decide = this.r.range(0.22, 0.6) + (6 - this.T[a.t].tat.ritmo) * 0.04; this.chute = null; }

  // ---------------------------------------------------------------- bola e contatos
  fisica() {
    const b = this.b; if (b.dono) { const a = b.dono; b.x += (a.x + Math.cos(a.f) * 0.75 - b.x) * 0.5; b.y += (a.y + Math.sin(a.f) * 0.75 - b.y) * 0.5; b.z = 0; return; }
    b.t += DT; b.x += b.vx * DT; b.y += b.vy * DT; if (b.z > 0 || b.vz > 0) { b.z += b.vz * DT; b.vz -= 9.8 * DT; if (b.z <= 0) { b.z = 0; b.vz = b.vz < -2.2 ? -b.vz * 0.48 : 0; b.vx *= 0.78; b.vy *= 0.78; } }
    if (!this.chute) { const pr = b.z > 0.05 ? 1 : this.piso.rola, k = (b.z > 0.05 ? 0.06 : 0.62) * pr; b.vx *= 1 - k * DT; b.vy *= 1 - k * DT; if (b.z === 0) { const v = Math.hypot(b.vx, b.vy), q = Math.max(0, v - 0.9 * pr * DT); if (v > 0) { b.vx *= q / v; b.vy *= q / v; } } }
  }
  contatos() {
    const b = this.b, r = this.r; if (this.chute) { const c = this.chute; if ((c.x - b.x) * b.vx <= 0 || Math.abs(c.x - b.x) < 0.2) this.resolverChute(); return; }
    if (b.z > 2.5) return; const perto = this.todos().filter((a) => a.cd <= 0 && a.tcd <= 0.4 && Math.hypot(a.x - b.x, a.y - b.y) < (a.gk ? 1.7 : b.z > 1 ? 1.5 : 1.05)); if (!perto.length) return;
    if (b.z > 1 || (b.alto && b.t > 0.3 && b.z > 0.3)) { // disputa aérea
      const l = perto.filter((a) => !b.tentou.has(a.p.id)); if (!l.length || b.vz > 1.5) return; for (const a of l) b.tentou.add(a.p.id); const m = r.weighted(l.map((a) => [a, a.gk ? 170 + this.at(a, 'gol') : Math.exp(this.at(a, 'cab') / 20) * (this.T[a.t].slots[a.slot].x < 0.3 ? 1.35 : 1) * (a === b.alvo ? 1.5 : 1)] as const)); return this.tocou(m, true);
    }
    const v = Math.hypot(b.vx, b.vy); perto.sort((a, c) => Math.hypot(a.x - b.x, a.y - b.y) - Math.hypot(c.x - b.x, c.y - b.y));
    for (const a of perto) { if (b.tentou.has(a.p.id)) continue; const alvo = a === b.alvo; const p = alvo ? 0.97 - Math.max(0, v - 14) * 0.012 : a.t === b.ult ? 0.85 : clamp(K.intercepta + (this.at(a, 'des') - 60) * 0.005 - v * 0.012, 0.1, 0.9) + (v < 5 ? 0.35 : 0); b.tentou.add(a.p.id); if (r.chance(a.gk ? 0.96 : p)) return this.tocou(a, false); if (!alvo) { b.vx *= 0.9; b.vy *= 0.9; } }
    if (v < 3) b.tentou.clear();
  }
  tocou(a: Agente, aereo: boolean) {
    const b = this.b; if (b.imp && a === b.imp) { this.s[a.t].imp++; this.ev('impedimento', a.t, `Impedimento de ${this.nm(a)}.`, a.p.id); b.imp = null; return this.reiniciar('falta', a.t ? 0 : 1, a.x, a.y, 1.1, true); }
    if (b.chutou && b.chutou.t === a.t && b.chutou !== a) { this.s[a.t].certos++; } else if (b.chutou && b.chutou.t !== a.t) a.nota += 0.025;
    if (!a.gk && !aereo && b.chutou && b.chutou.t !== a.t && Math.abs(this.golX(a.t ? 0 : 1) - a.x) < 17 && this.r.chance(K.cantoCorte)) { const g0 = this.golX(a.t ? 0 : 1); b.ult = a.t; b.chutou = a; b.alvo = null; b.ass = null; b.imp = null; b.tentou.clear(); b.t = 0; a.cd = 0.6; b.vx = Math.sign(g0 - a.x) * this.r.range(9, 14); b.vy = (a.y > CY ? 1 : -1) * this.r.range(2, 7); b.vz = 2; return; }
    const dg = Math.hypot(this.golX(a.t) - a.x, CY - a.y); if (aereo && !a.gk && dg < 14.5 && b.chutou?.t === a.t) { const as = b.chutou; b.ass = as; b.ult = a.t; return this.chutar(a, true); }
    if (aereo && !a.gk) { const own = Math.hypot(this.golX(a.t ? 0 : 1) - a.x, CY - a.y); if (own < 18 && this.r.chance(0.7)) { const d = this.dir(a.t); b.ult = a.t; b.chutou = a; a.cd = 0.5; b.ass = null; b.alvo = null; b.imp = null; const tras = this.r.chance(K.tras); b.vx = d * this.r.range(9, 16) * (tras ? -0.8 : 1); b.vy = (a.y > CY ? 1 : -1) * this.r.range(2, 9); b.vz = 5; b.alto = true; b.tentou.clear(); b.t = 0; return; } }
    if (a.gk && aereo) { this.dominar(a); this.decide = 1; return; }
    if (!a.gk && this.piso.escapa && this.r.chance(this.piso.escapa)) { b.ult = a.t; b.chutou = a; b.alvo = null; b.ass = null; b.imp = null; b.alto = false; b.tentou.clear(); b.t = 0; a.cd = 0.35; b.z = 0; b.vz = 0; b.vx = a.vx * 0.6 + this.r.range(-5, 5); b.vy = a.vy * 0.6 + this.r.range(-5, 5); return; }
    this.dominar(a);
  }
  desarmes() {
    const a = this.b.dono!; if (a.gk) return; const r = this.r;
    for (const o of this.T[a.t ? 0 : 1].ag) {
      if (o.gk || o.cd > 0 || o.tcd > 0) continue; const q = this.dist(o, a); if (q > 1.55) continue; o.cd = 0.55; const T = this.T[o.t].tat; const pf = clamp(K.falta * (1 + (this.at(o, 'agr') - 58) * 0.012) * (1 + (T.press - 3) * 0.1) * (1 + (this.at(a, 'dri') - this.at(o, 'des')) * 0.008), 0.02, 0.4) * (this.naArea(a, a.t) ? 0.1 : 1) * (o.am ? 0.6 : 1);
      if (r.chance(pf)) return this.falta(o, a); if (this.temVar && this.naArea(a, a.t) && r.chance(K.varPerdido)) return this.penaltiPerdido(o, a); const pg = clamp(K.desarme + (this.at(o, 'des') - this.at(a, 'dri')) * 0.006, 0.08, 0.7);
      if (r.chance(pg)) { o.nota += 0.035; if (r.chance(0.68)) { a.tcd = 0.5; this.dominar(o); } else { const b = this.b; b.dono = null; b.ult = r.chance(0.5) ? o.t : a.t; b.chutou = o; b.alvo = null; b.ass = null; b.tentou.clear(); b.t = 0; b.vx = r.range(-8, 8); b.vy = r.range(-8, 8); b.vz = 1; { const gx = this.golX(a.t); if (Math.abs(gx - a.x) < 20 && r.chance(0.6)) { b.ult = o.t; b.vx = Math.sign(gx - a.x) * r.range(9, 14); } } a.cd = 0.4; o.cd = 0.3; } return; }
      if (r.chance(0.42)) { o.tcd = 0.75; a.nota += 0.02; } return;
    }
  }
  naArea(p: { x: number; y: number }, atac: 0 | 1) { return Math.abs(this.golX(atac) - p.x) < 16.5 && Math.abs(p.y - CY) < 20.16; }
  falta(o: Agente, a: Agente) {
    const r = this.r; this.s[o.t].faltas++; o.nota -= 0.05; const pen = this.naArea(a, a.t); const dg = Math.hypot(this.golX(a.t) - a.x, CY - a.y); const clara = this.xg(a.x, a.y, a.t) > 0.17 && !this.T[o.t].ag.some((z) => z !== o && !z.gk && (z.x - a.x) * this.dir(a.t) > 0);
    const verm = r.chance(clara && !pen ? 0.55 : 0.003), am = !verm && r.chance(K.amarelo * (dg < 35 ? 1.25 : 0.9) * (pen ? 1.5 : 1)); if (r.chance(0.011 * this.T[a.t].ef.les)) this.lesionar(a);
    if (!pen && !a.machucado && r.chance(0.13) && dg < 60) { this.ev('vantagem', a.t, `Falta em ${this.nm(a)}, mas o árbitro manda seguir!`, a.p.id); if (verm || am) this.cartPend.push({ a: o, v: verm }); o.tcd = 1.1; return; }
    this.ev(pen ? 'penalti' : 'falta', a.t, pen ? `PÊNALTI! ${this.nm(o)} derruba ${this.nm(a)} na área!` : r.pick([`Falta de ${this.nm(o)} em ${this.nm(a)}.`, `${this.nm(o)} para ${this.nm(a)} com falta.`, `${this.nm(a)} sofre falta.`]), a.p.id, o.p.id);
    const revPen = this.temVar && pen && r.chance(K.varPenalti), revVerm = this.temVar && verm && !revPen; if ((verm || am) && !revPen && !revVerm) this.cartao(o, verm); this.reiniciar(pen ? 'penalti' : 'falta', a.t, pen ? this.golX(a.t) - this.dir(a.t) * 11 : a.x, pen ? CY : a.y, pen ? 3 : dg < 30 ? 1.9 : 1.1);
    if (revPen) { const cai = r.chance(K.varPenCai); this.revisar(`pênalti em ${this.nm(a)}`, a.t, () => { if (!cai) { this.ev('var', a.t, 'PÊNALTI CONFIRMADO!', a.p.id); if (verm || am) this.cartao(o, verm); return; } this.s[o.t].faltas--; this.ev('var', o.t, 'PÊNALTI CANCELADO! O árbitro viu na tela que não houve falta.', o.p.id); this.reiniciar('meta', o.t, this.golX(a.t) === 0 ? 5.5 : 99.5, CY, 1.2); }); }
    else if (revVerm) { const cai = r.chance(K.varVermCai); this.revisar(`cartão vermelho de ${this.nm(o)}`, o.t, () => { this.ev('var', o.t, cai ? 'O árbitro volta atrás: é só amarelo.' : 'Expulsão confirmada.', o.p.id); this.cartao(o, !cai); }); }
  }
  /** Lance na área que o árbitro deixou passar e a cabine manda ver. */
  penaltiPerdido(o: Agente, a: Agente) {
    const r = this.r, sim = r.chance(K.varPenDado); const x = this.b.x, y = this.b.y; this.reiniciar('falta', o.t, clamp(x, 4, 101), clamp(y, 4, 64), 1, true);
    this.revisar(`possível pênalti em ${this.nm(a)}`, a.t, () => { if (!sim) { this.ev('var', o.t, 'Nada de pênalti. Segue o jogo.', a.p.id); return; } this.s[o.t].faltas++; this.ev('penalti', a.t, `PÊNALTI! Depois de ver na tela, o árbitro marca falta de ${this.nm(o)} em ${this.nm(a)}.`, a.p.id, o.p.id); if (r.chance(0.35)) this.cartao(o, false); this.reiniciar('penalti', a.t, this.golX(a.t) - this.dir(a.t) * 11, CY, 3); });
  }
  cartao(o: Agente, verm: boolean) {
    if (o.fora) return; const m = this.minuto(); if (!verm) { o.am++; o.nota -= 0.3; this.cartoes.push({ pid: o.p.id, t: o.t, m, v: false }); this.ev('amarelo', o.t, o.am === 2 ? `Segundo amarelo para ${this.nm(o)}!` : `Amarelo para ${this.nm(o)}.`, o.p.id); }
    if (verm || o.am >= 2) { this.cartoes.push({ pid: o.p.id, t: o.t, m, v: true }); o.nota -= 1.5; this.ev('vermelho', o.t, `EXPULSO! ${this.nm(o)} está fora do jogo.`, o.p.id); this.perdido += 1; this.tirar(o); }
  }
  tirar(o: Agente) { o.fora = true; const T = this.T[o.t]; T.ag = T.ag.filter((x) => x !== o); T.sairam.push(o); T.pend = T.pend.filter((p) => p.sai !== o.p.id); if (this.b.dono === o) this.b.dono = null; if (this.b.alvo === o) this.b.alvo = null; if (this.rei?.quem === o) this.rei.quem = null; if (o.gk) { const n = [...T.ag].sort((a, b) => b.p.at.gol - a.p.at.gol)[0]; if (n) { n.gk = true; n.slot = 0; } } }
  lesionar(a: Agente) { if (a.machucado) return; a.machucado = true; this.lesoes.push({ pid: a.p.id, turnos: duracaoLesao(this.r) }); this.ev('lesao', a.t, `${this.nm(a)} sente lesão e precisa de atendimento.`, a.p.id); this.perdido += 1.2; }

  // ---------------------------------------------------------------- bola parada
  reiniciar(tipo: Reinicio['tipo'], t: 0 | 1, x: number, y: number, espera: number, ind = false) {
    const b = this.b; b.dono = null; b.alvo = null; b.imp = null; b.ass = null; b.chutou = null; this.chute = null; this.rei = { tipo, t, x: clamp(x, 0, 105), y: clamp(y, 0, 68), espera, quem: null, ind };
    for (const c of this.cartPend.splice(0)) this.cartao(c.a, c.v); this.aplicarSubs();
  }
  escolherBatedor(): Agente | null {
    const R = this.rei!, T = this.T[R.t]; if (!T.ag.length) return null; const por = (id: string | null) => T.ag.find((a) => a.p.id === id && !a.machucado); if (R.tipo === 'meta') return T.ag.find((a) => a.gk) ?? T.ag[0]; if (R.tipo === 'penalti') return por(T.tat.pen) ?? [...T.ag].filter((a) => !a.gk).sort((a, b) => b.p.at.fin - a.p.at.fin)[0];
    if (R.tipo === 'escanteio') return por(T.tat.esc) ?? [...T.ag].filter((a) => !a.gk).sort((a, b) => b.p.at.pas - a.p.at.pas)[0]; if (R.tipo === 'falta' && !R.ind && Math.hypot(this.golX(R.t) - R.x, CY - R.y) < 34) return por(T.tat.falta) ?? null; return [...T.ag].filter((a) => !a.gk || R.tipo === 'falta').sort((a, b) => this.dist(a, R) - this.dist(b, R))[0] ?? T.ag[0];
  }
  posReinicio() {
    const R = this.rei!; if (!R.quem) R.quem = this.escolherBatedor(); const q = R.quem; const d = this.dir(R.t), g = this.golX(R.t); if (!q) return;
    if (R.tipo === 'escanteio') { let i = 0; const l = this.T[R.t].ag.filter((a) => a !== q && !a.gk).sort((a, b) => b.p.at.cab - a.p.at.cab); for (const a of l) if (i < 5) { a.tx = g - d * (6 + (i % 3) * 3.2); a.ty = CY + [-4, 4, 0, -7, 7][i]; a.corre = 1.3; i++; } let j = 0; for (const o of [...this.T[R.t ? 0 : 1].ag].sort((a, b) => b.p.at.cab - a.p.at.cab)) if (!o.gk && j < 7) { o.tx = g - d * (4.6 + (j % 3) * 3); o.ty = CY + [-3.4, 3.4, 0.6, -6.4, 6.4, -1.5, 9][j]; o.corre = 1.2; j++; } else if (o.gk) { o.tx = g - d * 1; o.ty = CY; } }
    if (R.tipo === 'penalti') { let i = 0; for (const a of this.todos()) if (a !== q && !a.gk) { a.tx = Math.abs(g - a.tx) < 21 ? g - d * 21 : a.tx; if (Math.abs(g - a.tx) < 22) a.ty = 10 + (i++ * 5.2) % 48; } else if (a.gk && a.t !== R.t) { a.tx = g - d * 0.5; a.ty = CY; } }
    if (R.tipo === 'falta' || R.tipo === 'escanteio' || R.tipo === 'lateral') { const dg = Math.hypot(g - R.x, CY - R.y); const op = this.T[R.t ? 0 : 1].ag.filter((a) => !a.gk); if (R.tipo === 'falta' && dg < 29 && !R.ind) { const n = dg < 23 ? 4 : 3; const ux = (g - R.x) / dg, uy = (CY - R.y) / dg; [...op].sort((a, b) => this.dist(a, R) - this.dist(b, R)).slice(0, n).forEach((o, i) => { const k = (i - (n - 1) / 2) * 1.15; o.tx = R.x + ux * 9.2 - uy * k; o.ty = R.y + uy * 9.2 + ux * k; o.corre = 1; }); } const min = R.tipo === 'lateral' ? 2 : 9.2; for (const o of op) { const dx = o.tx - R.x, dy = o.ty - R.y, k = Math.hypot(dx, dy); if (k < min) { o.tx = R.x + (k > 0.1 ? dx / k : -d) * min; o.ty = clamp(R.y + (k > 0.1 ? dy / k : 0) * min, 1, 67); } } }
    q.tx = R.x - (R.tipo === 'lateral' ? 0 : d * 0.6); q.ty = R.y + (R.tipo === 'lateral' ? (R.y < 34 ? -0.4 : 0.4) : 0); q.corre = 1.35;
  }
  parado() {
    const R = this.rei!, b = this.b; if (!R.quem || R.quem.fora) R.quem = this.escolherBatedor(); const q = R.quem; if (!q) { this.rei = null; return; } R.espera -= DT; const festa = R.tipo === 'saida' && R.espera > 1.1 && this.relogio > 2;
    if (!festa) { b.x += (R.x - b.x) * 0.25; b.y += (R.y - b.y) * 0.25; b.z *= 0.7; b.vx = b.vy = b.vz = 0; } else { this.fisicaLivre(); }
    if (R.espera > 0) return; if (this.dist(q, R) > 1.6 && R.espera > -2) return; q.x = R.x; q.y = R.y; b.x = R.x; b.y = R.y; b.z = 0; b.dono = q; b.ult = R.t; this.rei = null; this.reinicioSemImp = R.tipo !== 'falta' && R.tipo !== 'saida'; const r = this.r, T = this.T[R.t], d = this.dir(R.t), dg = Math.hypot(this.golX(R.t) - R.x, CY - R.y); const outros = T.ag.filter((a) => a !== q && !a.gk);
    if (R.tipo === 'escanteio' || (R.tipo === 'falta' && dg < 45)) this.tkParada = this.tick;
    if (R.tipo === 'penalti') this.chutar(q, false, true);
    else if (R.tipo === 'escanteio' || (R.tipo === 'falta' && dg < 45 && dg >= 27 && Math.abs(this.golX(R.t) - R.x) < 40)) { const al = outros.filter((a) => Math.hypot(this.golX(R.t) - a.x, CY - a.y) < 18); const m = al.length && (R.tipo === 'escanteio' || r.chance(0.6)) ? r.weighted(al.map((a) => [a, Math.exp(a.p.at.cab / 18) * (T.slots[a.slot].x < 0.3 ? 2.4 : T.slots[a.slot].pos === 'ATA' ? 0.6 : 1)] as const)) : null; if (m && r.chance(0.86)) this.passar(q, m, true, 1.25); else this.curto(q, outros); }
    else if (R.tipo === 'falta' && !R.ind && dg < 27 && r.chance(dg < 22 ? 0.8 : 0.5)) { this.ev('chute', R.t, `${this.nm(q)} bate a falta direto para o gol...`, q.p.id); this.chutar(q, false, false, true); }
    else if (R.tipo === 'meta') { if (r.chance(0.35 + T.tat.ritmo * 0.08)) this.chutao(q); else this.curto(q, outros); } else if (R.tipo === 'saida') { const m = outros.filter((a) => (a.x - 52.5) * d < 0).sort((a, c) => this.dist(a, q) - this.dist(c, q))[0]; if (m) this.passar(q, m, false, 1.5); } else this.curto(q, outros); this.reinicioSemImp = false; q.cd = 0.8;
  }
  fisicaLivre() { const b = this.b; b.x = clamp(b.x + b.vx * DT, -2, 107); b.y += b.vy * DT; b.z = Math.max(0, b.z - 3 * DT); b.vx *= 0.9; b.vy *= 0.9; }
  curto(q: Agente, l: Agente[]) { const op = this.T[q.t ? 0 : 1].ag; const m = [...l].filter((a) => this.dist(a, q) > 3).map((a) => ({ a, s: this.dist(a, q) + (op.some((o) => this.dist(o, a) < 2.5) ? 12 : 0) + this.r.range(0, 6) })).sort((a, b) => a.s - b.s)[0]?.a; if (m) this.passar(q, m, this.dist(m, q) > 25, 1.3); else { this.b.dono = q; this.decide = 0.3; } }
  limites() {
    const b = this.b; if (this.chute) { if (b.x > -0.3 && b.x < 105.3) return; /* a bola pode cruzar a linha entre dois passos: o chute ainda precisa ser resolvido */ return this.resolverChute(); } if (b.x >= 0 && b.x <= 105 && b.y >= 0 && b.y <= 68) return; const d = b.dono; if (d) { d.x = clamp(d.x, 0.4, 104.6); d.y = clamp(d.y, 0.4, 67.6); b.x = clamp(b.x, 0.1, 104.9); b.y = clamp(b.y, 0.1, 67.9); return; } const outro = (b.ult ? 0 : 1) as 0 | 1;
    if (b.y < 0 || b.y > 68) return this.reiniciar('lateral', outro, clamp(b.x, 1, 104), b.y < 0 ? 0 : 68, 0.55);
    const g = b.x < 0 ? 0 : 105; const def = (this.golX(0) === g ? 1 : 0) as 0 | 1; if (b.ult === def) { this.s[def ? 0 : 1].esc++; const at = (def ? 0 : 1) as 0 | 1; this.ev('escanteio', at, `Escanteio para o ataque.`); this.reiniciar('escanteio', at, g, b.y < CY ? 0.3 : 67.7, K.cantoEspera); } else this.reiniciar('meta', def, g === 0 ? 5.5 : 99.5, CY + (b.y < CY ? -5 : 5), 1);
  }

  // ---------------------------------------------------------------- substituições
  limiteSubs() { const p = this.tempo > 2 ? 1 : 0; return { subs: REGRAS.subs.max + p * REGRAS.subs.extraProrrogacao, paradas: REGRAS.subs.paradas + p * REGRAS.subs.extraProrrogacao }; }
  /** Pede uma troca. Devolve o motivo da recusa ou null. A troca acontece na próxima parada. */
  pedirSub(t: 0 | 1, sai: string, entra: string): string | null {
    const T = this.T[t], L = this.limiteSubs(); if (!T.ag.some((a) => a.p.id === sai)) return 'Esse jogador não está em campo.'; if (!T.banco.includes(entra)) return 'Esse jogador não está no banco.'; if (T.pend.some((p) => p.sai === sai || p.entra === entra)) return 'Já há uma troca pedida com esse jogador.';
    if (T.usados + T.pend.length >= L.subs) return `Você já usou as ${L.subs} substituições.`; if (T.paradas >= L.paradas && !this.pausaLivre()) return `Você já usou as ${L.paradas} paradas.`; T.pend.push({ sai, entra }); if (this.pausa && this.pausa !== 'fim') this.aplicarSubs(); return null;
  }
  cancelarSub(t: 0 | 1, sai: string) { this.T[t].pend = this.T[t].pend.filter((p) => p.sai !== sai); }
  pausaLivre() { return this.pausa === 'intervalo' || this.pausa === 'prorrogacao' || (this.pausa === 'hidratacao' && !REGRAS.subs.hidratacaoContaParada); }
  paradaAtual = [-1, -1];
  aplicarSubs() {
    for (const t of [0, 1] as const) {
      const T = this.T[t]; if (!T.pend.length) continue; const L = this.limiteSubs(); const mesma = this.pausa === 'hidratacao' && this.paradaAtual[t] === this.tick; if (!this.pausaLivre() && !mesma) { if (T.paradas >= L.paradas) { T.pend = []; continue; } T.paradas++; this.paradaAtual[t] = this.tick; this.perdido += 1; }
      for (const s of T.pend.splice(0)) { const a = T.ag.find((x) => x.p.id === s.sai); const p = this.J[s.entra]; if (!a || !p || T.usados >= L.subs) continue; T.usados++; T.banco = T.banco.filter((x) => x !== s.entra); const n = this.agente(p, t, a.slot, this.minuto()); n.gk = a.gk; n.x = clamp(a.x, 20, 85); n.y = a.y; if (this.pausa === null) { n.x = 52.5; n.y = -1; } T.ag = T.ag.map((x) => (x === a ? n : x)); a.fora = true; T.sairam.push(a); if (this.rei?.quem === a) this.rei.quem = null; const xi = T.tat.xi.indexOf(s.sai); if (xi >= 0) T.tat.xi[xi] = s.entra; this.ev('sub', t, `Entra ${this.nm(n)}, sai ${this.nm(a)}.`, n.p.id, a.p.id); }
    }
  }
  iaTrocas(t: 0 | 1) {
    const T = this.T[t], m = this.minuto(), L = this.limiteSubs(), r = this.r; const les = T.ag.filter((a) => a.machucado); const troca = (a: Agente, of = 0) => { const pos = T.slots[a.slot].pos; const l = T.banco.filter((x) => !T.pend.some((p) => p.entra === x) && (this.J[x].pos === 'GOL') === a.gk).map((x) => this.J[x]).sort((x, y) => ovrEm(y, pos) + of * y.at.fin * 0.1 - ovrEm(x, pos) - of * x.at.fin * 0.1); if (l[0]) this.pedirSub(t, a.p.id, l[0].id); };
    if (les.length && T.usados < L.subs) { for (const a of les) if (!T.pend.some((p) => p.sai === a.p.id)) troca(a); return; } if (!T.ia || m < T.proxIA || T.paradas >= L.paradas) return; T.proxIA = m + r.int(9, 15); const falta = L.subs - T.usados; if (falta <= 0) return;
    const saldo = this.placar[t] - this.placar[t ? 0 : 1]; const l = T.ag.filter((a) => !a.gk && a.entrou === 0).sort((a, b) => a.en - a.am * -14 - (b.en - b.am * -14) || 0).sort((a, b) => (a.en - a.am * 14 + a.nota * 3) - (b.en - b.am * 14 + b.nota * 3)); for (const a of l.slice(0, Math.min(falta, T.paradas === L.paradas - 1 ? falta : 2))) troca(a, saldo < 0 ? 1 : saldo > 0 && m > 70 ? -1 : 0);
  }
  /** Decisões do técnico da IA durante o jogo: placar, tempo, superioridade numérica e fôlego. */
  iaPlano(t: 0 | 1) {
    const T = this.T[t]; if (!T.ia) return; const m = this.minuto(), saldo = this.placar[t] - this.placar[t ? 0 : 1] + (this.mata ? (t ? -1 : 1) * this.mata.saldo : 0), homens = T.ag.length - this.T[t ? 0 : 1].ag.length; const en = T.ag.reduce((s, a) => s + a.en, 0) / Math.max(1, T.ag.length);
    let ment = T.ment0; if (m > 55) ment = saldo < 0 ? (m > 78 ? 5 : Math.max(4, ment)) : saldo > 1 ? Math.min(3, ment) : saldo > 0 && m > 72 ? 2 : ment; if (homens < 0 && saldo >= 0) ment = Math.min(ment, 2); else if (homens > 0 && saldo <= 0) ment = Math.max(ment, 4); T.tat.ment = ment;
    T.tat.press = clamp(saldo < 0 && m > 70 ? 4 : en < 58 ? 2 : homens < 0 ? 2 : T.press0, 1, 5); T.tat.ritmo = clamp(saldo < 0 && m > 75 ? 5 : saldo > 0 && m > 78 ? 2 : T.ritmo0, 1, 5);
    // com um a menos, fecha o time em linha de quatro
    if (homens < 0 && !T.fechou && T.slots.filter((s) => s.x < 0.3).length > 0) { T.fechou = true; if (T.tat.form !== '4-4-2' && T.tat.form !== '4-1-4-1') this.setTatica(t, { form: saldo < 0 ? '4-4-2' : '4-1-4-1' }); }
  }
  setTatica(t: 0 | 1, p: Partial<Tactics>) {
    const T = this.T[t]; const forma = p.form && p.form !== T.tat.form; Object.assign(T.tat, p); if (!forma) return; T.slots = FORMACOES[T.tat.form]; T.tat.pos = null; T.tat.func = Array(11).fill(0); const livres = new Set(T.slots.map((_, i) => i)); livres.delete(0); const cs = T.ag.filter((a) => !a.gk); const pares = cs.flatMap((a) => [...livres].map((i) => ({ a, i, v: ovrEm(a.p, T.slots[i].pos) }))).sort((x, y) => y.v - x.v); const ok = new Set<Agente>(); for (const q of pares) if (!ok.has(q.a) && livres.has(q.i)) { q.a.slot = q.i; ok.add(q.a); livres.delete(q.i); } T.tat.xi = T.slots.map((_, i) => T.ag.find((a) => a.slot === i)?.p.id ?? '');
  }
  conversar(t: 0 | 1, c: Conversa): string {
    const T = this.T[t], r = this.r, s = this.placar[t] - this.placar[t ? 0 : 1]; const cans = T.ag.reduce((q, a) => q + a.en, 0) / Math.max(1, T.ag.length); const nerv = T.ag.filter((a) => a.am).length;
    const base = { motivar: s < 0 ? 0.03 : s === 0 ? 0.024 : 0.008, acalmar: s > 0 ? 0.026 : nerv >= 2 ? 0.024 : 0.006, cobrar: s < 0 ? 0.034 : s === 0 ? 0.014 : -0.012, orientar: 0.02 }[c]; const risco = { motivar: 0.012, acalmar: 0.006, cobrar: 0.03, orientar: 0.006 }[c]; const v = base * (0.75 + this.aux / 160) + r.gauss(0, risco); T.conversa = clamp(v, -0.04, 0.06); if (c === 'acalmar') for (const a of T.ag) a.en = Math.min(100, a.en + 1.5);
    return v > 0.024 ? 'O time comprou a ideia. Olhos brilhando!' : v > 0.008 ? 'O grupo ouviu com atenção.' : v > -0.004 ? (cans < 60 ? 'Todos ouviram, mas o cansaço pesa.' : 'Pouca reação do grupo.') : 'O tom não caiu bem. O time saiu cabisbaixo.';
  }

  // ---------------------------------------------------------------- relógio
  duracao() { return this.tempo <= 2 ? 45 : 15; }
  passo() {
    if (this.pausa) return; this.tick++; this.relogio += DT; if (this.revisao) { for (const a of this.todos()) a.min += DT / SEG_MIN; if ((this.revisao.espera -= DT) <= 0) { const v = this.revisao; this.revisao = null; v.fim(); } return; } const m = this.relogio / SEG_MIN, D = this.duracao();
    if (this.tick % 40 === 0) { this.iaTrocas(0); this.iaTrocas(1); if (this.tick % 200 === 0) { this.iaPlano(0); this.iaPlano(1); } for (const T of this.T) T.conversa *= 0.985; }
    if (this.acres === 0 && m >= D - 1) { this.acres = clamp(Math.round(this.perdido * 0.45 + this.r.range(0.8, 2.2)), 1, this.tempo <= 2 ? 9 : 3); this.ev('info', -1, `O árbitro indica ${this.acres} minuto${this.acres > 1 ? 's' : ''} de acréscimo.`); }
    if (this.piso.escorrega && this.tick % 20 === 0 && !this.rei) for (const a of this.todos()) if (!a.gk && a.tcd <= 0 && Math.hypot(a.vx, a.vy) > 5.4 && this.r.chance(this.piso.escorrega)) { a.tcd = 0.95; a.esc++; a.vx *= 0.5; a.vy *= 0.5; if (this.b.dono === a) { const b = this.b; b.dono = null; b.ult = a.t; b.chutou = a; b.ass = b.alvo = null; b.tentou.clear(); b.t = 0; b.vx = a.vx * 1.4; b.vy = a.vy * 1.4; a.cd = 0.8; } }
    if (this.tick % 5 === 0 && this.b.dono && !this.rei) { const t = this.b.dono.t, d = this.dir(t) > 0; const u = clamp(d ? this.b.x / CAMPO.L : 1 - this.b.x / CAMPO.L, 0, 0.999), w = clamp(d ? this.b.y / CAMPO.W : 1 - this.b.y / CAMPO.W, 0, 0.999); this.mapa[t][Math.floor(w * 8) * 12 + Math.floor(u * 12)]++; }
    if (this.rei) { this.mover(); this.parado(); } else { const dono = this.b.dono; this.mover(); if (dono && dono === this.b.dono) { this.s[dono.t].posse += DT; this.decide -= DT; if (this.decide <= 0) this.decidir(dono); if (this.b.dono === dono) this.desarmes(); } else if (!this.b.dono) this.contatos(); if (!this.rei) this.fisica(); if (!this.rei) this.limites(); }
    for (const a of this.todos()) a.min += DT / SEG_MIN;
    const i = this.tempo - 1; if (i < 2 && !this.hidratou[i] && m >= REGRAS.hidratacao.minutos[i] - i * 45 && (this.rei || m > 24.5)) { this.hidratou[i] = true; this.perdido += REGRAS.hidratacao.duracao * 0.6; if (!this.rei) this.reiniciar('falta', this.b.ult, clamp(this.b.x, 18, 87), clamp(this.b.y, 5, 63), 0.8, true); this.ev('info', -1, 'Pausa para hidratação.'); for (const a of this.todos()) a.en = Math.min(100, a.en + 5); this.pausa = 'hidratacao'; return; }
    if (this.acres && m >= D + this.acres && !this.chute && (this.rei?.tipo !== 'penalti')) this.fimTempo();
  }
  fimTempo() {
    const saldo = this.placar[0] - this.placar[1] + (this.mata?.saldo ?? 0); this.b.dono = null; for (const c of this.cartPend.splice(0)) this.cartao(c.a, c.v);
    if (this.tempo === 1) { this.pausa = 'intervalo'; this.ev('info', -1, 'Intervalo.'); } else if (this.tempo === 2 && this.mata && saldo === 0) { this.pausa = 'prorrogacao'; this.ev('info', -1, 'Tudo igual: teremos prorrogação!'); } else if (this.tempo === 3) { this.pausa = 'prorrogacao'; this.ev('info', -1, 'Fim do 1º tempo da prorrogação.'); }
    else if (this.tempo === 4 && saldo === 0) { this.pens = disputa(this.r, this.gkNivel(0), this.gkNivel(1)); this.pausa = 'penaltis'; this.ev('info', -1, `Nos pênaltis: ${this.pens[0]} a ${this.pens[1]}.`); } else { this.pausa = 'fim'; this.ev('info', -1, 'Fim de jogo!'); }
  }
  est() { const [a, b] = this.s; return [a.chutes, b.chutes, a.alvo, b.alvo, Math.round(a.xg * 100), Math.round(b.xg * 100), a.esc, b.esc, Math.round((a.posse / (a.posse + b.posse || 1)) * 100), a.faltas, b.faltas]; }
  analise(): Analise { const en = (t: 0 | 1) => Math.round(this.T[t].ag.reduce((s, a) => s + a.en, 0) / Math.max(1, this.T[t].ag.length)); return { s: this.chutes.map((c) => [c.m, c.t, Math.round(c.x), Math.round(c.y), Math.round(c.xg * 100), FINS.indexOf(c.fim), c.tipo]), p: this.chutes.map((c) => c.pid), h: [empacotarCalor(this.mapa[0]), empacotarCalor(this.mapa[1])], e: [en(0), en(1)], v: this.cartoes.filter((c) => c.v).map((c) => [c.m, c.t]) }; }
  gkNivel(t: 0 | 1) { const g = this.T[t].ag.find((a) => a.gk); return g ? this.at(g, 'gol') : 40; }
  /** Sai da pausa e retoma o jogo. */
  retomar() {
    const p = this.pausa; if (!p || p === 'fim') return; if (p === 'penaltis') { this.pausa = 'fim'; return; } if (p === 'hidratacao') { this.aplicarSubs(); this.pausa = null; return; }
    if (this.humano !== null) { for (const t of [0, 1] as const) if (this.humano !== t) this.iaTrocas(t); } this.aplicarSubs(); this.tempo++; this.relogio = 0; this.acres = 0; this.perdido = 0; this.rei = null; this.chute = null; for (const a of this.todos()) { a.en = Math.min(100, a.en + (p === 'intervalo' ? 8 : 4)); a.correndo = 0; const [x, y] = this.ancora(a, true); a.x = x; a.y = y; a.vx = a.vy = 0; }
    this.pausa = null; this.b.x = 52.5; this.b.y = 34; this.reiniciar('saida', this.tempo % 2 ? 0 : 1, 52.5, 34, 1); this.ev('info', -1, this.tempo === 2 ? 'Começa o segundo tempo!' : 'Bola rolando na prorrogação!');
  }
  /** Joga até o fim sem desenhar. */
  ateOFim() { let n = 0; while (this.pausa !== 'fim' && n++ < 60000) { if (this.pausa) this.retomar(); else this.passo(); } return this.resultado(); }
  resultado(): MatchResult {
    const notas: Record<string, number> = {}, minutos: Record<string, number> = {}, energia: Record<string, number> = {}; for (const T of this.T) { const t = T === this.T[0] ? 0 : 1; const v = Math.sign(this.placar[t] - this.placar[t ? 0 : 1]); for (const a of [...T.ag, ...T.sairam]) { minutos[a.p.id] = Math.max(1, Math.round(a.min)); energia[a.p.id] = a.en; notas[a.p.id] = clamp(a.nota + v * 0.3 + ((a.gk || T.slots[a.slot].x < 0.3) && this.placar[t ? 0 : 1] === 0 ? 0.4 : 0), 3, 10); } }
    return { hs: this.placar[0], as: this.placar[1], gols: this.gols, cartoes: this.cartoes, lesoes: this.lesoes, notas, minutos, energia, pens: this.pens ?? undefined, faltas: [this.s[0].faltas, this.s[1].faltas], est: this.est(), ana: this.analise() };
  }
}
