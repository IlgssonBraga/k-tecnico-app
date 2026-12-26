import { useEffect } from 'react';
import { contarTempo, useG, useGame, type Aba } from '../store/game';
import { useMods } from '../store/mods';
import { temaClube } from './components/base';
import { Titulo, Nova } from './screens/Titulo';
import { Inicio } from './screens/Inicio';
import { Elenco, Jogador } from './screens/Elenco';
import { Tatica } from './screens/Tatica';
import { Liga } from './screens/Liga';
import { VerClube } from './screens/VerClube';
import { MercadoStaff, Pessoa } from './screens/Comissao';
import type { StaffRole } from '../core/types';
import { VerJogo } from './screens/VerJogo';
import { VerMarca } from './screens/Patrocinio';
import { Clube, Paginas } from './screens/Clube';
import { TelaPartida } from './screens/Partida';
import { FimTemporada } from './screens/Fim';
import { Mods } from './screens/Mods';
import { useLargo } from './largo';
import { BarraPC, Lateral } from './components/lateral';
import { Galeria } from './screens/Galeria';

const IC: Record<Aba, string> = {
  inicio: 'M3 11 12 3l9 8v10h-6v-6H9v6H3z', elenco: 'M8 3 3 6l2 5 2-1v11h10V10l2 1 2-5-5-3c-1 2-7 2-8 0z', tatica: 'M3 3h18v18H3zM3 12h18M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0', liga: 'M7 3h10v7a5 5 0 0 1-10 0zM7 5H3c0 4 2 6 4 6M17 5h4c0 4-2 6-4 6M12 15v4M8 21h8', clube: 'M12 2 4 5v7c0 5 4 8 8 10 4-2 8-5 8-10V5z',
};
const NOMES: [Aba, string][] = [['inicio', 'Início'], ['elenco', 'Elenco'], ['tatica', 'Tática'], ['liga', 'Liga'], ['clube', 'Clube']];

function Jogo() {
  const g = useG(); const { rota, irAba, jogo } = useGame(); const largo = useLargo(); if (jogo) return <div style={temaClube(g.carreira.clube)}><TelaPartida /></div>; if (g.fase === 'fim' && !rota.pag) return <div className="app" style={temaClube(g.carreira.clube)}><FimTemporada /></div>;
  const P = rota.pag ? Paginas[rota.pag] : null;
  const pc = largo && g.fase !== 'fim';
  return <div className={`app${pc ? ' pc' : ''}`} style={temaClube(g.carreira.clube)}>{pc && <><Lateral /><BarraPC /></>}<main data-pag={rota.pag ?? rota.aba} key={rota.aba + (rota.pag ?? '') + (rota.arg ?? '')}>{rota.pag === 'jogador' ? <Jogador id={rota.arg!} /> : rota.pag === 'verclube' ? <VerClube id={rota.arg!} /> : rota.pag === 'verjogo' ? <VerJogo id={rota.arg!} /> : rota.pag === 'pessoa' ? <Pessoa id={rota.arg!} /> : rota.pag === 'staffmerc' ? <MercadoStaff role={rota.arg as StaffRole} /> : rota.pag === 'marca' ? <VerMarca id={rota.arg!} /> : P ? <P /> : { inicio: <Inicio />, elenco: <Elenco />, tatica: <Tatica />, liga: <Liga />, clube: <Clube /> }[rota.aba]}</main>
    {g.fase !== 'fim' && !pc && <nav className="nav">{NOMES.map(([k, n]) => <button key={k} aria-current={rota.aba === k ? 'page' : undefined} onClick={() => irAba(k)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={IC[k]} /></svg>{n}</button>)}</nav>}</div>;
}
export function App() {
  const { tela, aviso } = useGame(); const pronto = useMods((s) => s.pronto);
  useEffect(() => { void useMods.getState().carregar(); void useGame.getState().lerMetas(); const f = () => useGame.getState().voltar(); addEventListener('popstate', f); const para = contarTempo(); return () => { para(); removeEventListener('popstate', f); }; }, []);
  if (!pronto) return null;
  return <>{tela === 'titulo' ? <Titulo /> : tela === 'nova' ? <Nova /> : tela === 'mods' ? <div className="app solo" style={temaClube(null)}><Mods sair={() => useGame.getState().setTela('titulo')} /></div> : tela === 'galeria' ? <div className="app solo" style={temaClube(null)}><Galeria sair={() => useGame.getState().setTela('titulo')} /></div> : <Jogo />}<div className="avisos" aria-live="polite">{aviso && <div key={aviso.id} className={`aviso${aviso.ruim ? ' ruim' : ''}`}>{aviso.txt}</div>}</div></>;
}
