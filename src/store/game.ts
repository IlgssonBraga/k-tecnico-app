import { create } from 'zustand';
import { get as idbGet, set as idbSet, del } from 'idb-keyval';
import type { Fixture, Game } from '../core/types';
import type { Partida } from '../match/engine';
import { migrar } from '../core/season';
import { tocar, type Som } from '../audio/sons';

export interface MetaSave { slot: number; nome: string; clube: string | null; ano: number; turno: number; /** Último acesso: atualizado ao abrir, jogar e salvar. */ quando: number; /** Segundos jogados. Falta nos saves antigos que ainda não foram reabertos. */ tempo?: number }
export type Aba = 'inicio' | 'elenco' | 'tatica' | 'liga' | 'clube';
export interface Rota { aba: Aba; pag?: string; arg?: string }
export interface EmJogo { p: Partida; f: Fixture; lado: 0 | 1; jovem?: boolean }
interface S {
  g: Game | null; rev: number; slot: number; tela: 'titulo' | 'nova' | 'jogo' | 'mods' | 'galeria'; rota: Rota; pilha: Rota[]; jogo: EmJogo | null; aviso: { id: number; txt: string; ruim?: boolean } | null; metas: MetaSave[];
  act<T>(fn: (g: Game) => T): T; avisar(t: string, ruim?: boolean, som?: Som): void; irAba(a: Aba): void; abrir(pag: string, arg?: string): void; voltar(): void; setTela(t: S['tela']): void; comecar(g: Game, slot: number): void; carregar(slot: number): Promise<void>; apagar(slot: number): Promise<void>; copiar(slot: number): Promise<void>; lerSave(slot: number): Promise<Game | null>; marcarAcesso(): Promise<void>; lerMetas(): Promise<void>; setJogo(j: EmJogo | null): void; /** Devolve se gravou. */ salvar(): Promise<boolean>;
}
let timer = 0, avisoTimer = 0;
export const saveValido = (g: unknown): g is Game => { const x = g as Game; return !!x && x.versao === 1 && typeof x.ano === 'number' && Array.isArray(x.jogos) && Array.isArray(x.turnos) && !!x.clubes && !!x.jogadores && !!x.carreira && Array.isArray(x.ligas?.k1) && Array.isArray(x.ligas?.k2); };

const metaDe = (g: Game, slot: number): MetaSave => ({ slot, nome: g.carreira.nome, clube: g.carreira.clube, ano: g.ano, turno: g.turno, quando: Date.now(), tempo: Math.round(segundos(g.jogado)) });
const segundos = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);
const juntar = (l: MetaSave[], m: MetaSave) => [...l.filter((x) => x.slot !== m.slot), m].sort((a, b) => a.slot - b.slot);

export const useGame = create<S>((set, get) => ({
  g: null, rev: 0, slot: 1, tela: 'titulo', rota: { aba: 'inicio' }, pilha: [], jogo: null, aviso: null, metas: [],
  act(fn) { const g = get().g!; const r = fn(g); set({ rev: get().rev + 1 }); clearTimeout(timer); timer = window.setTimeout(() => void get().salvar(), 400); return r; },
  async salvar() { const { g, slot } = get(); if (!g) return false; clearTimeout(timer); const m = metaDe(g, slot); try { await idbSet('save' + slot, JSON.stringify(g)); await idbSet('meta' + slot, m); set({ metas: juntar(get().metas, m) }); return true; } catch { get().avisar('Não foi possível salvar: verifique o espaço do aparelho.', true); return false; } },
  /** Grava só o resumo do save (leve): tempo jogado e último acesso. */
  async marcarAcesso() { const { g, slot } = get(); if (!g) return; const m = metaDe(g, slot); try { const v = await idbGet<MetaSave>('meta' + slot); if (!v || get().g !== g) return; const n = { ...v, quando: m.quando, tempo: m.tempo }; await idbSet('meta' + slot, n); set({ metas: juntar(get().metas, n) }); } catch { /* o próximo save completo avisa */ } },
  async lerSave(slot) { try { const t = await idbGet<string>('save' + slot); const g = t ? JSON.parse(t) : null; if (!saveValido(g)) return null; const m = await idbGet<MetaSave>('meta' + slot); g.jogado = Math.max(segundos(g.jogado), segundos(m?.tempo)); return g; } catch { return null; } },
  async copiar(slot) { const livre = [1, 2, 3].find((s) => !get().metas.some((m) => m.slot === s)); if (!livre) return get().avisar('Os 3 espaços estão ocupados. Apague um antes.', true); const g = await get().lerSave(slot); if (!g) return get().avisar('Este save não pôde ser aberto.', true); try { const m = metaDe(g, livre); await idbSet('save' + livre, JSON.stringify(g)); await idbSet('meta' + livre, m); set({ metas: juntar(get().metas, m) }); get().avisar(`Cópia criada no espaço ${livre}.`); } catch { get().avisar('Não foi possível salvar: verifique o espaço do aparelho.', true); } },
  avisar(txt, ruim, som) { tocar(som ?? (ruim ? 'erro' : 'certo')); clearTimeout(avisoTimer); set({ aviso: { id: Date.now(), txt, ruim } }); avisoTimer = window.setTimeout(() => set({ aviso: null }), 3200); },
  irAba(aba) { const { rota, pilha } = get(); if (rota.aba !== aba || rota.pag) { history.pushState({ k: 1 }, ''); set({ rota: { aba }, pilha: [...pilha, rota].slice(-60), aviso: null }); } window.scrollTo(0, 0); },
  abrir(pag, arg) { const { rota, pilha } = get(); history.pushState({ k: 1 }, ''); set({ pilha: [...pilha, rota], rota: { aba: rota.aba, pag, arg } }); window.scrollTo(0, 0); },
  voltar() { const p = [...get().pilha]; const r = p.pop(); if (r) { set({ rota: r, pilha: p }); window.scrollTo(0, 0); } },
  setTela(tela) { set({ tela, aviso: null }); window.scrollTo(0, 0); },
  comecar(g, slot) { set({ g: migrar(g), slot, tela: 'jogo', rota: { aba: 'inicio' }, pilha: [], jogo: null, rev: 0 }); void get().salvar(); window.scrollTo(0, 0); },
  async carregar(slot) { const g = await get().lerSave(slot); if (!g) return get().avisar('Este save não pôde ser aberto.', true); set({ g: migrar(g), slot, tela: 'jogo', rota: { aba: 'inicio' }, pilha: [], jogo: null }); void get().marcarAcesso(); },
  async apagar(slot) { if (get().slot === slot) { clearTimeout(timer); set({ g: null }); } await del('save' + slot); await del('meta' + slot); set({ metas: get().metas.filter((m) => m.slot !== slot) }); },
  async lerMetas() { const l: MetaSave[] = []; for (const s of [1, 2, 3]) { try { const m = await idbGet<MetaSave>('meta' + s); if (m) l.push(m); } catch { /* sem armazenamento */ } } set({ metas: l }); },
  setJogo(jogo) { set({ jogo }); },
}));
/** Conta o tempo com o jogo aberto e visível. Fora da partida, para depois de 5 minutos sem toque. */
export function contarTempo(): () => void {
  let ant = Date.now(), toque = Date.now(), n = 0; const mexeu = () => { toque = Date.now(); }; const jogando = () => { const s = useGame.getState(); return s.tela === 'jogo' && s.g ? s : null; };
  const passo = () => { const t = Date.now(), dt = (t - ant) / 1000; ant = t; const s = jogando(); if (!s || document.hidden || dt <= 0 || dt > 5 || (!s.jogo && t - toque > 300000)) return; s.g!.jogado = segundos(s.g!.jogado) + dt; if (++n % 30 === 0) void s.marcarAcesso(); };
  const saiu = () => { if (document.hidden) void jogando()?.salvar(); else { ant = Date.now(); mexeu(); } };
  const id = setInterval(passo, 1000); addEventListener('pointerdown', mexeu); addEventListener('keydown', mexeu); document.addEventListener('visibilitychange', saiu);
  return () => { clearInterval(id); removeEventListener('pointerdown', mexeu); removeEventListener('keydown', mexeu); document.removeEventListener('visibilitychange', saiu); };
}
/** Botão Voltar: refaz o caminho; sem histórico, vai ao Início e, de lá, ao menu (com o jogo salvo). */
export function voltarTela() {
  const s = useGame.getState(); if (s.tela !== 'jogo') return s.setTela('titulo'); if (s.g?.fase !== 'fim' || s.rota.pag) { if (s.pilha.length) return history.back(); if (s.rota.aba !== 'inicio' || s.rota.pag) return s.irAba('inicio'); }
  void s.salvar().then(s.lerMetas).then(() => useGame.getState().setTela('titulo'));
}
/** Assina o jogo atual e redesenha a cada mudança. */
export function useG(): Game { useGame((s) => s.rev); return useGame((s) => s.g)!; }
