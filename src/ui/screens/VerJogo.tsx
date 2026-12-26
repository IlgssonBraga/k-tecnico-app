import { useG } from '../../store/game';
import type { Fixture, Game } from '../../core/types';
import { abrirClube, Escudo, Forca, Forma, LinhaPag, Topo } from '../components/index';
import { climaDe, datasCopa, TEMPO_AVISO } from '../../core/calendar';
import { acharJogador } from '../../core/jovem';
import { temVar } from '../../core/season';
import { posicao } from '../../core/standings';
import { forcaTime } from '../../core/lineup';
import { naLiga } from '../../core/clube';
import { curtoClube, estadioClube } from '../../core/names';
import { CLUBES } from '../../data/clubs';
import { dec, num } from '../../core/fmt';
import { PainelAnalise } from '../components/analise';
import { Escalacoes, timeGuardado, timePrevisto } from '../components/time';
import { dataFase } from './Copa';
import { LinhaJogo, Quando, rotuloJogo } from './Inicio';

export const todosJogos = (g: Game): Fixture[] => [...g.jogos, ...g.ties.flatMap((t) => t.legs), ...(g.copa?.jogos ?? []), ...(g.jovem?.jogos ?? [])];
/** Dia do jogo no calendário, quando já existe. */
export function dataJogo(g: Game, f: Fixture): string | undefined { if (f.lg === 'copa') return g.copa?.jogos.includes(f) ? dataFase(g, f.rod) : datasCopa(g.ano).find(([x]) => x === f.rod)?.[1]; return g.turnos.find((t) => (f.lg === 'jr' ? t.jr : f.lg === 'po' ? t.po : t[f.lg as 'k1' | 'k2']) === f.rod)?.data; }
export function VerJogo({ id }: { id: string }) {
  const g = useG(); const f = todosJogos(g).find((x) => x.id === id); if (!f) return <><Topo t="Jogo" /><div className="corpo"><p>Este jogo é de uma temporada passada e não está mais guardado.</p></div></>;
  const data = dataJogo(g, f), jr = f.lg === 'jr'; const existe = (c: string) => !!CLUBES[c]; const forca = (c: string) => (g.clubes[c] ? forcaTime(g, c) : CLUBES[c].forca); const outros = todosJogos(g).filter((x) => x !== f && x.ok && (x.lg === 'jr') === jr && ((x.h === f.h && x.a === f.a) || (x.h === f.a && x.a === f.h)));
  const lado = (c: string) => <button onClick={() => abrirClube(c)} disabled={!existe(c)}><Escudo id={c} t={66} />{curtoClube(c)}</button>;
  return <><Topo t={rotuloJogo(f.lg, f.rod)} s={existe(f.h) ? estadioClube(f.h) : undefined} /><div className="corpo"><section className="cartaz limpo"><div className="duelo">{lado(f.h)}<span className={f.ok ? 'valor' : 'x cond'} style={f.ok ? { fontSize: '2.4rem' } : undefined}>{f.ok ? `${f.hs} – ${f.as}` : 'x'}</span>{lado(f.a)}</div>{f.pens && <p style={{ textAlign: 'center' }}>Pênaltis: {f.pens[0]} – {f.pens[1]}</p>}</section>
    <section className="bloco">{data && <Quando f={f} data={data} />}{f.pub ? <div className="linha entre"><span>Público</span><b>{num(f.pub)}</b></div> : null}<div className="linha entre"><span>VAR</span><b>{temVar(f) ? 'Sim' : 'Não'}</b></div>{data && !f.ok && TEMPO_AVISO[climaDe(f, data).tempo] && <small>{TEMPO_AVISO[climaDe(f, data).tempo]}</small>}{data && !f.ok && climaDe(f, data).temp >= 27 && <small>Com esse calor, os times cansam mais.</small>}</section>
    {f.ok && <section className="bloco"><h3>Gols</h3>{f.gols.map((x, i) => { const p = acharJogador(g, x.pid), a = x.ast ? acharJogador(g, x.ast) : null; const c = x.t ? f.a : f.h; const d = <><b className="num" style={{ width: 34 }}>{x.m}'</b><Escudo id={c} t={22} /><span className="cresce"><b className="corta">{p?.nome ?? 'Jogador de saída do clube'}{x.pen ? ' (pên.)' : x.contra ? ' (contra)' : ''}</b>{a && <small>Passe de {a.nome}</small>}</span></>; return p ? <LinhaPag key={i} pag="jogador" arg={x.pid}>{d}</LinhaPag> : <div className="linha" key={i}>{d}</div>; })}{!f.gols.length && <p className="suave">{f.hs + f.as ? 'Os autores dos gols deste jogo não foram registrados.' : 'Ninguém marcou.'}</p>}</section>}
    {f.est && <section className="bloco"><h3>Números do jogo</h3>{([['Posse de bola', `${f.est[8]}%`, `${100 - f.est[8]}%`], ['Finalizações', f.est[0], f.est[1]], ['No alvo', f.est[2], f.est[3]], ['Gols esperados', dec(f.est[4] / 100), dec(f.est[5] / 100)], ['Escanteios', f.est[6], f.est[7]], ['Faltas', f.est[9], f.est[10]]] as [string, string | number, string | number][]).map(([n, x, y]) => <div className="comp num" key={n}><b>{x}</b><span>{n}</span><b>{y}</b></div>)}</section>}
    {f.ok && f.ana && <PainelAnalise a={f.ana} est={f.est} ids={[f.h, f.a]} P={(x) => acharJogador(g, x)} />}
    {f.ok && f.esc && <section className="bloco"><h3>Escalações</h3><Escalacoes ids={[f.h, f.a]} times={[timeGuardado(g, f, 0), timeGuardado(g, f, 1)]} /></section>}
    {!f.ok && !jr && existe(f.h) && existe(f.a) && <section className="bloco"><h3>Escalações prováveis</h3><Escalacoes ids={[f.h, f.a]} times={[timePrevisto(g, f.h, f), timePrevisto(g, f.a, f)]} ini={f.h === g.carreira.clube ? 1 : 0} /></section>}
    {!f.ok && !jr && existe(f.h) && existe(f.a) && <section className="bloco"><h3>Antes do jogo</h3><div className="comp"><Forca v={Math.round(forca(f.h))} /><span>Força do elenco</span><Forca v={Math.round(forca(f.a))} /></div>{naLiga(g, f.h) && naLiga(g, f.a) && g.clubes[f.h].lg === g.clubes[f.a].lg && <div className="comp"><b>{posicao(g, f.h)}º</b><span>Posição na liga</span><b>{posicao(g, f.a)}º</b></div>}<div className="linha entre"><Forma l={g.clubes[f.h]?.forma ?? []} /><small>Últimos jogos</small><Forma l={g.clubes[f.a]?.forma ?? []} /></div></section>}
    {outros.length > 0 && <section className="bloco"><h3>Outros confrontos do ano</h3>{outros.map((x) => <LinhaJogo key={x.id} id={x.id} h={x.h} a={x.a} m={`${x.hs} – ${x.as}`} s={x.pens ? `pên. ${x.pens[0]}–${x.pens[1]}` : undefined} />)}</section>}</div></>;
}
