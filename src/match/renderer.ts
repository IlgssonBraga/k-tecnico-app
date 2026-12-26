import { CAMPO, type Agente, type Partida } from './engine';
import type { Tempo } from '../core/calendar';
import { lum } from '../art/face';

export interface Uniforme { c1: string; c2: string; gk: string }
const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); const dif = (a: string, b: string) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
/** Escolhe uniformes que não se confundem entre si nem com o gramado. */
export function uniformes(a: [string, string, string], b: [string, string, string]): [Uniforme, Uniforme] {
  const op: [string, string][] = [[b[0], b[1]], [b[1], b[0]], [b[2], b[0]], ['#ffffff', b[0]], ['#1b1d2a', b[0]]]; const m = op.find(([x]) => dif(x, a[0]) > 150) ?? op[3]; return [{ c1: a[0], c2: a[1], gk: '#ff9f1c' }, { c1: m[0], c2: m[1], gk: '#b9f227' }];
}
/** Gramado e luz mudam com a estação e o horário. */
export interface Ambiente { estacao: 'primavera' | 'verao' | 'outono' | 'inverno'; noite: boolean; tempo?: Tempo }
const GRAMA: Record<Ambiente['estacao'], [string, string, string]> = { primavera: ['#2f8a48', '#3a9a53', '#348f4c'], verao: ['#1f8038', '#2b9444', '#24893d'], outono: ['#6d8a3a', '#7d9a46', '#74913f'], inverno: ['#8a8f58', '#9ba067', '#92975f'] };
export class Desenho {
  ctx: CanvasRenderingContext2D; ant = new Map<string, [number, number]>(); bola: [number, number, number] = [52.5, 34, 0]; W = 0; H = 0; k = 1; fundo: HTMLCanvasElement | null = null; rastro: [number, number][] = [];
  constructor(public cv: HTMLCanvasElement, public uni: [Uniforme, Uniforme], public lado: 0 | 1, public amb: Ambiente = { estacao: 'primavera', noite: false }) { this.ctx = cv.getContext('2d')!; this.medir(); }
  medir() { const r = this.cv.getBoundingClientRect(); const d = Math.min(2.5, devicePixelRatio || 1); this.W = r.width; this.H = r.height; this.deitado = r.width > r.height; this.L = this.deitado ? r.height : r.width; this.A = this.deitado ? r.width : r.height; if (this.deitado) { const e = Math.min((this.A - 40) / CAMPO.L, (this.L - 40) / CAMPO.W); this.my = (this.A - e * CAMPO.L) / 2; this.mx = (this.L - e * CAMPO.W) / 2; } else this.mx = this.my = 14; this.cv.width = Math.round(r.width * d); this.cv.height = Math.round(r.height * d); this.ctx.setTransform(d, 0, 0, d, 0, 0); this.pintarFundo(d); }
  mx = 14; my = 14; /** Tela larga: campo deitado, com o time do usuário atacando para a direita. `L` e `A` são largura e altura do campo em pé. */ deitado = false; L = 0; A = 0;
  /** Campo em pé: o time do usuário sempre ataca para cima. */
  xy(p: Partida, x: number, y: number): [number, number] { const [a, b] = this.emPe(p, x, y); return this.deitado ? [this.W - b, a] : [a, b]; }
  emPe(p: Partida, x: number, y: number): [number, number] { const cima = p.dir(this.lado) > 0; const w = this.L - this.mx * 2, h = this.A - this.my * 2; return cima ? [this.mx + (y / CAMPO.W) * w, this.my + (1 - x / CAMPO.L) * h] : [this.mx + (1 - y / CAMPO.W) * w, this.my + (x / CAMPO.L) * h]; }
  pintarFundo(d: number) {
    const f = document.createElement('canvas'); f.width = this.cv.width; f.height = this.cv.height; const c = f.getContext('2d')!; c.scale(d, d); if (this.deitado) c.transform(0, 1, -1, 0, this.W, 0); const { L: W, A: H, mx, my } = this; const w = W - mx * 2, h = H - my * 2; const [g0, g1, g2] = GRAMA[this.amb.estacao]; c.fillStyle = g0; c.fillRect(0, 0, W, H); for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? g1 : g2; c.fillRect(0, my + (h / 12) * i, W, h / 12 + 1); }
    if (this.amb.noite) { c.fillStyle = 'rgba(8,16,48,.34)'; c.fillRect(0, 0, W, H); for (const [x, y] of [[0, 0], [W, 0], [0, H], [W, H]]) { const q = c.createRadialGradient(x, y, 0, x, y, W * 0.85); q.addColorStop(0, 'rgba(255,250,215,.36)'); q.addColorStop(1, 'rgba(255,250,215,0)'); c.fillStyle = q; c.fillRect(0, 0, W, H); } }
    const ceu = this.amb.tempo; if (ceu === 'chuva' || ceu === 'temporal') { c.fillStyle = ceu === 'chuva' ? 'rgba(10,30,60,.16)' : 'rgba(10,24,50,.28)'; c.fillRect(0, 0, W, H); } if (ceu === 'neve') { c.fillStyle = 'rgba(238,244,250,.6)'; c.fillRect(0, 0, W, H); for (let i = 0; i < 110; i++) { c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.ellipse(((i * 97) % 101) / 101 * W, ((i * 53) % 89) / 89 * H, 10 + (i % 7) * 5, 5 + (i % 5) * 3, 0, 0, 7); c.fill(); } }
    c.strokeStyle = ceu === 'neve' ? 'rgba(40,70,120,.8)' : 'rgba(255,255,255,.85)'; c.lineWidth = 1.6; const X = (m: number) => mx + (m / 68) * w, Y = (m: number) => my + (m / 105) * h; c.strokeRect(mx, my, w, h); c.beginPath(); c.moveTo(mx, my + h / 2); c.lineTo(mx + w, my + h / 2); c.stroke(); c.beginPath(); c.ellipse(X(34), Y(52.5), (9.15 / 68) * w, (9.15 / 105) * h, 0, 0, 7); c.stroke();
    for (const s of [0, 1]) { const q = (a: number) => (s ? 105 - a : a); const rr = (l: number, p: number) => c.strokeRect(X(34 - l / 2), Math.min(Y(q(0)), Y(q(p))), (l / 68) * w, (p / 105) * h); rr(40.3, 16.5); rr(18.3, 5.5); c.fillStyle = '#fff'; c.beginPath(); c.arc(X(34), Y(q(11)), 1.8, 0, 7); c.fill(); c.save(); c.beginPath(); c.rect(0, s ? 0 : Y(16.5), W, s ? Y(88.5) : H); c.clip(); c.beginPath(); c.ellipse(X(34), Y(q(11)), (9.15 / 68) * w, (9.15 / 105) * h, 0, 0, 7); c.stroke(); c.restore(); c.fillStyle = 'rgba(255,255,255,.35)'; const gw = (7.32 / 68) * w; c.fillRect(X(34) - gw / 2, s ? my + h : my - 8, gw, 8); c.strokeRect(X(34) - gw / 2, s ? my + h : my - 8, gw, 8); }
    c.fillStyle = '#fff'; c.beginPath(); c.arc(X(34), Y(52.5), 2, 0, 7); c.fill(); this.fundo = f;
  }
  /** Chuva ou neve por cima do campo: poucos traços, posição tirada do relógio. */
  ceu() {
    const t = this.amb.tempo; if (t !== 'chuva' && t !== 'temporal' && t !== 'neve') return; const c = this.ctx, { W, H } = this, s = performance.now() / 1000; const n = t === 'temporal' ? 90 : t === 'chuva' ? 50 : 55; c.beginPath();
    if (t === 'neve') { c.fillStyle = 'rgba(255,255,255,.95)'; c.strokeStyle = 'rgba(70,90,130,.35)'; c.lineWidth = 0.6; for (let i = 0; i < n; i++) { const y = ((i * 71.3 + s * (38 + (i % 5) * 9)) % (H + 10)) - 5, x = ((i * 137.5) % W) + Math.sin(s + i) * 8; c.moveTo(x + 2.2, y); c.arc(x, y, 1.4 + (i % 3) * 0.5, 0, 7); } c.fill(); c.stroke(); return; }
    const v = t === 'temporal' ? 900 : 700, l = t === 'temporal' ? 17 : 12; c.strokeStyle = 'rgba(226,238,255,.72)'; c.lineWidth = 1.2; for (let i = 0; i < n; i++) { const y = ((i * 97.7 + s * (v + (i % 7) * 40)) % (H + 30)) - 15, x = (((i * 61.8 + y * 0.18) % (W + 20)) + W + 20) % (W + 20) - 10; c.moveTo(x, y); c.lineTo(x + l * 0.18, y + l); } c.stroke();
  }
  guardar(p: Partida) { for (const a of p.todos()) { const o = this.ant.get(a.p.id); if (o) { o[0] = a.x; o[1] = a.y; } else this.ant.set(a.p.id, [a.x, a.y]); } this.bola = [p.b.x, p.b.y, p.b.z]; }
  quadro(p: Partida, f: number) {
    const c = this.ctx; if (this.fundo) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(this.fundo, 0, 0); c.restore(); } const R = this.deitado ? Math.max(9, Math.min(17, (this.L - this.mx * 2) / 46)) : Math.max(7.5, Math.min(12, this.W / 36)); const pos = (a: Agente): [number, number] => { const o = this.ant.get(a.p.id); const x = o ? o[0] + (a.x - o[0]) * f : a.x, y = o ? o[1] + (a.y - o[1]) * f : a.y; return this.xy(p, x, y); };
    const b = p.b; const bx = this.bola[0] + (b.x - this.bola[0]) * f, by = this.bola[1] + (b.y - this.bola[1]) * f, bz = Math.max(0, this.bola[2] + (b.z - this.bola[2]) * f); const [sx, sy] = this.xy(p, bx, by); const l = p.todos().map((a) => ({ a, q: pos(a) })).sort((m, n) => m.q[1] - n.q[1]);
    c.fillStyle = 'rgba(0,0,0,.22)'; for (const { q } of l) { c.beginPath(); c.ellipse(q[0] + 1.5, q[1] + R * 0.75, R * 0.95, R * 0.45, 0, 0, 7); c.fill(); }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const { a, q } of l) {
      const u = this.uni[a.t]; const [x, y] = q; const c1 = a.gk ? u.gk : u.c1; if (p.b.dono === a) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, R + 3, 0, 7); c.stroke(); } if (a.mergulho > 0) { c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(x, y, R + 5, 0, 7); c.fill(); }
      c.fillStyle = c1; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); if (!a.gk) { c.save(); c.clip(); c.fillStyle = u.c2; c.fillRect(x - R, y + R * 0.52, R * 2, R); c.restore(); } c.strokeStyle = '#16131c'; c.lineWidth = 1.7; c.beginPath(); c.arc(x, y, R, 0, 7); c.stroke();
      c.fillStyle = lum(c1) > 0.55 ? '#16131c' : '#fff'; c.font = `800 ${R * 1.02}px 'Archivo Variable',Arial`; c.fillText(String(a.p.num), x, y - 0.4); if (a.am && !a.fora) { c.fillStyle = '#ffd60a'; c.fillRect(x + R * 0.55, y - R * 1.15, 4.5, 6.5); c.strokeStyle = '#16131c'; c.lineWidth = 0.8; c.strokeRect(x + R * 0.55, y - R * 1.15, 4.5, 6.5); } if (a.machucado) { c.fillStyle = '#fff'; c.fillRect(x - R * 1.2, y - R * 1.2, 8, 8); c.fillStyle = '#d00'; c.fillRect(x - R * 1.2 + 3, y - R * 1.2 + 1, 2, 6); c.fillRect(x - R * 1.2 + 1, y - R * 1.2 + 3, 6, 2); }
    }
    const v = Math.hypot(b.vx, b.vy); if (v > 14) { this.rastro.push([sx, sy - bz * 5]); if (this.rastro.length > 8) this.rastro.shift(); } else this.rastro.length = Math.max(0, this.rastro.length - 1); if (this.rastro.length > 1) { c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 3; c.beginPath(); this.rastro.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); }
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(sx, sy + 2, 4 + bz * 0.3, 2.4, 0, 0, 7); c.fill(); const br = 4.4 + bz * 0.8, yy = sy - bz * 5; c.fillStyle = '#fff'; c.strokeStyle = '#16131c'; c.lineWidth = 1.5; c.beginPath(); c.arc(sx, yy, br, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#16131c'; c.beginPath(); c.arc(sx, yy, br * 0.36, 0, 7); c.fill();
    const d = p.b.dono; if (d) { const [x, y] = pos(d); const n = p.nm(d); const fn = this.deitado ? Math.round(R * 0.92) : 11; c.font = `700 ${fn}px 'Archivo Variable',Arial`; const w = c.measureText(n).width + 10; const nx = Math.min(this.W - w / 2 - 2, Math.max(w / 2 + 2, x)); const ny = y + R + fn; c.fillStyle = 'rgba(16,19,30,.78)'; c.fillRect(nx - w / 2, ny - fn * 0.68, w, fn * 1.36); c.fillStyle = '#fff'; c.fillText(n, nx, ny + 0.5); }
    this.ceu();
  }
}
