import { create } from 'zustand';
import { get as idbGet, set as idbSet, del } from 'idb-keyval';
import { nomesMod } from '../core/names';
import type { ClubeMod } from '../mods/csv';
import { lerElencos, lerSub18, lerTimes } from '../mods/csv';
import { chaveImagem, imagemValida } from '../mods/images';

export interface DadosMod { elencosCsv: string; sub18Csv: string; timesCsv: string; clubes: Record<string, ClubeMod>; imgs: Record<string, string> }
const vazio = (): DadosMod => ({ elencosCsv: '', sub18Csv: '', timesCsv: '', clubes: {}, imgs: {} });
interface S extends DadosMod { pronto: boolean; carregar(): Promise<void>; aplicar(d: Partial<DadosMod>): Promise<void>; limpar(): Promise<void>; exportar(): string; importar(txt: string): Promise<string> }
const publicar = (c: Record<string, ClubeMod>) => { for (const k of Object.keys(nomesMod)) delete nomesMod[k]; Object.assign(nomesMod, c); };

export const useMods = create<S>((set, get) => ({
  ...vazio(), pronto: false,
  async carregar() { let d = vazio(); try { d = { ...d, ...(await idbGet<DadosMod>('mods')) }; } catch { /* armazenamento indisponível: segue sem mods */ } publicar(d.clubes); set({ ...d, pronto: true }); },
  async aplicar(p) { const a = get(); const d: DadosMod = { elencosCsv: p.elencosCsv ?? a.elencosCsv, sub18Csv: p.sub18Csv ?? a.sub18Csv, timesCsv: p.timesCsv ?? a.timesCsv, clubes: p.clubes ?? a.clubes, imgs: p.imgs ?? a.imgs }; await idbSet('mods', d); publicar(d.clubes); set(d); },
  async limpar() { await del('mods'); publicar({}); set(vazio()); },
  exportar() { const { elencosCsv, sub18Csv, timesCsv, imgs } = get(); return JSON.stringify({ tipo: 'k-tecnico-mod', versao: 1, elencosCsv, sub18Csv, timesCsv, imgs }); },
  /** Um pacote é conteúdo de terceiros: tudo passa pela mesma validação dos arquivos avulsos. */
  async importar(txt) {
    let d: Record<string, unknown>; try { d = JSON.parse(txt); } catch { throw new Error('O arquivo não é um pacote válido.'); } if (d?.tipo !== 'k-tecnico-mod') throw new Error('Este arquivo não é um pacote de mod do K-Técnico.');
    const elencosCsv = typeof d.elencosCsv === 'string' ? d.elencosCsv : '', sub18Csv = typeof d.sub18Csv === 'string' ? d.sub18Csv : '', timesCsv = typeof d.timesCsv === 'string' ? d.timesCsv : ''; const imgs: Record<string, string> = {}; for (const [k, v] of Object.entries((d.imgs as object) ?? {})) if (chaveImagem(k) === k && imagemValida(v)) imgs[k] = v;
    const e = elencosCsv ? lerElencos(elencosCsv) : null, b = sub18Csv ? lerSub18(sub18Csv) : null, t = timesCsv ? lerTimes(timesCsv) : null; await get().aplicar({ elencosCsv, sub18Csv, timesCsv, imgs, clubes: t?.clubes ?? {} }); return `${e?.total ?? 0} jogadores, ${b?.total ?? 0} garotos, ${t?.total ?? 0} times e ${Object.keys(imgs).length} imagens.`;
  },
}));
