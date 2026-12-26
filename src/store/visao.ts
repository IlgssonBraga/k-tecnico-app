import { create } from 'zustand';
import type { Camera3D } from '../match/cena3d';
export type QuandoReplay = 'sempre' | 'meus' | 'nunca';
export const REPLAYS: [QuandoReplay, string][] = [['sempre', 'Em todos os gols'], ['meus', 'Só nos meus gols'], ['nunca', 'Nunca']];
/** Preferência de como ver a partida. Fica no aparelho, fora do save. */
const CHAVE = 'k-tecnico-visao';
const ini = (() => { try { const v = JSON.parse(localStorage.getItem(CHAVE) ?? '{}') as { tresD?: unknown; camera?: unknown; replay?: unknown }; return { tresD: v.tresD === true, camera: (['tecnico', 'tv', 'perto'].includes(v.camera as string) ? v.camera : typeof matchMedia === 'function' && matchMedia('(min-width: 740px) and (min-height: 540px)').matches ? 'tv' : 'tecnico') as Camera3D, replay: (REPLAYS.some(([k]) => k === v.replay) ? v.replay : 'sempre') as QuandoReplay }; } catch { return { tresD: false, camera: 'tecnico' as Camera3D, replay: 'sempre' as QuandoReplay }; } })();
export const CAMERAS: [Camera3D, string][] = [['tecnico', 'Alta'], ['tv', 'TV'], ['perto', 'Perto']];
export const useVisao = create<{ tresD: boolean; camera: Camera3D; replay: QuandoReplay; mudar(p: { tresD?: boolean; camera?: Camera3D; replay?: QuandoReplay }): void }>((set, get) => ({ ...ini, mudar(p) { set(p); const { tresD, camera, replay } = get(); try { localStorage.setItem(CHAVE, JSON.stringify({ tresD, camera, replay })); } catch { /* sem armazenamento */ } } }));
