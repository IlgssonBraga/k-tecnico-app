import type { Game, News } from './types';
export function noticia(g: Game, tipo: News['tipo'], tit: string, txt: string) {
  g.news.unshift({ id: g.prox++, turno: g.turno, ano: g.ano, tipo, tit, txt }); if (g.news.length > 70) g.news.length = 70;
}
