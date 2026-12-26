import { CLUBES } from '../data/clubs';
const EXTRAS = ['k1', 'k2', 'copa', 'jovem'];
/** Chave da imagem a partir do nome do arquivo, ou null se não for reconhecido. Tolera o que celulares acrescentam: "ulsan (1).png", "ulsan-1.png", "ulsan.png.png". */
export function chaveImagem(nome: string): string | null {
  const b = nome.normalize('NFC').toLowerCase().trim().replace(/(\.[a-z0-9]{2,5})+$/, '').replace(/\s*\(\d+\)$|\s*-\s*(copia|cópia|copy)$/, '').trim(); const time = b.replace(/[\s_-]+\d{1,2}$/, '');
  if ((Object.hasOwn(CLUBES, time)) || EXTRAS.includes(time)) return time; const m = b.match(/^jogador_([\p{L}\p{N}_]+)$/u); return m ? 'jogador_' + m[1] : null;
}
/** Reconhece o formato pelo conteúdo: celulares nem sempre informam o tipo do arquivo. */
async function formato(f: Blob): Promise<string | null> {
  const b = new Uint8Array(await f.slice(0, 12).arrayBuffer()); const s = (i: number, n: number) => String.fromCharCode(...b.subarray(i, i + n));
  return b[0] === 0x89 && s(1, 3) === 'PNG' ? 'image/png' : b[0] === 0xff && b[1] === 0xd8 ? 'image/jpeg' : s(0, 4) === 'RIFF' && s(8, 4) === 'WEBP' ? 'image/webp' : null;
}
/** Reduz para no máximo 256 px e devolve PNG em data URL. */
export async function reduzir(f: File): Promise<string> {
  if (f.size > 12_000_000) throw new Error('tem mais de 12 MB'); const tipo = await formato(f); if (!tipo) throw new Error('não é PNG, WebP nem JPG');
  const url = URL.createObjectURL(new Blob([f], { type: tipo }));
  try {
    const im = new Image(); im.src = url; await im.decode().catch(() => { throw new Error('não pôde ser aberta'); }); const w = im.naturalWidth, h = im.naturalHeight, k = Math.min(1, 256 / Math.max(w, h)); const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/png');
  } finally { URL.revokeObjectURL(url); }
}
export const imagemValida = (s: unknown): s is string => typeof s === 'string' && s.length < 1_500_000 && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(s);
