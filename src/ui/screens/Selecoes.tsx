import { useG } from '../../store/game';
import { Escudo, Topo } from '../components/index';
import { COPA_ASIA, janelasFifa } from '../../data/rules';
import { ovr } from '../../core/players';
import { LinhaJogador } from './Elenco';

/** Calendário das seleções e quem está convocado agora em todas as ligas. */
export function DatasFifa() {
  const g = useG(); const dia = g.turnos[g.turno]?.data ?? `${g.ano}-12-31`; const js = [...COPA_ASIA, ...janelasFifa(g.ano)].filter((j) => j.ini.startsWith(`${g.ano}`) || j.fim.startsWith(`${g.ano}`)).sort((a, b) => (a.ini < b.ini ? -1 : 1)); const l = Object.values(g.jogadores).filter((p) => p.sel).sort((a, b) => Number(b.clube === g.carreira.clube) - Number(a.clube === g.carreira.clube) || ovr(b) - ovr(a)); const br = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;
  const grupos: [string, typeof l][] = [['Coreia do Sul', l.filter((p) => p.nat === 'KOR' && !p.sel!.jovem)], ['Coreia do Sul Sub-23', l.filter((p) => p.sel!.jovem)], ['Outras seleções', l.filter((p) => p.nat !== 'KOR')]];
  return <><Topo t="Seleções" s={`Paradas de ${g.ano}`} /><div className="corpo"><section className="bloco"><h3>Datas</h3>{js.map((j) => <div className="linha entre" key={j.ini}><span className="cresce">{j.nome}</span><b className="num">{br(j.ini)} a {br(j.fim)}</b>{dia > j.fim ? <span className="sel">Passou</span> : dia >= j.ini ? <span className="sel bom">Agora</span> : null}</div>)}<small>A Liga 1 folga em quase todas essas datas. A Liga 2 joga, e quem foi convocado fica fora.</small></section>
    {grupos.map(([n, x]) => x.length > 0 && <section className="bloco sem" key={n}><h3 style={{ padding: 12 }}>{n}</h3>{x.map((p) => <LinhaJogador key={p.id} p={p} dir={<Escudo id={p.clube!} t={28} />} />)}</section>)}
    {!l.length && <p className="suave">Ninguém convocado no momento. A lista sai quando a parada começa.</p>}</div></>;
}
