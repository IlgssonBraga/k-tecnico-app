import { create } from 'zustand';
import type { Camera3D } from '../match/cena3d';
/** Preferência de como ver a partida. Fica no aparelho, fora do save. */
const CHAVE = 'k-tecnico-visao';
const ini = (() => { try { const v = JSON.parse(localStorage.getItem(CHAVE) ?? '{}') as { tresD?: unknown; camera?: unknown }; return { tresD: v.tresD === true, camera: (['tecnico', 'tv', 'perto'].includes(v.camera as string) ? v.camera : 'tecnico') as Camera3D }; } catch { return { tresD: false, camera: 'tecnico' as Camera3D }; } })();
export const CAMERAS: [Camera3D, string][] = [['tecnico', 'Alta'], ['tv', 'TV'], ['perto', 'Perto']];
export const useVisao = create<{ tresD: boolean; camera: Camera3D; mudar(p: { tresD?: boolean; camera?: Camera3D }): void }>((set, get) => ({ ...ini, mudar(p) { set(p); const { tresD, camera } = get(); try { localStorage.setItem(CHAVE, JSON.stringify({ tresD, camera })); } catch { /* sem armazenamento */ } } }));
