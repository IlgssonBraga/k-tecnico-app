/**
 * Sons do jogo, sintetizados na hora com Web Audio: nada para baixar e funciona offline.
 * O volume fica guardado no aparelho. O áudio só começa depois do primeiro toque, regra dos navegadores.
 */
export type Som = 'apito' | 'inicio' | 'fim' | 'falta' | 'gol' | 'golContra' | 'amarelo' | 'vermelho' | 'expulsao' | 'sub' | 'lesao' | 'var' | 'varSim' | 'varNao' | 'penalti' | 'uuh' | 'defesa' | 'trave' | 'escanteio' | 'palmas'
  | 'toque' | 'aba' | 'voltar' | 'certo' | 'erro' | 'dinheiro';
export interface VolSom { jogo: number; torcida: number; menu: number }
const PADRAO: VolSom = { jogo: 0.8, torcida: 0.7, menu: 0.4 }; const CHAVE = 'k-tecnico-som';
let vol: VolSom = (() => { try { const v = JSON.parse(localStorage.getItem(CHAVE) ?? '{}') as Partial<VolSom>; const n = (k: keyof VolSom) => (typeof v[k] === 'number' ? Math.min(1, Math.max(0, v[k]!)) : PADRAO[k]); return { jogo: n('jogo'), torcida: n('torcida'), menu: n('menu') }; } catch { return { ...PADRAO }; } })();
export const volumes = () => vol;
export const mudo = () => vol.jogo + vol.torcida + vol.menu === 0;
export function ajustarVol(p: Partial<VolSom>) { vol = { ...vol, ...p }; try { localStorage.setItem(CHAVE, JSON.stringify(vol)); } catch { /* sem armazenamento */ } if (mesa) { mesa.jogo.gain.value = vol.jogo; mesa.torcida.gain.value = vol.torcida; mesa.menu.gain.value = vol.menu; } }

type Ctx = BaseAudioContext; const ruidos = new WeakMap<Ctx, AudioBuffer>();
/** Três segundos de ruído rosado, base de torcida, palmas e apitos. */
function ruido(c: Ctx) { let b = ruidos.get(c); if (b) return b; const n = c.sampleRate * 3; b = c.createBuffer(1, n, c.sampleRate); const d = b.getChannelData(0); let x = 0, y = 0, z = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; x = 0.997 * x + w * 0.03; y = 0.96 * y + w * 0.08; z = 0.7 * z + w * 0.2; d[i] = (x + y + z) * 0.55; } ruidos.set(c, b); return b; }
/** Envelope: sobe em `a`, segura e cai até `t + dur`. */
function env(c: Ctx, dest: AudioNode, t: number, pico: number, a: number, dur: number) { const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pico, t + a); g.gain.setValueAtTime(pico, t + Math.max(a, dur * 0.45)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); g.connect(dest); return g; }
function tom(c: Ctx, dest: AudioNode, t: number, f: number, dur: number, v: number, tipo: OscillatorType = 'sine', f2 = f, a = 0.008) { const o = c.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + dur); o.connect(env(c, dest, t, v, a, dur)); o.start(t); o.stop(t + dur + 0.02); }
function sopro(c: Ctx, dest: AudioNode, t: number, dur: number, v: number, f: number, q: number, a = 0.05, f2 = f) { const s = c.createBufferSource(); s.buffer = ruido(c); s.loop = true; const b = c.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2 !== f) b.frequency.exponentialRampToValueAtTime(f2, t + dur); s.connect(b); b.connect(env(c, dest, t, v, a, dur)); s.start(t, Math.random() * 2); s.stop(t + dur + 0.02); }
/** Apito de árbitro: dois tons próximos tremulando com a bolinha. */
function apito(c: Ctx, d: AudioNode, t: number, dur: number, v = 0.2) { const g = env(c, d, t, v, 0.012, dur); const am = c.createGain(); am.gain.value = 0.65; const l = c.createOscillator(); l.type = 'triangle'; l.frequency.value = 34; const lg = c.createGain(); lg.gain.value = 0.35; l.connect(lg); lg.connect(am.gain); am.connect(g); for (const f of [2320, 2480]) { const o = c.createOscillator(); o.frequency.value = f; const x = c.createGain(); x.gain.value = 0.5; o.connect(x); x.connect(am); o.start(t); o.stop(t + dur + 0.02); } l.start(t); l.stop(t + dur + 0.02); sopro(c, d, t, dur, v * 0.5, 2600, 3, 0.01); }
const palma = (c: Ctx, d: AudioNode, t: number, v: number) => { for (let i = 0; i < 3; i++) sopro(c, d, t + Math.random() * 0.028, 0.075, v, 1050 + Math.random() * 700, 1.4, 0.003); };
function aplauso(c: Ctx, d: AudioNode, t: number, dur: number, v: number) { for (let x = 0; x < dur; x += 0.045 + Math.random() * 0.03) palma(c, d, t + x, v * (1 - (x / dur) * 0.75)); }
/** Coro da arquibancada: ruído em faixas de vogal. `f2` acima sobe, abaixo lamenta. */
function coro(c: Ctx, d: AudioNode, t: number, dur: number, v: number, a: number, sobe: number) { for (const [f, k] of [[420, 1], [820, 0.75], [1500, 0.35]] as const) sopro(c, d, t, dur, v * k, f, 1.6, a, f * sobe); }
const tambor = (c: Ctx, d: AudioNode, t: number, v: number) => { tom(c, d, t, 130, 0.22, v, 'sine', 52, 0.004); sopro(c, d, t, 0.06, v * 0.4, 300, 1, 0.003); };
/** Cinco palmas da torcida coreana: longa, longa, curta-curta, longa. */
export const BATIDA = [0, 0.42, 0.84, 1.05, 1.47];
export function palmasTorcida(c: Ctx, d: AudioNode, t: number, v: number) { for (const b of BATIDA) { tambor(c, d, t + b, v * 0.8); palma(c, d, t + b, v * 0.8); palma(c, d, t + b + 0.012, v * 0.6); } }

const RECEITA: Record<Som, (c: Ctx, d: AudioNode, t: number) => void> = {
  apito: (c, d, t) => apito(c, d, t, 0.32),
  inicio: (c, d, t) => { apito(c, d, t, 0.6); coro(c, d, t + 0.4, 2, 0.35, 0.5, 1.1); },
  fim: (c, d, t) => { apito(c, d, t, 0.28); apito(c, d, t + 0.42, 0.28); apito(c, d, t + 0.84, 1); aplauso(c, d, t + 1.5, 1.8, 0.16); },
  falta: (c, d, t) => { sopro(c, d, t, 0.09, 0.5, 190, 1, 0.004); apito(c, d, t + 0.12, 0.26, 0.17); },
  gol: (c, d, t) => { coro(c, d, t, 3.6, 0.75, 0.16, 1.18); coro(c, d, t + 0.25, 3, 0.45, 0.3, 1.05); for (const [i, f] of [392, 494, 587, 784].entries()) tom(c, d, t + 0.1 + i * 0.11, f, i === 3 ? 1.3 : 0.3, 0.1, 'sawtooth'); for (let i = 0; i < 8; i++) tambor(c, d, t + 0.75 + i * 0.21, 0.4); aplauso(c, d, t + 1, 2.4, 0.2); },
  golContra: (c, d, t) => { coro(c, d, t, 1.9, 0.6, 0.12, 0.62); tom(c, d, t + 0.15, 220, 0.9, 0.1, 'triangle', 147); },
  amarelo: (c, d, t) => { apito(c, d, t, 0.22, 0.15); tom(c, d, t + 0.3, 660, 0.13, 0.17, 'triangle'); tom(c, d, t + 0.45, 660, 0.2, 0.17, 'triangle'); },
  vermelho: (c, d, t) => { apito(c, d, t, 0.5, 0.2); for (const [i, f] of [330, 311, 220].entries()) tom(c, d, t + 0.5 + i * 0.17, f, i === 2 ? 0.7 : 0.2, 0.13, 'sawtooth'); },
  expulsao: (c, d, t) => { coro(c, d, t, 2.1, 0.75, 0.25, 0.72); for (const f of [2050, 2500, 1850]) tom(c, d, t + 0.2 + Math.random() * 0.4, f, 0.75, 0.035, 'sine', f * 0.8, 0.06); tambor(c, d, t, 0.5); },
  sub: (c, d, t) => { tom(c, d, t, 784, 0.5, 0.15); tom(c, d, t, 1568, 0.3, 0.04); tom(c, d, t + 0.2, 1047, 0.7, 0.15); tom(c, d, t + 0.2, 2093, 0.4, 0.04); aplauso(c, d, t + 0.5, 1.1, 0.12); },
  lesao: (c, d, t) => { coro(c, d, t, 1.2, 0.4, 0.2, 0.75); for (const x of [0.2, 0.42, 1.1, 1.32]) tom(c, d, t + x, 72, 0.17, 0.42, 'sine', 48); },
  var: (c, d, t) => { for (let i = 0; i < 3; i++) { tom(c, d, t + i * 0.34, 1175, 0.12, 0.11, 'square'); tom(c, d, t + i * 0.34 + 0.12, 880, 0.12, 0.09, 'square'); } tom(c, d, t + 1, 110, 1.4, 0.12, 'triangle'); },
  varSim: (c, d, t) => { for (const [i, f] of [659, 880, 1319].entries()) tom(c, d, t + i * 0.11, f, 0.26, 0.13, 'triangle'); },
  varNao: (c, d, t) => { for (const [i, f] of [587, 440].entries()) tom(c, d, t + i * 0.17, f, 0.32, 0.14, 'triangle'); },
  penalti: (c, d, t) => { apito(c, d, t, 0.75, 0.24); coro(c, d, t + 0.3, 1.8, 0.65, 0.4, 1.2); for (let i = 0; i < 18; i++) tambor(c, d, t + 0.9 + i * 0.085, 0.1 + i * 0.019); },
  uuh: (c, d, t) => coro(c, d, t, 1.05, 0.55, 0.13, 0.78),
  defesa: (c, d, t) => { sopro(c, d, t, 0.08, 0.6, 240, 1, 0.004); coro(c, d, t + 0.05, 0.9, 0.42, 0.12, 0.85); aplauso(c, d, t + 0.35, 0.7, 0.09); },
  trave: (c, d, t) => { for (const [f, v] of [[540, 0.24], [1290, 0.13], [2270, 0.07]]) tom(c, d, t, f, 0.75, v, 'sine', f, 0.002); coro(c, d, t + 0.08, 1.3, 0.62, 0.1, 0.72); },
  escanteio: (c, d, t) => coro(c, d, t, 1.1, 0.3, 0.45, 1.15),
  palmas: (c, d, t) => palmasTorcida(c, d, t, 0.45),
  toque: (c, d, t) => tom(c, d, t, 620, 0.045, 0.1, 'sine', 480, 0.003),
  aba: (c, d, t) => tom(c, d, t, 520, 0.065, 0.11, 'sine', 690, 0.004),
  voltar: (c, d, t) => tom(c, d, t, 560, 0.07, 0.1, 'sine', 380, 0.004),
  certo: (c, d, t) => { tom(c, d, t, 587, 0.11, 0.1); tom(c, d, t + 0.075, 880, 0.17, 0.1); },
  erro: (c, d, t) => { tom(c, d, t, 262, 0.11, 0.13, 'triangle'); tom(c, d, t + 0.1, 208, 0.17, 0.13, 'triangle'); },
  dinheiro: (c, d, t) => { for (const [i, f] of [1047, 1319, 1568].entries()) tom(c, d, t + i * 0.06, f, 0.2, 0.075); },
};
export const SONS = Object.keys(RECEITA) as Som[]; const MENU = new Set<Som>(['toque', 'aba', 'voltar', 'certo', 'erro', 'dinheiro']); const PLATEIA = new Set<Som>(['uuh', 'escanteio', 'palmas']);
export const receita = (s: Som, c: Ctx, d: AudioNode, t = 0) => RECEITA[s](c, d, t);

interface Mesa { c: AudioContext; jogo: GainNode; torcida: GainNode; menu: GainNode }
let mesa: Mesa | null = null;
function abrir(): Mesa | null {
  if (mesa) return mesa; const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!C) return null;
  try { const c = new C({ latencyHint: 'interactive' }); const lim = c.createDynamicsCompressor(); lim.threshold.value = -12; lim.ratio.value = 20; lim.attack.value = 0.001; lim.connect(c.destination); const ganho = c.createGain(); ganho.gain.value = 1.4; ganho.connect(lim); const canal = (v: number) => { const g = c.createGain(); g.gain.value = v; g.connect(ganho); return g; }; mesa = { c, jogo: canal(vol.jogo), torcida: canal(vol.torcida), menu: canal(vol.menu) }; } catch { return null; } return mesa;
}
const ultimo = new Map<Som, number>();
/** Toca um som. Repetições coladas são ignoradas para não embolar em 4x. */
export function tocar(s: Som, atraso = 0) {
  const m = mesa; if (!m || m.c.state !== 'running') return; const canal = MENU.has(s) ? 'menu' : PLATEIA.has(s) ? 'torcida' : 'jogo'; if (!vol[canal]) return;
  const t = m.c.currentTime + atraso; const min = canal === 'menu' ? 0.05 : 0.7; if (t - (ultimo.get(s) ?? -9) < min) return; ultimo.set(s, t); RECEITA[s](m.c, m[canal], t + 0.005);
}

/** Torcida de fundo: murmúrio contínuo que cresce com a tensão e puxa palmas nos momentos críticos. */
export class Torcida {
  private g: GainNode | null = null; private f: BiquadFilterNode | null = null; private s: AudioBufferSourceNode | null = null; private prox = 0; private nivel = -1; private agua: { s: AudioBufferSourceNode; g: GainNode } | null = null;
  /** `chuva`: 0 a 1, volume do som de chuva por baixo da torcida. */ constructor(private chuva = 0) {}
  private ligar(m: Mesa) { this.s = m.c.createBufferSource(); this.s.buffer = ruido(m.c); this.s.loop = true; this.f = m.c.createBiquadFilter(); this.f.type = 'bandpass'; this.f.Q.value = 0.6; this.f.frequency.value = 480; this.g = m.c.createGain(); this.g.gain.value = 0; this.s.connect(this.f); this.f.connect(this.g); this.g.connect(m.torcida); this.s.start(0, Math.random() * 2); if (this.chuva) { const s = m.c.createBufferSource(); s.buffer = ruido(m.c); s.loop = true; const h = m.c.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = 1900; const g = m.c.createGain(); g.gain.value = 0; s.connect(h); h.connect(g); g.connect(m.torcida); s.start(); this.agua = { s, g }; } }
  /** `tensao` de 0 a 1; `ativa` = jogo rolando na tela. */
  atualizar(tensao: number, ativa: boolean) {
    const m = mesa; if (!m || m.c.state !== 'running') return; if (!this.g) this.ligar(m); if (this.agua) this.agua.g.gain.setTargetAtTime(ativa ? this.chuva * 0.5 : this.chuva * 0.22, m.c.currentTime, 0.6); const alvo = ativa && vol.torcida ? 0.1 + tensao * 0.42 : 0; const t = m.c.currentTime;
    if (Math.abs(alvo - this.nivel) > 0.015) { this.nivel = alvo; this.g!.gain.setTargetAtTime(alvo, t, alvo > 0.3 ? 0.35 : 0.7); this.f!.frequency.setTargetAtTime(430 + tensao * 480, t, 0.5); }
    if (ativa && tensao > 0.62 && t > this.prox && vol.torcida) { this.prox = t + 5.5 + Math.random() * 3; palmasTorcida(m.c, m.torcida, t + 0.05, 0.22 + tensao * 0.2); }
  }
  parar() { const t = mesa?.c.currentTime ?? 0; try { this.g?.gain.setTargetAtTime(0, t, 0.12); this.s?.stop(t + 0.7); this.agua?.g.gain.setTargetAtTime(0, t, 0.12); this.agua?.s.stop(t + 0.7); } catch { /* já parou */ } this.g = this.s = this.f = this.agua = null; this.nivel = -1; }
}

/** Liga os sons de menu a todos os botões e destrava o áudio no primeiro toque. */
export function ligarSons() {
  const acordar = () => { if (mudo() && !mesa) return; const m = abrir(); if (m && m.c.state !== 'running' && !document.hidden) void m.c.resume().catch(() => {}); };
  for (const e of ['pointerup', 'touchend', 'keydown', 'click'] as const) addEventListener(e, acordar, { capture: true, passive: true });
  addEventListener('click', (e) => { const b = (e.target as Element | null)?.closest?.('button, summary, input[type=checkbox]'); if (!b || (b as HTMLButtonElement).disabled || b.hasAttribute('data-mudo')) return; tocar(b.closest('.nav') || b.getAttribute('role') === 'tab' ? 'aba' : b.matches('.volta, .fechar') ? 'voltar' : 'toque'); }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!mesa) return; if (document.hidden) void mesa.c.suspend().catch(() => {}); else void mesa.c.resume().catch(() => {}); });
}
