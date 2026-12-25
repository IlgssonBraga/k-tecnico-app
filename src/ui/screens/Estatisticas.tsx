import { useState, type ReactNode } from 'react';
import type { LeagueId, Player } from '../../core/types';
import { useG } from '../../store/game';
import { Escudo, LinhaClube, LinhaPag } from '../components/index';
import { tabela } from '../../core/standings';
import { curtoClube } from '../../core/names';
import { dec, num } from '../../core/fmt';
import { LinhaJogador } from './Elenco';

type M = 'g' | 'a' | 'ga' | 'nota' | 'gs' | 'ca' | 'cv' | 'j';
const MET: [M, string][] = [['g', 'Gols'], ['a', 'Assistências'], ['ga', 'Gols + assist.'], ['nota', 'Nota média'], ['gs', 'Goleiros'], ['ca', 'Amarelos'], ['cv', 'Vermelhos'], ['j', 'Jogos']];
/** Estatísticas só da liga: Copa e playoffs não entram. */
export function Estatisticas({ lg }: { lg: LeagueId }) {
  const g = useG(); const [q, setQ] = useState<'jog' | 'time'>('jog'); const [m, setM] = useState<M>('g'); const jogos = g.jogos.filter((f) => f.lg === lg && f.ok); const t = tabela(g, lg); if (!jogos.length) return <p>As estatísticas aparecem depois da primeira rodada.</p>;
  const zero = new Map<string, number>(), pub = new Map<string, number[]>(); for (const f of jogos) { if (!f.as) zero.set(f.h, (zero.get(f.h) ?? 0) + 1); if (!f.hs) zero.set(f.a, (zero.get(f.a) ?? 0) + 1); if (f.pub) pub.set(f.h, [...(pub.get(f.h) ?? []), f.pub]); }
  const P = Object.values(g.jogadores).filter((p) => p.clube && !p.base && g.ligas[lg].includes(p.clube) && p.st.j > 0); const minJ = Math.max(1, Math.floor(Math.max(...t.map((x) => x.j)) * 0.4)); const media = (p: Player) => p.st.nota / p.st.j;
  const val = (p: Player) => (m === 'ga' ? p.st.g + p.st.a : m === 'nota' || m === 'gs' ? media(p) : p.st[m]); const l = P.filter((p) => (m === 'nota' ? p.st.j >= minJ : m === 'gs' ? p.pos === 'GOL' && p.st.j >= minJ : val(p) > 0)).sort((a, b) => val(b) - val(a) || a.st.j - b.st.j || b.st.a - a.st.a).slice(0, 20);
  const md = (id: string) => { const x = pub.get(id) ?? []; return x.length ? x.reduce((a, b) => a + b, 0) / x.length : 0; }; const cart = (id: string, k: 'ca' | 'cv') => P.filter((p) => p.clube === id).reduce((s, p) => s + p.st[k], 0);
  const R = ({ tit, v, f, inv }: { tit: string; v: (id: string) => number; f?: (n: number) => ReactNode; inv?: boolean }) => <section className="bloco"><h3>{tit}</h3>{[...t].sort((a, b) => (v(b.id) - v(a.id)) * (inv ? -1 : 1)).slice(0, 5).map((x, i) => <LinhaClube id={x.id} key={x.id}><span className="num-c">{i + 1}</span><Escudo id={x.id} t={24} /><span className="cresce corta" style={{ fontWeight: x.id === g.carreira.clube ? 850 : 500 }}>{curtoClube(x.id)}</span><b className="num">{f ? f(v(x.id)) : v(x.id)}</b></LinhaClube>)}</section>;
  const T = (id: string) => t.find((x) => x.id === id)!; const gols = jogos.reduce((s, f) => s + f.hs + f.as, 0); const maior = [...jogos].sort((a, b) => Math.abs(b.hs - b.as) - Math.abs(a.hs - a.as) || b.hs + b.as - a.hs - a.as)[0];
  return <><div className="pilulas" role="group" aria-label="Ver"><button aria-pressed={q === 'jog'} onClick={() => setQ('jog')}>Jogadores</button><button aria-pressed={q === 'time'} onClick={() => setQ('time')}>Times</button></div>
    {q === 'jog' ? <><label className="campo-f">Estatística<select value={m} onChange={(e) => setM(e.target.value as M)}>{MET.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label><section className="bloco sem">{l.map((p) => <LinhaJogador key={p.id} p={p} dir={<span style={{ textAlign: 'right' }}><b className="valor">{m === 'nota' || m === 'gs' ? dec(val(p)) : val(p)}</b><small className="corta" style={{ maxWidth: 104 }}>{m === 'gs' ? `${zero.get(p.clube!) ?? 0} sem sofrer gol` : curtoClube(p.clube)}</small></span>} />)}{!l.length && <p style={{ padding: 14 }}>Ninguém aparece nesta lista ainda.</p>}</section>{(m === 'nota' || m === 'gs') && <small>Mínimo de {minJ} jogo(s).{m === 'gs' ? ' Jogos sem sofrer gol contam para o time.' : ''}</small>}</>
      : <><section className="bloco"><div className="grade3"><div><small>Gols por jogo</small><div className="valor">{dec(gols / jogos.length)}</div></div><div><small>Vitórias em casa</small><div className="valor">{Math.round((jogos.filter((f) => f.hs > f.as).length / jogos.length) * 100)}%</div></div><div><small>Público médio</small><div className="valor">{num(jogos.reduce((s, f) => s + (f.pub ?? 0), 0) / jogos.length)}</div></div></div><LinhaPag pag="verjogo" arg={maior.id}><span className="cresce"><small>Maior goleada: {curtoClube(maior.h)} {maior.hs} x {maior.as} {curtoClube(maior.a)}</small></span></LinhaPag></section>
        <R tit="Melhor ataque" v={(x) => T(x).gp} /><R tit="Melhor defesa (gols sofridos)" v={(x) => T(x).gc} inv /><R tit="Jogos sem sofrer gol" v={(x) => zero.get(x) ?? 0} /><R tit="Público médio em casa" v={md} f={(n) => num(n)} /><R tit="Cartões (amarelo 1, vermelho 3)" v={(x) => cart(x, 'ca') + cart(x, 'cv') * 3} /></>}</>;
}
