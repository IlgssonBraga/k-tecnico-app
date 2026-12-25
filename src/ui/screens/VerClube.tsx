import { useState } from 'react';
import { useG } from '../../store/game';
import { Abas, Barra, Escudo, Forca, Forma, LinhaClube, LinhaPag, LogoLiga, Rosto, Topo } from '../components/index';
import { posicao } from '../../core/standings';
import { curtoClube, estadioClube, nomeClube } from '../../core/names';
import { elenco, forcaTime, garotos } from '../../core/lineup';
import { ovr, STAFF_NOMES } from '../../core/players';
import { espiarMenor, naLiga } from '../../core/clube';
import { situacaoFoco, textoFoco } from '../../core/foco';
import { categoriaClube, SLOT_NOMES, SLOTS } from '../../core/patrocinio';
import { GRUPO_NOMES, tabelaJovem, timeJovem } from '../../core/jovem';
import { dataBr } from '../../core/calendar';
import { num, won } from '../../core/fmt';
import { CLUBES } from '../../data/clubs';
import { NIVEL_NOMES } from '../../data/sponsors';
import { LinhaJogador, potencialVisto } from './Elenco';
import { LinhaJogo, rotuloJogo } from './Inicio';
import { LogoMarca } from './Patrocinio';
import { dataJogo, todosJogos } from './VerJogo';
import { N } from './Tatica';
import { idadeDe } from '../../core/idade';
import { pesoStaff } from '../../core/comissao';
import { CampoTime, timePrevisto } from '../components/time';
import { disponivel } from '../../core/lineup';
import { abrirClube } from '../components/index';

type Ab = 'resumo' | 'time' | 'elenco' | 'base' | 'jogos' | 'patro' | 'com'; let guarda: { id: string; ab: Ab } | null = null;
/** Abre a ficha do clube direto na escalação. */
export function verEscalacao(id: string) { guarda = { id, ab: 'time' }; abrirClube(id); }
export function VerClube({ id }: { id: string }) {
  const g = useG(); const [ab, setAb0] = useState<Ab>(guarda?.id === id ? guarda.ab : 'resumo'); const setAb = (x: Ab) => { guarda = { id, ab: x }; setAb0(x); }; if (!CLUBES[id]) return <><Topo t="Clube" /><div className="corpo"><p>Este time ainda não foi definido.</p></div></>;
  const real = g.clubes[id], c = real ?? espiarMenor(g, id).c, d = CLUBES[id]; const liga = naLiga(g, id), meu = id === g.carreira.clube; const vivos = real ? elenco(g, id) : []; const l = (vivos.length ? [...vivos] : [...espiarMenor(g, id).l]).sort((a, b) => ovr(b) - ovr(a)); const forca = vivos.length ? forcaTime(g, id) : l.slice(0, 15).reduce((s, p) => s + ovr(p), 0) / Math.max(1, Math.min(15, l.length));
  const tacas = g.recordes.flatMap((r) => [r.k1 === id ? ['k1', `Liga 1 ${r.ano}`] : null, r.k2 === id ? ['k2', `Liga 2 ${r.ano}`] : null, r.jovem === id ? ['jovem', `Liga Jovem ${r.ano}`] : null, r.verao === id ? ['jovem', `Copa de Verão ${r.ano}`] : null]).filter(Boolean).concat((g.copaHist ?? []).filter((h) => h.camp === id).map((h) => ['copa', `Copa ${h.ano + 1}`])) as ['k1' | 'k2' | 'copa' | 'jovem', string][];
  const abas: [Ab, string][] = [['resumo', 'Resumo'], ['time', 'Escalação'], ['elenco', 'Elenco'], ...(liga ? [['base', 'Base'] as [Ab, string]] : []), ['jogos', 'Jogos'], ['patro', 'Patrocínios'], ['com', 'Comissão']];
  return <><Topo t={nomeClube(id)} s={liga ? `Liga ${c.lg === 'k1' ? 1 : 2} · ${posicao(g, id)}º lugar` : 'Divisões menores'} escudo={id} /><div className="corpo"><Abas l={abas} v={ab} on={setAb} />
    {ab === 'resumo' && <><section className="bloco"><p>{d.perfil}</p><small>{d.cidade} · desde {d.fundado}</small>{liga && <div><small>Foco do ano</small><b style={{ display: 'block' }}>{textoFoco(c.lg, c.foco)}</b><small>{situacaoFoco(g, id).txt.replace('Você está vivo', 'Está vivo').replace('Você: ', 'Está em ').replace('Rival: ', 'O rival: ')}</small></div>}<div className="linha entre"><span>Força do elenco</span><Forca v={Math.round(forca)} /></div><div><small>Reputação</small><Barra v={c.rep} /></div>{c.forma.length > 0 && <div className="linha entre"><span>Últimos jogos</span><Forma l={c.forma} /></div>}<div className="linha entre"><span>Formação</span><b>{c.tat.form} · {N.ment[c.tat.ment - 1]}</b></div>{(c.tecnico || meu) && <LinhaPag pag="pessoa" arg={`${id}:tec`}><span style={{ width: 52 }}>{meu ? <Rosto seed={g.carreira.face} nat={g.carreira.nat} idade={idadeDe(g, g.carreira)} staff clube={id} /> : <Rosto seed={c.tecnico!.face} nat={c.tecnico!.nat} idade={idadeDe(g, c.tecnico!)} staff clube={id} />}</span><span className="cresce"><small>Técnico</small><b className="corta">{meu ? g.carreira.nome : c.tecnico!.nome}</b></span></LinhaPag>}{d.rival !== id && CLUBES[d.rival] && <LinhaClube id={d.rival}><Escudo id={d.rival} t={30} /><span className="cresce"><small>Rival</small><b className="corta">{curtoClube(d.rival)}</b></span></LinhaClube>}</section>
      <section className="bloco"><h3>{estadioClube(id)}</h3><div className="linha entre"><span>Lugares</span><b>{num(c.est.cap)}</b></div><div className="linha entre"><span>Ingresso</span><b>₩ {num(c.est.preco)}</b></div>{c.publico.length > 0 && <div className="linha entre"><span>Público médio</span><b>{num(c.publico.reduce((a, b) => a + b, 0) / c.publico.length)}</b></div>}{(['gramado', 'conforto', 'loja', 'luz'] as const).map((k) => <div className="attr" key={k}><span>{{ gramado: 'Gramado', conforto: 'Conforto', loja: 'Loja', luz: 'Iluminação' }[k]}</span><Barra v={c.est[k] * 20} /><b>{c.est[k]}</b></div>)}{liga && <div className="attr"><span>Academia</span><Barra v={c.academia * 20} /><b>{c.academia}</b></div>}</section>
      {liga && <section className="bloco"><h3>Conquistas nesta carreira</h3>{tacas.map(([k, n], i) => <div className="linha" key={i}><LogoLiga lg={k} t={30} /><b>{n}</b></div>)}{!tacas.length && <p className="suave">Nenhuma taça desde 2027.</p>}</section>}</>}
    {ab === 'time' && <TimeDe id={id} />}
    {ab === 'elenco' && <section className="bloco sem">{l.map((p) => <LinhaJogador key={p.id} p={p} />)}</section>}
    {ab === 'base' && liga && <BaseDe id={id} />}
    {ab === 'jogos' && <JogosDe id={id} />}
    {ab === 'patro' && <section className="bloco"><div className="linha entre"><h3>Parceiros</h3><span className="sel">Faixa {NIVEL_NOMES[categoriaClube(c)].toLowerCase()}</span></div>{SLOTS.map((s) => c.patro.find((p) => p.slot === s)).filter((p) => !!p).map((p) => { const x = <><LogoMarca nome={p.nome} cor={p.cor} /><span className="cresce"><small>{SLOT_NOMES[p.slot]}</small><b className="corta">{p.nome}</b></span><span style={{ textAlign: 'right' }}><b>{won(p.anual)}</b><small style={{ display: 'block' }}>até {p.ate}</small></span></>; return p.marca ? <LinhaPag key={p.slot} pag="marca" arg={p.marca}>{x}</LinhaPag> : <div className="linha" key={p.slot}>{x}</div>; })}</section>}
    {ab === 'com' && <section className="bloco">{c.comissao.map((s) => <LinhaPag key={s.role} pag="pessoa" arg={`${id}:${s.role}`}><span style={{ width: 48, flex: 'none' }}><Rosto seed={s.face} nat={s.nat} idade={idadeDe(g, s)} staff clube={id} /></span><span className="cresce"><small>{STAFF_NOMES[s.role]}</small><b className="corta">{s.nome}</b><small className={pesoStaff(c, s.role).bom ? 'bom' : 'mau'}>{pesoStaff(c, s.role).txt}</small></span><Forca v={s.nivel} /></LinhaPag>)}</section>}</div></>;
}
/** Como o clube deve ir a campo no próximo jogo, com desfalques e estilo. */
function TimeDe({ id }: { id: string }) {
  const g = useG(); const meu = id === g.carreira.clube; const px = todosJogos(g).filter((f) => f.lg !== 'jr' && !f.ok && (f.h === id || f.a === id)).map((f) => ({ f, d: dataJogo(g, f) ?? '9' })).sort((a, b) => (a.d < b.d ? -1 : 1))[0]?.f ?? null; const t = timePrevisto(g, id, px), k = t.tat!; const fora = elenco(g, id).filter((p) => !disponivel(p)).sort((a, b) => ovr(b) - ovr(a));
  return <>{px && <section className="bloco"><small>Próximo jogo · {rotuloJogo(px.lg, px.rod)}</small><LinhaJogo id={px.id} h={px.h} a={px.a} m="x" /></section>}<section className="bloco"><div className="linha entre"><h3>{meu ? 'Sua escalação' : 'Escalação provável'}</h3><b>{t.form}</b></div><CampoTime t={t} />{!meu && <small>É o que o técnico usaria hoje. Lesões, suspensões e cansaço ainda podem mudar o time.</small>}</section>
    <section className="bloco"><h3>Jeito de jogar</h3>{([['Mentalidade', N.ment[k.ment - 1]], ['Pressão', N.press[k.press - 1]], ['Linha de defesa', N.linha[k.linha - 1]], ['Ritmo', N.ritmo[k.ritmo - 1]], ['Largura', N.larg[k.larg - 1]]] as const).map(([n, v]) => <div className="linha entre" key={n}><span>{n}</span><b>{v}</b></div>)}{k.pen && t.P(k.pen) && <div className="linha entre"><span>Cobra pênaltis</span><b>{t.P(k.pen)!.nome}</b></div>}</section>
    {fora.length > 0 && <section className="bloco sem"><h3 style={{ padding: 12 }}>Desfalques</h3>{fora.map((p) => <LinhaJogador key={p.id} p={p} />)}</section>}</>;
}
/** Sub-18 de qualquer clube das ligas: garotos, campanha e grupo. */
function BaseDe({ id }: { id: string }) {
  const g = useG(); const j = g.jovem, meu = id === g.carreira.clube; const l = (meu ? garotos(g, id) : Object.values(timeJovem(g, id).P)).sort((a, b) => ovr(b) - ovr(a)); const js = (j?.jogos ?? []).filter((f) => f.ok && (f.h === id || f.a === id)); const r = js.reduce((s, f) => { const x = f.h === id ? f.hs - f.as : f.as - f.hs; s[x > 0 ? 0 : x ? 2 : 1]++; return s; }, [0, 0, 0]); const grp = j ? ['S', 'I1', 'I2', 'A', 'B', 'C'].find((k) => j.grupos[k]?.includes(id)) : undefined; const px = j?.jogos.find((f) => !f.ok && (f.h === id || f.a === id));
  return <>{j && <section className="bloco"><h3>Sub-18 em {j.ano}</h3>{grp && <p>{GRUPO_NOMES[grp]}: <b>{tabelaJovem(j, grp).findIndex((x) => x.id === id) + 1}º lugar</b></p>}<div className="grade3"><div><small>Vitórias</small><div className="valor">{r[0]}</div></div><div><small>Empates</small><div className="valor">{r[1]}</div></div><div><small>Derrotas</small><div className="valor">{r[2]}</div></div></div>{js.slice(-3).reverse().map((f) => <LinhaJogo key={f.id} id={f.id} h={f.h} a={f.a} m={`${f.hs} – ${f.as}`} />)}{px && <><small>Próximo: {rotuloJogo('jr', px.rod)}</small><LinhaJogo id={px.id} h={px.h} a={px.a} m="x" /></>}</section>}
    <section className="bloco sem"><h3 style={{ padding: 12 }}>{l.length} garotos</h3>{l.map((p) => { const gols = meu ? p.st.g : j?.gols[p.id]?.g ?? 0; return <LinhaJogador key={p.id} p={p} dir={<span style={{ textAlign: 'right' }}><small>Potencial</small><b style={{ display: 'block' }}>{potencialVisto(g, p)}</b>{gols > 0 && <small>{gols} gol{gols > 1 ? 's' : ''}</small>}</span>} />; })}</section></>;
}
function JogosDe({ id }: { id: string }) {
  const g = useG(); const l = todosJogos(g).filter((f) => f.lg !== 'jr' && (f.h === id || f.a === id)).map((f) => ({ f, d: dataJogo(g, f) ?? '' })).sort((a, b) => (a.d < b.d ? -1 : 1)); const px = l.filter((x) => !x.f.ok).slice(0, 5), ok = l.filter((x) => x.f.ok).reverse(); const R = ({ x }: { x: (typeof l)[0] }) => <div><small>{x.d && dataBr(x.d)} · {rotuloJogo(x.f.lg, x.f.rod)}</small><LinhaJogo id={x.f.id} h={x.f.h} a={x.f.a} m={x.f.ok ? `${x.f.hs} – ${x.f.as}` : 'x'} s={x.f.pens ? `pên. ${x.f.pens[0]}–${x.f.pens[1]}` : undefined} /></div>;
  return <>{px.length > 0 && <section className="bloco"><h3>Próximos jogos</h3>{px.map((x) => <div key={x.f.id}>{R({ x })}</div>)}</section>}<section className="bloco"><h3>Resultados</h3>{ok.map((x) => <div key={x.f.id}>{R({ x })}</div>)}{!ok.length && <p className="suave">Nenhum jogo disputado neste ano.</p>}</section></>;
}
