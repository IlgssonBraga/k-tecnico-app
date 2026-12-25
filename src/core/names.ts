import { CLUBES } from '../data/clubs';
/** Nomes vindos de mod (preenchido por mods/). O núcleo só lê. */
export const nomesMod: Record<string, { nome?: string; curto?: string; sigla?: string; estadio?: string; cores?: [string, string, string] }> = {};
/** Vaga aberta da Copa: "V:fase:jogo". */
const vaga = (id: string) => (id.startsWith('V:') ? `Venc. jogo ${Number(id.split(':')[2]) + 1}` : id);
export const nomeClube = (id: string | null) => (id ? nomesMod[id]?.nome ?? CLUBES[id]?.nome ?? vaga(id) : 'Sem Contrato');
export const curtoClube = (id: string | null) => (id ? nomesMod[id]?.curto ?? nomesMod[id]?.nome ?? CLUBES[id]?.curto ?? vaga(id) : 'Sem Contrato');
export const siglaClube = (id: string) => nomesMod[id]?.sigla ?? CLUBES[id]?.sigla ?? id.slice(0, 3).toUpperCase();
export const estadioClube = (id: string) => nomesMod[id]?.estadio ?? CLUBES[id]?.estadio ?? '';
export const coresClube = (id: string): [string, string, string] => nomesMod[id]?.cores ?? CLUBES[id]?.cores ?? ['#345', '#fff', '#fff'];
