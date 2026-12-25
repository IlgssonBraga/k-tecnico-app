import { CLUBES } from '../data/clubs';
/** Chave da imagem a partir do nome do arquivo, ou null se não for reconhecido. */
export function chaveImagem(nome: string): string | null {
  const b = nome.replace(/\.[^.]+$/, '').toLowerCase().trim(); if (CLUBES[b] || b === 'k1' || b === 'k2' || b === 'copa' || b === 'jovem') return b; const m = b.match(/^jogador_([\p{L}\p{N}_]+)$/u); return m ? 'jogador_' + m[1] : null;
}
/** Reduz para no máximo 256 px e devolve PNG em data URL. */
export async function reduzir(f: File): Promise<string> {
  if (!/^image\/(png|webp|jpeg)$/.test(f.type)) throw new Error('Use PNG (ou WebP/JPG).'); if (f.size > 12_000_000) throw new Error('Imagem com mais de 12 MB.');
  const im = await createImageBitmap(f); const k = Math.min(1, 256 / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height); im.close(); return c.toDataURL('image/png');
}
export const imagemValida = (s: unknown): s is string => typeof s === 'string' && s.length < 1_500_000 && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(s);
