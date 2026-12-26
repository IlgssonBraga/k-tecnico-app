/**
 * Partida em 3D, leve para celular. Só lê o motor: nada aqui muda o resultado.
 * Cada parte do corpo é um InstancedMesh (uma chamada de desenho para todos os jogadores) e as camisas dividem uma única textura.
 */
import {
  AmbientLight, BoxGeometry, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, DoubleSide, Fog, Group, HemisphereLight, InstancedBufferAttribute, InstancedMesh, LinearMipmapLinearFilter,
  Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, Points, PointsMaterial, BufferAttribute, PerspectiveCamera, PlaneGeometry, Quaternion, RepeatWrapping, RingGeometry, Scene, SphereGeometry, SRGBColorSpace, Vector3, WebGLRenderer, type Material,
} from 'three';
import { CAMPO, type Agente, type Partida } from './engine';
import type { Ambiente } from './renderer';
import type { Kit, KitsJogo } from '../data/kits';
import { DUR, girar, HIP, misturar, parado, posar, type Acao, type Estado, type Pose } from './pose';
import { tracos } from '../art/face';
import { hash } from '../core/rng';

export type Camera3D = 'tecnico' | 'tv' | 'perto';
export interface Opcoes3D { times: [KitsJogo, KitsJogo]; juiz: Kit; lado: 0 | 1; amb: Ambiente; ano: number; marcas: { nome: string; cor: string }[]; torcida: [string, string]; /** Quem usa a faixa, em ordem de preferência. */ caps?: [string[], string[]]; aoFalhar(): void }
/** Bonecos um pouco maiores que a vida real, para se ler bem na tela pequena. A altura do gol e da bola acompanha. */
const ESC = 1.32, ALT = 1.3, MAX = 48, COL = 8, LIN = 6, CEL = 128;
const CHUTEIRAS = ['#f4f4f4', '#17171b', '#ff3d5a', '#2de0c0', '#ffd21f', '#ff7a1a', '#4a7bff'];
const GRAMA: Record<Ambiente['estacao'], [string, string]> = { primavera: ['#3b8f47', '#46a053'], verao: ['#2f8a3f', '#3a9b4a'], outono: ['#6c8a3c', '#7a9947'], inverno: ['#6f8d50', '#7b9a5a'] };

interface Boneco { i: number; chave: string; e: Estado; p: Pose; x: number; y: number; ang: number; altura: number; visto: number; cd: number; merg: boolean; esc: number; kit: Kit; gk: boolean; pele: string; estilo: string }
type Parte = 'ombros' | 'pescoco' | 'cabeca' | 'cabelo' | 'coque' | 'olho' | 'braco' | 'ante' | 'mao' | 'quadril' | 'perna' | 'coxa' | 'canela' | 'pe' | 'sombra';
const PARES: Parte[] = ['olho', 'braco', 'ante', 'mao', 'perna', 'coxa', 'canela', 'pe'];

const tela = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** Trecho de um gol: quadros a 20 por segundo. Cada quadro tem a bola (x, y, z) e, por jogador, índice, x, y, velocidade e ângulo. */
export interface Clipe { ids: string[]; d: Float32Array; n: number; acoes: { q: number; id: string; a: Acao; lado: number; alto: number }[]; pid: string; t: 0 | 1; m: number; gx: number; gol: number }
const QPJ = 5, QTAM = 3 + 22 * QPJ, ANEL = 160, ANTES = 72, DEPOIS = 14;

export class Cena3D {
  // gravação dos últimos segundos, em memória fixa (cerca de 70 KB)
  fita = new Float32Array(ANEL * QTAM); nq = 0; ids: string[] = []; acoes: Clipe['acoes'] = []; espera: { q: number; pid: string; t: 0 | 1; m: number; gx: number } | null = null; clipes: Clipe[] = []; pend: Clipe | null = null; pendT = 0; rep: { c: Clipe; q: number; cam: number } | null = null;
  ceu: { p: Points; v: number; neve: boolean } | null = null; bracadeira!: InstancedMesh;
  r: WebGLRenderer; cena = new Scene(); cam = new PerspectiveCamera(48, 1, 1, 260); camera: Camera3D = 'tecnico';
  ant = new Map<string, [number, number]>(); bola: [number, number, number] = [52.5, 34, 0]; bonecos = new Map<string, Boneco>(); partes = {} as Record<Parte, InstancedMesh>; tronco!: InstancedMesh; celulas!: InstancedBufferAttribute;
  atlas!: CanvasTexture; atlasC!: CanvasRenderingContext2D; malhaBola!: Mesh; somBola!: Mesh; anel!: Mesh; cartao!: Mesh; publico: Mesh[] = []; rotulo: HTMLDivElement; lixo: { dispose(): void }[] = [];
  dono: Agente | null = null; chutou: Agente | null = null; ne = 0; ng = 0; heroi: { pid: string; t: number; time: 0 | 1 } | null = null; tempo = 0; foco = new Vector3(); olho = new Vector3(); pronto = false; dirAnt = 0; modoAnt = ''; juiz = { x: 45, y: 40, vx: 0, vy: 0 }; band = [{ x: 30 }, { x: 75 }];
  razao: number; razaoMax: number; media = 16; quadros = 0; ultimo = 0; perdido = false; W = 1; H = 1; mao = new Vector3();
  constructor(public cv: HTMLCanvasElement, public o: Opcoes3D) {
    this.razaoMax = Math.min(2, devicePixelRatio || 1); this.razao = Math.min(this.razaoMax, 1.75);
    this.r = new WebGLRenderer({ canvas: cv, antialias: this.razaoMax < 2.5, powerPreference: 'default', stencil: false }); this.r.info.autoReset = true;
    cv.addEventListener('webglcontextlost', this.caiu); this.rotulo = document.createElement('div'); this.rotulo.className = 'nome3d'; cv.parentElement?.appendChild(this.rotulo);
    this.luzes(); this.gramado(); this.estadio(); this.corpos(); this.clima(); this.medir();
  }
  caiu = (e: Event) => { e.preventDefault(); if (!this.perdido) { this.perdido = true; this.o.aoFalhar(); } };
  medir() { const b = this.cv.getBoundingClientRect(); if (!b.width || !b.height) return; this.W = b.width; this.H = b.height; this.r.setPixelRatio(this.razao); this.r.setSize(b.width, b.height, false); this.cam.aspect = b.width / b.height; this.cam.updateProjectionMatrix(); }
  tx(c: HTMLCanvasElement) { const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.minFilter = LinearMipmapLinearFilter; t.anisotropy = Math.min(4, this.r.capabilities.getMaxAnisotropy()); this.lixo.push(t); return t; }
  malha(g: BufferGeometry, m: Material, x = 0, y = 0, z = 0) { this.lixo.push(g, m); const o = new Mesh(g, m); o.position.set(x, y, z); this.cena.add(o); return o; }

  // ------------------------------------------------------------------ cenário
  luzes() {
    const n = this.o.amb.noite, ruim = this.molhado(); const ceu = n ? '#0b1230' : ruim ? (this.o.amb.tempo === 'neve' ? '#d3dbe2' : '#8d9caa') : this.o.amb.tempo === 'nublado' ? '#b4c1cc' : this.o.amb.estacao === 'inverno' ? '#c3d2de' : this.o.amb.estacao === 'outono' ? '#bcd3e6' : '#9fd0f2'; this.cena.background = new Color(ceu); this.cena.fog = new Fog(ceu, ruim ? 55 : 110, ruim ? 170 : 240);
    this.cena.add(new HemisphereLight(n ? '#dfe8ff' : '#ffffff', n ? '#3a4a5a' : '#6f8a62', n ? 1.9 : 2)); const s = new DirectionalLight(n ? '#f2f6ff' : '#fff1d6', (n ? 1.5 : 2.1) * (ruim ? 0.55 : 1)); s.position.set(-30, 60, 35); this.cena.add(s, new AmbientLight('#ffffff', 0.35));
  }
  gramado() {
    const PX = 9, M = 6; const [c, x] = tela((CAMPO.L + M * 2) * PX, (CAMPO.W + M * 2) * PX); const [a, b] = GRAMA[this.o.amb.estacao]; x.fillStyle = a; x.fillRect(0, 0, c.width, c.height); for (let i = 0; i < 14; i += 2) { x.fillStyle = b; x.fillRect((M + i * 7.5) * PX, 0, 7.5 * PX, c.height); }
    // grão leve para o gramado não parecer plástico
    for (let i = 0; i < 26000; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,220,.045)' : 'rgba(0,30,0,.06)'; x.fillRect(Math.random() * c.width, Math.random() * c.height, 2, 2); }
    if (this.o.amb.noite) { x.fillStyle = 'rgba(6,14,50,.16)'; x.fillRect(0, 0, c.width, c.height); }
    const cl = this.o.amb.tempo; if (cl === 'chuva' || cl === 'temporal') { x.fillStyle = cl === 'chuva' ? 'rgba(4,20,40,.18)' : 'rgba(4,18,36,.3)'; x.fillRect(0, 0, c.width, c.height); for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(190,215,235,.1)'; x.beginPath(); x.ellipse(Math.random() * c.width, Math.random() * c.height, 12 + Math.random() * 30, 6 + Math.random() * 12, 0, 0, 7); x.fill(); } } else if (cl === 'neve') { x.fillStyle = 'rgba(244,248,252,.55)'; x.fillRect(0, 0, c.width, c.height); for (let i = 0; i < 900; i++) { x.fillStyle = 'rgba(255,255,255,.1)'; x.beginPath(); x.ellipse(Math.random() * c.width, Math.random() * c.height, 5 + Math.random() * 26, 4 + Math.random() * 14, 0, 0, 7); x.fill(); } }
    const P = (m: number) => (m + M) * PX; x.strokeStyle = cl === 'neve' ? 'rgba(36,66,120,.85)' : 'rgba(255,255,255,.93)'; x.lineWidth = 1.7; x.strokeRect(P(0), P(0), 105 * PX, 68 * PX); x.beginPath(); x.moveTo(P(52.5), P(0)); x.lineTo(P(52.5), P(68)); x.stroke(); x.beginPath(); x.arc(P(52.5), P(34), 9.15 * PX, 0, 7); x.stroke(); x.fillStyle = '#fff'; const ponto = (q: number) => { x.beginPath(); x.arc(P(q), P(34), 2.4, 0, 7); x.fill(); }; ponto(52.5);
    for (const s of [0, 1]) { const q = (m: number) => (s ? 105 - m : m); const ar = (l: number, p: number) => x.strokeRect(P(Math.min(q(0), q(p))), P(34 - l / 2), p * PX, l * PX); ar(40.3, 16.5); ar(18.3, 5.5); ponto(q(11)); const an = Math.acos(5.5 / 9.15); x.beginPath(); x.arc(P(q(11)), P(34), 9.15 * PX, (s ? Math.PI : 0) - an, (s ? Math.PI : 0) + an); x.stroke(); for (const y of [0, 68]) { x.beginPath(); x.arc(P(q(0)), P(y), PX, (s ? 0.5 : 0) * Math.PI + (y ? (s ? 0.5 : 1.5) * Math.PI : 0), (s ? 0.5 : 0) * Math.PI + (y ? (s ? 0.5 : 1.5) * Math.PI : 0) + Math.PI / 2); x.stroke(); } }
    const g = new PlaneGeometry(CAMPO.L + M * 2, CAMPO.W + M * 2); g.rotateX(-Math.PI / 2); this.malha(g, new MeshBasicMaterial({ map: this.tx(c) })); const f = new PlaneGeometry(200, 160); f.rotateX(-Math.PI / 2); this.malha(f, new MeshBasicMaterial({ color: this.o.amb.noite ? '#2b3340' : '#6d7681' }), 0, -0.06, 0);
    // gols e redes
    const branco = new MeshLambertMaterial({ color: '#ffffff', emissive: '#555555' }), alt = 2.44 * ALT, R = 0.085; const [rc, rx] = tela(64, 64); rx.strokeStyle = 'rgba(255,255,255,.75)'; rx.lineWidth = 3; rx.strokeRect(0, 0, 64, 64); const rede = (w: number, h: number) => { const t = this.tx(rc); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(w * 2.6, h * 2.6); return new MeshBasicMaterial({ map: t, transparent: true, side: DoubleSide, depthWrite: false }); };
    for (const s of [-1, 1]) { const X = s * 52.5, fundo = 2; for (const z of [-3.66, 3.66]) this.malha(new CylinderGeometry(R, R, alt, 8), branco, X, alt / 2, z); const tr = this.malha(new CylinderGeometry(R, R, 7.4, 8), branco, X, alt, 0); tr.rotation.x = Math.PI / 2; const q = this.malha(new PlaneGeometry(7.32, alt), rede(7.32, alt), X + s * fundo, alt / 2, 0); q.rotation.y = Math.PI / 2; const te = this.malha(new PlaneGeometry(fundo, 7.32), rede(fundo, 7.32), X + (s * fundo) / 2, alt, 0); te.rotation.x = -Math.PI / 2; for (const z of [-3.66, 3.66]) this.malha(new PlaneGeometry(fundo, alt), rede(fundo, alt), X + (s * fundo) / 2, alt / 2, z); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { this.malha(new CylinderGeometry(0.035, 0.035, 1.7, 5), branco, sx * 52.5, 0.85, sz * 34); this.malha(new PlaneGeometry(0.6, 0.4), new MeshBasicMaterial({ color: this.o.torcida[0], side: DoubleSide }), sx * 52.5 + 0.3, 1.5, sz * 34); }
  }
  estadio() {
    // placas de publicidade com as marcas fictícias do jogo
    const ms = this.o.marcas.slice(0, 8); const [c, x] = tela(2048, 64); const w = 2048 / Math.max(1, ms.length); ms.forEach((m, i) => { x.fillStyle = m.cor; x.fillRect(i * w, 0, w, 64); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; let t = 34; do { x.font = `800 ${t}px 'Archivo Variable',Arial`; t -= 2; } while (x.measureText(m.nome).width > w - 14 && t > 12); x.fillText(m.nome, i * w + w / 2, 34); });
    const placa = (comp: number, X: number, Z: number, ry: number) => { const t = this.tx(c); t.wrapS = RepeatWrapping; t.repeat.set(comp / 41, 1); const m = this.malha(new PlaneGeometry(comp, 1.28), new MeshBasicMaterial({ map: t }), X, 0.64, Z); m.rotation.y = ry; }; placa(108, 0, -38.2, 0); placa(108, 0, 38.2, Math.PI); placa(74, -57.4, 0, Math.PI / 2); placa(74, 57.4, 0, -Math.PI / 2);
    // arquibancada: planos inclinados, visíveis só por dentro, com a torcida pintada
    const [tc, t] = tela(256, 128); t.fillStyle = '#39404d'; t.fillRect(0, 0, 256, 128); const [c1, c2] = this.o.torcida; const cores = [c1, c1, c1, c1, c2, '#f4f4f4', '#2a2d38', '#c9ccd4', '#e8b48f']; for (let l = 0; l < 10; l++) { t.fillStyle = '#2b313d'; t.fillRect(0, l * 12.8 + 11, 256, 2); for (let i = 0; i < 32; i++) { if (Math.random() < 0.1) continue; const X = i * 8 + 4 + Math.random() * 2, Y = l * 12.8 + 6.5; t.fillStyle = cores[Math.floor(Math.random() * cores.length)]; t.fillRect(X - 3, Y, 6, 5); t.fillStyle = Math.random() < 0.7 ? '#f0c9a4' : '#a9744c'; t.beginPath(); t.arc(X, Y - 1.5, 2.3, 0, 7); t.fill(); } }
    if (this.o.amb.noite) { t.fillStyle = 'rgba(8,14,44,.45)'; t.fillRect(0, 0, 256, 128); }
    const setor = (comp: number, X: number, Z: number, ry: number) => { const tt = this.tx(tc); tt.wrapS = tt.wrapT = RepeatWrapping; tt.repeat.set(comp / 14, 2.6); const g = new Group(); const pl = new Mesh(new PlaneGeometry(comp, 24), new MeshBasicMaterial({ map: tt })); pl.rotation.x = -Math.PI / 2 + 0.62; pl.position.set(0, 1.4 + 12 * Math.sin(0.62), -12 * Math.cos(0.62)); const mu = new Mesh(new PlaneGeometry(comp, 1.6), new MeshBasicMaterial({ color: c1 })); mu.position.y = 0.8; this.lixo.push(pl.geometry, pl.material, mu.geometry, mu.material); g.add(pl, mu); g.position.set(X, 0, Z); g.rotation.y = ry; this.cena.add(g); this.publico.push(pl); };
    setor(124, 0, -42.5, 0); setor(124, 0, 42.5, Math.PI); setor(86, -61.5, 0, Math.PI / 2); setor(86, 61.5, 0, -Math.PI / 2);
    if (this.o.amb.noite) for (const sx of [-1, 1]) for (const sz of [-1, 1]) { this.malha(new CylinderGeometry(0.4, 0.6, 30, 6), new MeshLambertMaterial({ color: '#8891a0' }), sx * 68, 15, sz * 56); const l = this.malha(new PlaneGeometry(9, 5), new MeshBasicMaterial({ color: '#fffbe0', side: DoubleSide, fog: false }), sx * 67.5, 31, sz * 55.5); l.lookAt(0, 0, 0); }
  }

  molhado() { const t = this.o.amb.tempo; return t === 'chuva' || t === 'temporal' || t === 'neve'; }
  /** Gotas ou flocos em volta da câmera, numa única chamada de desenho. */
  clima() {
    if (!this.molhado()) return; const neve = this.o.amb.tempo === 'neve', n = this.o.amb.tempo === 'temporal' ? 1000 : 700; const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = (Math.random() - 0.5) * 56; a[i * 3 + 1] = Math.random() * 24; a[i * 3 + 2] = (Math.random() - 0.5) * 56; }
    const [c, x] = tela(16, 32); if (neve) { const g = x.createRadialGradient(8, 16, 1, 8, 16, 7); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 16, 32); } else { const g = x.createLinearGradient(0, 0, 0, 32); g.addColorStop(0, 'rgba(225,238,255,0)'); g.addColorStop(1, 'rgba(225,238,255,.95)'); x.fillStyle = g; x.fillRect(7, 0, 2.4, 32); }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(a, 3)); const m = new PointsMaterial({ map: this.tx(c), size: neve ? 0.5 : 1.7, transparent: true, opacity: neve ? 1 : 0.85, depthWrite: false, fog: false }); const p = new Points(g, m); p.frustumCulled = false; this.lixo.push(g, m); this.cena.add(p); this.ceu = { p, v: neve ? 2.6 : this.o.amb.tempo === 'temporal' ? 30 : 24, neve };
  }
  cair(real: number) {
    const c = this.ceu; if (!c) return; c.p.visible = this.razao > 0.85; if (!c.p.visible) return; const at = c.p.geometry.attributes.position as BufferAttribute, a = at.array as Float32Array, dy = c.v * real; for (let i = 0; i < a.length; i += 3) { a[i + 1] -= dy; if (c.neve) a[i] += Math.sin(this.tempo + i) * real * 0.6; if (a[i + 1] < 0) a[i + 1] += 24; } at.needsUpdate = true; c.p.position.set((this.olho.x + this.foco.x) / 2, 0, (this.olho.z + this.foco.z) / 2);
  }

  // ------------------------------------------------------------------ bonecos
  corpos() {
    const L = new MeshLambertMaterial({ color: '#ffffff' }); this.lixo.push(L);
    const cil = (a: number, b: number, h: number, n = 8) => { const g = new CylinderGeometry(a, b, h, n, 1); g.translate(0, -h / 2, 0); return g; };
    const nova = (k: Parte, g: BufferGeometry, m: Material = L) => { const q = new InstancedMesh(g, m, MAX * (PARES.includes(k) ? 2 : 1)); q.frustumCulled = false; q.count = 0; q.setColorAt(0, new Color('#fff')); this.lixo.push(g); this.partes[k] = q; this.cena.add(q); };
    const cabelo = new SphereGeometry(0.163, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.56); cabelo.rotateZ(0.42); cabelo.translate(-0.012, 0.012, 0); const coque = new SphereGeometry(0.075, 7, 5); const pe = new BoxGeometry(0.27, 0.085, 0.1); pe.translate(0.07, -0.035, 0); const omb = new SphereGeometry(0.235, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2); omb.scale(0.66, 0.42, 1.0);
    nova('ombros', omb); nova('pescoco', new CylinderGeometry(0.06, 0.07, 0.12, 7)); nova('cabeca', new SphereGeometry(0.155, 12, 10)); nova('cabelo', cabelo); nova('coque', coque); nova('olho', new SphereGeometry(0.02, 5, 4)); nova('braco', cil(0.074, 0.066, 0.27)); nova('ante', cil(0.05, 0.04, 0.25, 7)); nova('mao', new SphereGeometry(0.052, 6, 5)); nova('quadril', (() => { const g = new CylinderGeometry(0.182, 0.195, 0.2, 10); g.scale(0.72, 1, 1); return g; })()); nova('perna', cil(0.104, 0.118, 0.29)); nova('coxa', cil(0.084, 0.064, 0.46, 7)); nova('canela', cil(0.068, 0.046, 0.42, 7)); nova('pe', pe);
    { const fg = new CylinderGeometry(0.084, 0.082, 0.075, 8, 1, true); fg.translate(0, -0.16, 0); const fm = new MeshBasicMaterial({ color: '#ffd21f' }); this.lixo.push(fg, fm); this.bracadeira = new InstancedMesh(fg, fm, 2); this.bracadeira.frustumCulled = false; this.cena.add(this.bracadeira); }
    const [sc, sx] = tela(64, 64); const gr = sx.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); sx.fillStyle = gr; sx.fillRect(0, 0, 64, 64); const mapaSom = this.tx(sc); const som = new PlaneGeometry(1, 1); som.rotateX(-Math.PI / 2); const ms = new MeshBasicMaterial({ color: '#04140a', map: mapaSom, transparent: true, opacity: 0.46, depthWrite: false }); this.lixo.push(ms); nova('sombra', som, ms);
    // camisas: uma textura com 48 quadros, um por jogador (desenho na frente, número nas costas)
    const [c, x] = tela(COL * CEL, LIN * CEL); this.atlasC = x; this.atlas = this.tx(c); const mt = new MeshLambertMaterial({ map: this.atlas }); this.lixo.push(mt);
    mt.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 celula;').replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv = (celula + clamp(uv, 0.015, 0.985)) * vec2(${(1 / COL).toFixed(5)}, ${(1 / LIN).toFixed(5)});`); };
    const tg = new CylinderGeometry(0.232, 0.176, 0.5, 14, 1, true); tg.scale(0.66, 1, 1); tg.translate(0, 0.27, 0); this.celulas = new InstancedBufferAttribute(new Float32Array(MAX * 2), 2); tg.setAttribute('celula', this.celulas); this.lixo.push(tg); this.tronco = new InstancedMesh(tg, mt, MAX); this.tronco.frustumCulled = false; this.cena.add(this.tronco); this.tronco.count = 0;
    // bola, sombra, anel de quem tem a bola e cartão do árbitro
    const [bc, bx] = tela(128, 64); bx.fillStyle = '#fff'; bx.fillRect(0, 0, 128, 64); bx.fillStyle = '#20222c'; for (const [X, Y, q] of [[10, 32, 8], [42, 18, 7], [42, 48, 7], [74, 32, 8], [106, 16, 7], [106, 50, 7], [64, 2, 9], [20, 62, 9]]) { bx.beginPath(); bx.arc(X, Y, q, 0, 7); bx.fill(); }
    this.malhaBola = this.malha(new SphereGeometry(0.2, 14, 10), new MeshLambertMaterial({ map: this.tx(bc), emissive: '#333333' })); const sb = new PlaneGeometry(0.62, 0.62); sb.rotateX(-Math.PI / 2); this.somBola = this.malha(sb, new MeshBasicMaterial({ color: '#04140a', map: mapaSom, transparent: true, opacity: 0.5, depthWrite: false }));
    const an = new RingGeometry(0.62, 0.76, 28); an.rotateX(-Math.PI / 2); this.anel = this.malha(an, new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false })); this.cartao = this.malha(new BoxGeometry(0.03, 0.26, 0.18), new MeshBasicMaterial({ color: '#ffd60a' })); this.cartao.visible = false;
  }
  pintar(b: Boneco, num: number | null) {
    const x = this.atlasC, X = (b.i % COL) * CEL, Y = Math.floor(b.i / COL) * CEL, { c, d, p, n } = b.kit; x.save(); x.beginPath(); x.rect(X, Y, CEL, CEL); x.clip(); x.fillStyle = c; x.fillRect(X, Y, CEL, CEL); x.fillStyle = d; const M = CEL / 2;
    if (p === 'listras') for (let i = 0; i < 8; i++) x.fillRect(X + i * 16 + 4, Y, 8, CEL); else if (p === 'aros') for (let i = 0; i < 6; i += 2) x.fillRect(X, Y + i * 22 + 12, CEL, 22); else if (p === 'tres') for (const h of [0, M]) for (const q of [8, 27, 46]) x.fillRect(X + h + q, Y, 10, CEL); else if (p === 'centro') for (const h of [0, M]) x.fillRect(X + h + 24, Y, 16, CEL); else if (p === 'lados') for (const h of [0, M, CEL]) x.fillRect(X + h - 6, Y, 12, CEL); else if (p === 'ombros') x.fillRect(X, Y, CEL, 13);
    if (num !== null) { x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; const esc = (t: number, cx: number, cy: number) => { x.font = `900 ${t}px 'Archivo Variable',Arial`; x.lineWidth = t / 6; x.strokeStyle = c; if (p !== 'liso' && p !== 'ombros') x.strokeText(String(num), cx, cy); x.fillStyle = n; x.fillText(String(num), cx, cy); }; esc(num > 9 ? 42 : 56, X + CEL * 0.75, Y + 62); esc(22, X + CEL * 0.25 + 10, Y + 44); }
    x.restore(); this.atlas.needsUpdate = true; this.celulas.setXY(b.i, b.i % COL, LIN - 1 - Math.floor(b.i / COL)); this.celulas.needsUpdate = true;
  }
  cor(k: Parte, i: number, c: string) { this.partes[k].setColorAt(i, COR.set(c)); this.partes[k].instanceColor!.needsUpdate = true; }
  boneco(id: string, kit: Kit, gk: boolean, num: number | null, rosto: { seed: number; nat: string; idade: number }, perna: 1 | -1, x: number, y: number): Boneco {
    const chave = `${gk}`; let b = this.bonecos.get(id); if (b && b.chave === chave) return b;
    let i = b?.i ?? this.bonecos.size; if (i >= MAX) { const v = [...this.bonecos].sort((m, n) => m[1].visto - n[1].visto)[0]; this.bonecos.delete(v[0]); i = v[1].i; }
    const t = tracos(rosto.seed, rosto.nat, rosto.idade), h = hash(id); b = { i, chave, kit, gk, pele: t.pele, estilo: t.estilo, x, y, ang: 0, altura: 0.95 + (h % 12) / 100, visto: 0, cd: 0, merg: false, esc: 0, p: parado(), e: { fase: h % 6, vel: 0, gk, perna, tempo: 0, acao: null, t: 0, lado: 1, alto: 0, variante: (h >>> 6) % 6, bola: false, cansado: false } }; this.bonecos.set(id, b);
    const luva = gk ? '#f5f5f5' : t.pele; for (const [k, c] of [['ombros', kit.p === 'ombros' ? kit.d : kit.c], ['pescoco', t.pele], ['cabeca', t.pele], ['cabelo', t.cabelo], ['coque', t.cabelo], ['quadril', kit.s]] as [Parte, string][]) this.cor(k, i, c); const bota = CHUTEIRAS[(h >>> 3) % CHUTEIRAS.length]; for (const s of [0, 1]) for (const [k, c] of [['olho', '#1d1720'], ['braco', kit.m], ['ante', gk ? kit.m : t.pele], ['mao', luva], ['perna', kit.s], ['coxa', t.pele], ['canela', kit.k], ['pe', bota]] as [Parte, string][]) this.cor(k, i * 2 + s, c);
    this.pintar(b, num); return b;
  }
  agir(id: string, a: Acao, lado = 1, alto = 0) { const b = this.bonecos.get(id); if (!b) return; const f = b.e.acao; if (f && ['queda', 'mergulho', 'carrinho'].includes(f) && b.e.t < DUR[f] * 0.7 && a !== 'queda') return; b.e.acao = a; b.e.t = 0; b.e.lado = lado; b.e.alto = alto; if (!this.rep) { this.acoes.push({ q: this.nq, id, a, lado, alto }); if (this.acoes.length > 90) this.acoes.splice(0, 30); } }

  // ------------------------------------------------------------------ leitura do motor
  /** Chamado antes de cada passo: guarda posições e percebe chutes, cabeçadas, botes e quedas, mesmo em 4x. */
  guardar(p: Partida) {
    for (const a of p.todos()) {
      const o = this.ant.get(a.p.id); if (o) { o[0] = a.x; o[1] = a.y; } else this.ant.set(a.p.id, [a.x, a.y]); const b = this.bonecos.get(a.p.id); if (!b) continue;
      if (a.cd > 0.5 && b.cd <= 0.5 && !a.gk && p.b.chutou !== a && this.dono && this.dono.t !== a.t && Math.hypot(a.x - this.dono.x, a.y - this.dono.y) < 2.6) this.agir(a.p.id, 'bote'); b.cd = a.cd; if (a.esc !== b.esc) { b.esc = a.esc; this.agir(a.p.id, 'tropeco'); }
      if (a.mergulho > 0 && !b.merg) { const c = p.chute; const dy = (c?.gk === a ? c.y : p.b.y) - a.y, z = (c?.z ?? p.b.z) / 2.44; const dir = Math.sign(dy * Math.cos(b.ang)) || 1; this.agir(a.p.id, Math.abs(dy) > 0.85 ? 'mergulho' : z < 0.12 ? 'defesaPe' : 'agarra', dir, Math.min(1, z)); } b.merg = a.mergulho > 0;
    }
    const b = p.b; const largou = this.dono && !b.dono && b.chutou === this.dono; if (largou || (b.chutou && b.chutou !== this.chutou && !b.dono)) { const q = b.chutou!, v = Math.hypot(b.vx, b.vy); if (!q.gk || largou) this.agir(q.p.id, b.z > 1.05 || p.chute?.cab ? 'cabeca' : v > 16.5 || b.vz > 5 ? 'chute' : 'passe'); } this.dono = b.dono; this.chutou = b.chutou;
    if (p.rei?.tipo === 'lateral') this.lateral = p.rei.quem?.p.id ?? null; else if (this.lateral) { if (p.rei === null) this.agir(this.lateral, 'lateral'); this.lateral = null; }
    this.bola = [b.x, b.y, b.z]; this.gravar(p);
  }
  /** Um quadro na fita circular. Quando o gol já tem o fim gravado, recorta o trecho. */
  gravar(p: Partida) {
    const o = (this.nq % ANEL) * QTAM, f = this.fita; f[o] = p.b.x; f[o + 1] = p.b.y; f[o + 2] = p.b.z; const l = p.todos(); for (let i = 0; i < 22; i++) { const k = o + 3 + i * QPJ, a = l[i]; if (!a) { f[k] = -1; continue; } let n = this.ids.indexOf(a.p.id); if (n < 0) n = this.ids.push(a.p.id) - 1; f[k] = n; f[k + 1] = a.x; f[k + 2] = a.y; f[k + 3] = Math.hypot(a.vx, a.vy); f[k + 4] = a.f; } this.nq++;
    const e = this.espera; if (!e || this.nq < e.q + DEPOIS) return; this.espera = null; const ini = Math.max(0, e.q - ANTES), n = this.nq - ini, d = new Float32Array(n * QTAM); for (let i = 0; i < n; i++) { const s = ((ini + i) % ANEL) * QTAM; d.set(f.subarray(s, s + QTAM), i * QTAM); }
    const c: Clipe = { ids: this.ids, d, n, gol: e.q - ini, pid: e.pid, t: e.t, m: e.m, gx: e.gx, acoes: this.acoes.filter((x) => x.q >= ini && x.q <= e.q + 1 && !['festa', 'festaTime', 'triste', 'cartao'].includes(x.a)).map((x) => ({ ...x, q: x.q - ini })) }; this.clipes.push(c); this.pend = c; this.pendT = 0;
  }
  // ------------------------------------------------------------------ replay
  /** Há um gol valendo, já comemorado, esperando para ser repetido. */
  podeRepetir(p: Partida, vel: number) { return !!this.pend && !p.revisao && !p.pausa && this.pendT * vel * 1.25 > 2.2; }
  repetir(c: Clipe | null = this.pend) { this.pend = null; if (!c || this.perdido) return; this.rep = { c, q: 0, cam: this.clipes.indexOf(c) % 2 }; this.heroi = null; for (const b of this.bonecos.values()) b.e.acao = null; this.pronto = false; }
  zoom(f: number) { if (Math.abs(f - this.cam.fov) > 0.05) { this.cam.fov = f; this.cam.updateProjectionMatrix(); } }
  pararReplay() { if (!this.rep) return; this.zoom(48); this.rep = null; for (const b of this.bonecos.values()) b.e.acao = null; this.pronto = false; }
  quadroRep(real: number, vel: number) {
    const R = this.rep!, c = R.c, d = c.d, perto = R.q > c.gol - 26; const q0 = R.q; R.q += real * 20 * (perto ? 0.42 : 0.85) * (vel >= 2 ? 1.5 : 1); if (R.q >= c.n - 1.01) return this.pararReplay(); const da = (R.q - q0) * 0.05; this.tempo += da; this.quadros++;
    const i = Math.floor(R.q), f = R.q - i, A = i * QTAM, B = A + QTAM; for (const x of c.acoes) if (x.q > q0 && x.q <= R.q) this.agir(x.id, x.a, x.lado, x.alto); const bx = lerp(d[A], d[B], f), by = lerp(d[A + 1], d[B + 1], f), bz = Math.max(0, lerp(d[A + 2], d[B + 2], f));
    for (let k = 3; k < QTAM; k += QPJ) { const n = d[A + k]; if (n < 0) continue; const q = this.bonecos.get(c.ids[n]); if (!q) continue; const mesmo = d[B + k] === n, x = mesmo ? lerp(d[A + k + 1], d[B + k + 1], f) : d[A + k + 1], y = mesmo ? lerp(d[A + k + 2], d[B + k + 2], f) : d[A + k + 2], v = d[A + k + 3]; if (Math.hypot(x - q.x, y - q.y) > 2) q.ang = d[A + k + 4]; this.mexer(q, x, y, v, v < (q.gk ? 3 : 1.1) ? Math.atan2(by - y, bx - x) : d[A + k + 4], da, real); }
    for (const [, q] of this.bonecos) if (q.visto !== this.quadros) this.esconder(q); this.subir(); this.porBola(bx, by, bz, null); this.anel.visible = this.cartao.visible = false; this.rotulo.hidden = true;
    const s = c.gx > 52 ? 1 : -1, P = this.malhaBola.position; if (R.cam === 0) { ALVO.set(s * 56.2, 5.2, P.z * 0.25 + (P.z > 0 ? -5 : 5)); OLHAR.set(P.x * 0.9 + s * 3, 0.9, P.z); } else { ALVO.set(s * 36, 4.2, P.z > 0 ? 31 : -31); OLHAR.set(P.x * 0.75 + s * 11, 0.9, P.z * 0.8); }
    const k = this.pronto ? 1 - Math.exp(-real * 5) : 1; this.olho.lerp(ALVO, k); this.foco.lerp(OLHAR, k); this.cam.position.copy(this.olho); this.cam.lookAt(this.foco); /* lente fecha quando a jogada está longe */ const lente = Math.min(48, Math.max(17, 2 * Math.atan(8.5 / Math.max(8, this.olho.distanceTo(P))) * 57.3)); this.zoom(this.pronto && k < 1 ? lerp(this.cam.fov, lente, k) : lente); this.cair(real * 0.5); this.r.render(this.cena, this.cam); this.pronto = true;
  }
  subir() { const n = this.bonecos.size; this.tronco.count = n; this.tronco.instanceMatrix.needsUpdate = true; for (const k in this.partes) { const m = this.partes[k as Parte]; m.count = n * (PARES.includes(k as Parte) ? 2 : 1); m.instanceMatrix.needsUpdate = true; } for (const t of [0, 1] as const) { const id = this.caps[t], q = id ? this.bonecos.get(id) : null; if (q && q.visto === this.quadros) { this.partes.braco.getMatrixAt(q.i * 2, M2); this.bracadeira.setMatrixAt(t, M2); } else this.bracadeira.setMatrixAt(t, NADA); } this.bracadeira.instanceMatrix.needsUpdate = true; }
  caps: [string | null, string | null] = [null, null];
  porBola(bx: number, by: number, bz: number, segura: Boneco | null) {
    const B = this.malhaBola.position; const ax = B.x, az = B.z; if (segura) B.copy(this.maos(segura)); else B.set(bx - 52.5, 0.2 + bz * ALT, by - 34); const mx = B.x - ax, mz = B.z - az, m = Math.hypot(mx, mz); if (m > 0.001 && m < 4) { EIXO.set(mz / m, 0, -mx / m); this.malhaBola.quaternion.premultiply(Q.setFromAxisAngle(EIXO, Math.min(m / 0.2, 1.1))); }
    this.somBola.position.set(B.x, 0.03, B.z); const es = 1 + B.y * 0.12; this.somBola.scale.set(es, 1, es); (this.somBola.material as MeshBasicMaterial).opacity = Math.max(0.14, 0.55 - B.y * 0.05); return B;
  }
  lateral: string | null = null;
  eventos(p: Partida) {
    if (p.evs.length - this.ne > 15) this.ne = p.evs.length; // foi direto ao resultado
    for (; this.ne < p.evs.length; this.ne++) { const e = p.evs[this.ne]; if (e.tipo === 'falta' || e.tipo === 'penalti') { if (e.pid2) this.agir(e.pid2, 'carrinho'); if (e.pid) this.agir(e.pid, 'queda', this.ne % 2 ? 1 : -1); } else if (e.tipo === 'vantagem' && e.pid) this.agir(e.pid, 'tropeco'); else if (e.tipo === 'lesao' && e.pid) this.agir(e.pid, 'queda'); else if (e.tipo === 'amarelo' || e.tipo === 'vermelho') { this.agir('juiz', 'cartao'); (this.cartao.material as MeshBasicMaterial).color.set(e.tipo === 'amarelo' ? '#ffd60a' : '#e0162b'); } }
    if (p.gols.length > this.ng && p.gols.length - this.ng < 3 && p.pausa !== 'fim') { const g = p.gols[p.gols.length - 1]; if (!this.rep) this.espera = { q: this.nq, pid: g.pid, t: g.t, m: g.m, gx: p.b.x }; this.heroi = { pid: g.pid, t: 0, time: g.t }; for (const a of p.todos()) { const h = hash(a.p.id) % 10; if (a.p.id === g.pid) this.agir(a.p.id, 'festa'); else if (a.t === g.t) this.agir(a.p.id, 'festaTime'); else if (h < 7) this.agir(a.p.id, 'triste'); } } else if (p.gols.length < this.ng) { this.heroi = null; if (this.espera) this.espera = null; else this.clipes.pop(); this.pend = null; } this.ng = p.gols.length;
  }

  // ------------------------------------------------------------------ quadro
  /** `f`: fração entre dois passos do motor. `dt`: segundos reais. `vel`: 0 parado, 1, 2 ou 4. */
  quadro(p: Partida, f: number, dt = 0.016, vel = 1) {
    if (this.perdido) return; const agora = performance.now(); const andando = vel > 0 && !p.pausa; if (!andando && !this.rep && this.pronto && agora - this.ultimo < 66) return; // parado: 15 quadros por segundo poupam bateria
    const real = Math.min(0.1, this.pronto ? (agora - this.ultimo) / 1000 : dt); if (this.rep) { this.ultimo = agora; return this.quadroRep(real, vel); } if (andando) this.desempenho(agora - this.ultimo); this.ultimo = agora; const da = real * (andando ? vel * 1.25 : 0.8); this.tempo += da;
    this.eventos(p); if (this.pend) this.pendT += real * (andando && !p.revisao ? 1 : 0); for (const t of [0, 1] as const) { const l = this.o.caps?.[t]; this.caps[t] = l?.find((x) => p.T[t].ag.some((a) => a.p.id === x)) ?? null; } const b = p.b; const bx = lerp(this.bola[0], b.x, f), by = lerp(this.bola[1], b.y, f), bz = Math.max(0, lerp(this.bola[2], b.z, f)); const vivos = p.todos(); this.quadros++;
    const naMao = b.dono?.gk && !p.rei ? b.dono.p.id : null; const lat = p.rei?.tipo === 'lateral' && p.rei.quem && Math.hypot(p.rei.quem.x - p.rei.x, p.rei.quem.y - p.rei.y) < 2 ? p.rei.quem.p.id : null; let segura: Boneco | null = null;
    for (const a of vivos) {
      const o = this.ant.get(a.p.id); const x = o ? lerp(o[0], a.x, f) : a.x, y = o ? lerp(o[1], a.y, f) : a.y; const K = this.o.times[a.t]; const q = this.boneco(a.p.id, a.gk ? K.gk : K.linha, a.gk, a.p.num, { seed: a.p.face, nat: a.p.nat, idade: this.o.ano - a.p.ano }, a.p.pe === 'E' ? -1 : 1, x, y);
      const v = Math.hypot(a.vx, a.vy); const olhaBola = Math.atan2(by - y, bx - x); q.e.bola = a.p.id === naMao; q.e.cansado = a.en < 38 && (!andando || !!p.rei) && !a.gk; if (a.p.id === lat) { q.e.acao = 'lateral'; q.e.t = 0; }
      const mira = q.e.acao === 'cabeca' || v < (a.gk ? 3 : 1.1) ? olhaBola : a.f; this.mexer(q, x, y, v, mira, da, real); if (a.p.id === naMao || a.p.id === lat) segura = q;
    }
    this.arbitros(p, bx, by, da, real); for (const [, q] of this.bonecos) if (q.visto !== this.quadros) this.esconder(q);
    this.subir(); const B = this.porBola(bx, by, bz, segura);
    // quem tem a bola
    const d = b.dono, dq = d ? this.bonecos.get(d.p.id) : null; this.anel.visible = !!dq; if (dq && d) { this.anel.position.set(dq.x - 52.5, 0.035, dq.y - 34); const nome = p.nm(d); if (this.rotulo.textContent !== nome) this.rotulo.textContent = nome; }
    if (this.heroi) { this.heroi.t += da; const s = Math.abs(Math.sin(this.tempo * 6)) * 0.35; for (const t of this.publico) t.position.y = 1.4 + 12 * Math.sin(0.62) + s; if (this.heroi.t > 4) this.heroi = null; }
    this.filmar(p, B, real, vel || 1); const cj = this.bonecos.get('juiz'); this.cartao.visible = cj?.e.acao === 'cartao' && cj.e.t > 0.25; if (cj && this.cartao.visible) this.cartao.position.copy(this.maos(cj, true)).y += 0.18;
    this.cair(andando ? real : real * 0.4); this.r.render(this.cena, this.cam); if (dq) { V.set(dq.x - 52.5, -0.1, dq.y - 34).project(this.cam); const X = (V.x * 0.5 + 0.5) * this.W, Y = (-V.y * 0.5 + 0.5) * this.H; this.rotulo.style.transform = `translate(${Math.round(Math.min(this.W - 40, Math.max(40, X)))}px, ${Math.round(Y + 8)}px) translateX(-50%)`; } this.rotulo.hidden = !dq || p.pausa === 'fim'; this.pronto = true;
  }
  mexer(q: Boneco, x: number, y: number, v: number, mira: number, da: number, real: number) {
    const e = q.e; const salto = Math.hypot(x - q.x, y - q.y); q.x = x; q.y = y; q.visto = this.quadros; e.tempo += da; e.vel += (v - e.vel) * Math.min(1, da * 9); if (salto > 6) e.vel = 0; const preso = e.acao === 'queda' || e.acao === 'mergulho' || e.acao === 'carrinho';
    e.fase += Math.min((Math.PI * 2 * e.vel * da) / ((1.25 + e.vel * 0.42) * ESC), real * 26); if (!preso) q.ang = girar(q.ang, mira, Math.min(1, da * (e.acao === 'chute' || e.acao === 'passe' ? 5 : 9)));
    if (e.acao) { e.t += da; if (e.t > DUR[e.acao]) e.acao = null; } misturar(q.p, posar(e), 1 - Math.exp(-da * 20)); this.armar(q);
  }
  /** Monta o corpo a partir da pose. */
  armar(q: Boneco) {
    const P = q.p, i = q.i, S = ESC * q.altura, T = this.partes; const bota = (k: Parte, n: number, m: Matrix4) => T[k].setMatrixAt(n, m);
    RAIZ.makeScale(S, S, S).premultiply(M1.makeRotationY(-q.ang)); RAIZ.setPosition(q.x - 52.5, 0, q.y - 34); QUA.copy(RAIZ).multiply(M1.makeTranslation(0, P.hip + P.y, 0)).multiply(M1.makeRotationX(P.roll)).multiply(M1.makeRotationZ(-P.pitch)); bota('quadril', i, M2.copy(QUA).multiply(M1.makeTranslation(0, 0.02, 0)));
    TRO.copy(QUA).multiply(M1.makeTranslation(0, 0.06, 0)).multiply(M1.makeRotationZ(-P.lean)).multiply(M1.makeRotationY(P.torce)); this.tronco.setMatrixAt(i, TRO); bota('ombros', i, M2.copy(TRO).multiply(M1.makeTranslation(0, 0.515, 0))); bota('pescoco', i, M2.copy(TRO).multiply(M1.makeTranslation(0, 0.64, 0)));
    CAB.copy(TRO).multiply(M1.makeTranslation(0.015, 0.81, 0)).multiply(M1.makeRotationZ(P.lean * 0.7 + P.pitch * 0.3)); bota('cabeca', i, CAB); const c = q.estilo; bota('cabelo', i, c === 'careca' ? NADA : M2.copy(CAB).multiply(c === 'cheio' ? M1.makeScale(1.17, 1.2, 1.17) : c === 'liso' ? M1.makeScale(1.05, 1.07, 1.06) : M1.makeScale(1.005, 1, 1.005))); bota('coque', i, c === 'liso' && q.e.variante === 5 ? M2.copy(CAB).multiply(M1.makeTranslation(-0.17, 0.05, 0)) : NADA);
    for (const s of [0, 1]) {
      const z = s ? 1 : -1, n = i * 2 + s; bota('olho', n, M2.copy(CAB).multiply(M1.makeTranslation(0.142, 0.012, z * 0.055)));
      BRA.copy(TRO).multiply(M1.makeTranslation(0, 0.5, z * 0.235)).multiply(M1.makeRotationX(-z * (s ? P.aD : P.aE))).multiply(M1.makeRotationZ(s ? P.bD : P.bE)); bota('braco', n, BRA); BRA.multiply(M1.makeTranslation(0, -0.26, 0)).multiply(M1.makeRotationZ(s ? P.oD : P.oE)); bota('ante', n, BRA); bota('mao', n, M2.copy(BRA).multiply(M1.makeTranslation(0, -0.275, 0)));
      BRA.copy(QUA).multiply(M1.makeTranslation(0, 0, z * 0.1)).multiply(M1.makeRotationX(-z * P.ab)).multiply(M1.makeRotationZ(s ? P.cD : P.cE)); bota('perna', n, BRA); bota('coxa', n, BRA); BRA.multiply(M1.makeTranslation(0, -0.45, 0)).multiply(M1.makeRotationZ(-(s ? P.jD : P.jE))); bota('canela', n, BRA); bota('pe', n, BRA.multiply(M1.makeTranslation(0, -0.42, 0)));
    }
    const deitado = 1 - Math.min(1, P.hip / HIP), es = S * (1 - P.y * 0.25); bota('sombra', i, M2.makeScale(es * (1 + deitado * 1.6), 1, es * (1 + deitado * 0.9)).setPosition(q.x - 52.5 + 0.12, 0.02 + i * 0.0002, q.y - 34 - 0.1));
  }
  esconder(q: Boneco) { for (const k in this.partes) { const m = this.partes[k as Parte]; if (PARES.includes(k as Parte)) { m.setMatrixAt(q.i * 2, NADA); m.setMatrixAt(q.i * 2 + 1, NADA); } else m.setMatrixAt(q.i, NADA); } this.tronco.setMatrixAt(q.i, NADA); }
  /** Ponto entre as mãos (ou só a direita), em coordenadas da cena. */
  maos(q: Boneco, so = false) { const m = this.partes.mao; m.getMatrixAt(q.i * 2 + 1, M2); this.mao.setFromMatrixPosition(M2); if (!so) { m.getMatrixAt(q.i * 2, M2); this.mao.add(V.setFromMatrixPosition(M2)).multiplyScalar(0.5); V.set(Math.cos(q.ang), 0, Math.sin(q.ang)).multiplyScalar(0.12); this.mao.add(V); } return this.mao; }
  /** Árbitro e assistentes: só visuais, acompanham o lance de longe. */
  arbitros(p: Partida, bx: number, by: number, da: number, real: number) {
    const j = this.juiz; const ir = (x: number, y: number, max: number, o: { x: number; y: number; vx: number; vy: number }) => { const dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy); if (d > 45) { o.x = x; o.y = y; } const v = d < 1.2 ? 0 : Math.min(max, d * 0.9); const k = Math.min(1, da * 4); o.vx += ((d ? dx / d : 0) * v - o.vx) * k; o.vy += ((d ? dy / d : 0) * v - o.vy) * k; o.x += o.vx * da; o.y += o.vy * da; };
    const s = bx > 52.5 ? -1 : 1; ir(Math.min(90, Math.max(15, bx + s * 9)), Math.min(58, Math.max(10, by + (by > 34 ? -9 : 9))), 7, j); const q = this.boneco('juiz', this.o.juiz, false, null, { seed: 77 + this.o.lado, nat: 'KOR', idade: 38 }, 1, j.x, j.y); this.mexer(q, j.x, j.y, Math.hypot(j.vx, j.vy), Math.hypot(j.vx, j.vy) > 1.2 ? Math.atan2(j.vy, j.vx) : Math.atan2(by - j.y, bx - j.x), da, real);
    this.band.forEach((o, i) => { const alvo = i ? Math.max(53, Math.min(104, Math.max(bx, p.linhaImp(p.dir(0) > 0 ? 0 : 1)))) : Math.min(52, Math.max(1, Math.min(bx, p.linhaImp(p.dir(0) > 0 ? 1 : 0)))); const v = Math.max(-6.5, Math.min(6.5, (alvo - o.x) * 1.5)); o.x += v * da; const y = i ? 69.3 : -1.3; const z = this.boneco(`band${i}`, this.o.juiz, false, null, { seed: 91 + i, nat: 'KOR', idade: 36 }, 1, o.x, y); this.mexer(z, o.x, y, Math.abs(v), Math.abs(v) > 1.4 ? (v > 0 ? 0 : Math.PI) : i ? -Math.PI / 2 : Math.PI / 2, da, real); });
  }
  filmar(p: Partida, B: Vector3, real: number, vel: number) {
    const d = p.dir(this.o.lado), virou = d !== this.dirAnt; this.dirAnt = d; const h = this.heroi && this.bonecos.get(this.heroi.pid); /* em 4x não há tempo para o corte até o artilheiro */ const modo = h && this.heroi!.t > 0.5 && vel < 4 ? 'heroi' : this.camera; const corte = !this.pronto || virou || (modo === 'heroi') !== (this.modoAnt === 'heroi'); this.modoAnt = modo; const baixa = this.cam.aspect > 1; let fx = B.x, fz = B.z;
    if (modo === 'heroi' && h) { fx = h.x - 52.5; fz = h.y - 34; /* ele volta comemorando para o próprio campo: a câmera espera de frente */ const g = -p.dir(this.heroi!.time), w = 0.35 + this.heroi!.t * 0.22; ALVO.set(fx + g * 9 * Math.cos(w), 3.4, fz + 9 * Math.sin(w) * (fz > 0 ? -1 : 1)); OLHAR.set(fx, 0.7, fz); }
    else if (modo === 'tv') { fx = Math.max(-44, Math.min(44, fx)); ALVO.set(fx * 0.94, 21, baixa ? 50 : fz * 0.5 + 27); OLHAR.set(fx, 0, baixa ? fz * 0.7 : fz * 0.85 - 1); }
    else if (modo === 'perto') { ALVO.set(fx - d * 15.5, 9.5, fz * 0.9); OLHAR.set(fx + d * 5, 0.6, fz * 0.94); }
    else { fx = Math.max(-46, Math.min(46, fx)); ALVO.set(fx - d * 21, 20.5, fz * 0.7); OLHAR.set(fx + d * 4.5, 0, fz * 0.8); }
    const k = corte ? 1 : 1 - Math.exp(-real * (modo === 'heroi' ? 14 * vel : 2.4 + vel * 0.6)); this.olho.lerp(ALVO, k); this.foco.lerp(OLHAR, k); this.cam.position.copy(this.olho); this.cam.lookAt(this.foco);
  }
  /** Baixa a resolução se o aparelho não acompanhar e devolve quando sobra folga. */
  desempenho(ms: number) { if (ms > 250) return; this.media = this.media * 0.95 + ms * 0.05; if (this.quadros % 75) return; const r = this.media > 25 ? Math.max(0.8, this.razao - 0.25) : this.media < 17.5 && this.razao < Math.min(this.razaoMax, 1.75) && this.quadros % 600 === 0 ? this.razao + 0.25 : this.razao; if (r !== this.razao) { this.razao = r; this.medir(); } }
  fim() { this.perdido = true; this.cv.removeEventListener('webglcontextlost', this.caiu); this.rotulo.remove(); for (const x of this.lixo) x.dispose(); for (const k in this.partes) this.partes[k as Parte].dispose(); this.tronco.dispose(); this.bracadeira.dispose(); this.r.dispose(); this.r.forceContextLoss(); }
}
const COR = new Color(), M1 = new Matrix4(), M2 = new Matrix4(), RAIZ = new Matrix4(), QUA = new Matrix4(), TRO = new Matrix4(), CAB = new Matrix4(), BRA = new Matrix4(), NADA = new Matrix4().makeScale(0, 0, 0), V = new Vector3(), EIXO = new Vector3(), ALVO = new Vector3(), OLHAR = new Vector3(), Q = new Quaternion();
