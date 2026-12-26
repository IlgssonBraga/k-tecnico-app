import type { ReactNode } from 'react';
import { useG, useGame, type Aba } from '../../store/game';
import { meuJogo } from '../../core/season';
import { posicao } from '../../core/standings';
import { dataBr } from '../../core/calendar';
import { curtoClube } from '../../core/names';
import { duracao, won } from '../../core/fmt';
import { Escudo, abrirClube } from './index';

type Item = [k: string, nome: string, icone: string];
const GRUPOS: [string, Item[]][] = [
  ['Time', [['elenco', 'Elenco', 'M8 3 3 6l2 5 2-1v11h10V10l2 1 2-5-5-3c-1 2-7 2-8 0z'], ['tatica', 'Tática', 'M3 3h18v18H3zM3 12h18M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0'], ['treino', 'Treino', 'M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12'], ['vestiario', 'Vestiário', 'M4 5h16v11H10l-4 4v-4H4z'], ['base', 'Base', 'M12 3 2 8l10 5 10-5zM6 10v6c3 3 9 3 12 0v-6']]],
  ['Competições', [['liga', 'Liga e Copa', 'M7 3h10v7a5 5 0 0 1-10 0zM7 5H3c0 4 2 6 4 6M17 5h4c0 4-2 6-4 6M12 15v4M8 21h8'], ['datafifa', 'Seleções', 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18M3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18']]],
  ['Clube', [['clube', 'Visão geral', 'M12 2 4 5v7c0 5 4 8 8 10 4-2 8-5 8-10V5z'], ['mercado', 'Mercado', 'M4 8h14l-4-4M20 16H6l4 4'], ['financas', 'Finanças', 'M4 20V10M10 20V4M16 20v-7M22 20H2'], ['patrocinio', 'Patrocínios', 'M4 5h16v10H4zM8 21h8M12 15v6'], ['estadio', 'Estádio', 'M3 9c4-3 14-3 18 0v9c-4 3-14 3-18 0zM3 9c4 3 14 3 18 0'], ['comissao', 'Comissão', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M2 21c0-9 14-9 14 0M17 4a4 4 0 0 1 0 7M19 14c2 1 3 3 3 7'], ['carreira', 'Carreira', 'M12 3l3 6 6 1-4 4 1 7-6-3-6 3 1-7-4-4 6-1z']]],
];
const ABAS = ['inicio', 'elenco', 'tatica', 'liga', 'clube'];
const Ic = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
/** Menu lateral das telas largas: tudo a um clique. */
export function Lateral() {
  const g = useG(); const { rota, irAba, abrir } = useGame(); const id = g.carreira.clube;
  const aqui = (k: string) => (rota.pag ? rota.pag === k : rota.aba === k); const ir = (k: string) => { if (aqui(k)) return window.scrollTo(0, 0); if (ABAS.includes(k)) irAba(k as Aba); else abrir(k); };
  const B = ([k, n, d]: Item, cls = '') => <button key={k} className={ABAS.includes(k) ? cls : `${cls} extra`} aria-current={aqui(k) ? 'page' : undefined} onClick={() => ir(k)}><Ic d={d} />{n}</button>;
  return <nav className="lateral" aria-label="Menu do jogo"><div className="marca-jogo"><b>K-Técnico</b><span>27</span></div>{B(['inicio', 'Início', 'M3 11 12 3l9 8v10h-6v-6H9v6H3z'])}{GRUPOS.map(([n, l]) => <div className="grupo" key={n}><h2>{n}</h2>{l.filter(([k]) => id || ['liga', 'datafifa', 'carreira', 'clube'].includes(k)).map((i) => B(i))}</div>)}<div className="grupo fim">{B(['ajustes', 'Ajustes', 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4'])}</div></nav>;
}
const Dado = ({ n, children }: { n: string; children: ReactNode }) => <div className="dado"><small>{n}</small><b>{children}</b></div>;
/** Barra de cima das telas largas: situação do clube, salvar e o próximo passo. */
export function BarraPC() {
  const g = useG(); const { salvar, avisar, rota, irAba } = useGame(); const id = g.carreira.clube, c = id ? g.clubes[id] : null, t = g.turnos[g.turno], f = meuJogo(g); const inicio = rota.aba === 'inicio' && !rota.pag;
  return <div className="barra-pc">{id ? <button className="clube-pc" onClick={() => abrirClube(id)}><Escudo id={id} t={40} /><span><b>{curtoClube(id)}</b><small>{posicao(g, id)}º na Liga {c!.lg === 'k1' ? 1 : 2}</small></span></button> : <div className="clube-pc"><span><b>{g.carreira.nome}</b><small>Sem clube</small></span></div>}
    {t && <Dado n={`Temporada ${g.ano}`}>{dataBr(t.data)}</Dado>}{c && <Dado n="Em caixa">{won(c.caixa)}</Dado>}{c && <Dado n="Diretoria">{Math.round(g.carreira.confianca)}%</Dado>}<Dado n="Tempo de jogo">{duracao(g.jogado ?? 0)}</Dado><span className="cresce" />
    <button className="btn sec" onClick={() => void salvar().then((ok) => { if (ok) avisar('Jogo salvo.'); })}>Salvar jogo</button>{!inicio && <button className="btn acao" onClick={() => irAba('inicio')}>{f ? `Próximo jogo: ${curtoClube(f.h === id ? f.a : f.h)}` : 'Continuar'}</button>}</div>;
}
