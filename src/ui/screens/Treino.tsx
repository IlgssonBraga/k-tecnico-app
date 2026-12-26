import { useState } from 'react';
import type { AttrKey } from '../../core/types';
import { useG, useGame } from '../../store/game';
import { Barra, Btn, Folha, LinhaPag, Pos, RostoJ, Topo } from '../components/index';
import { CARGA, CARGAS, diasAte, FOCO_TREINO, FOCOS_TREINO, MAX_INDIV, treinoDe, treinoValendo } from '../../core/treino';
import { ATTR_NOMES, PESOS } from '../../core/players';
import { elenco } from '../../core/lineup';
import { nivelStaff } from '../../core/comissao';

export function TreinoPag() {
  const g = useG(); const { act } = useGame(); const id = g.carreira.clube; const [f, setF] = useState<'' | 'quem' | string>(''); if (!id) return <><Topo t="Treino" /><div className="corpo"><p>Assuma um clube para usar esta área.</p></div></>;
  const c = g.clubes[id], t = treinoDe(c), v = treinoValendo(g, id), el = elenco(g, id); const med = Math.round(el.reduce((s, p) => s + p.cond, 0) / Math.max(1, el.length)); const dias = diasAte(g, id); const manual = (p: Partial<typeof t>) => act(() => { Object.assign(t, { carga: v.carga, foco: v.foco, auto: false }, p); }); const q = f && f !== 'quem' ? g.jogadores[f] : null;
  return <><Topo t="Treino da semana" s={`${dias} dias entre este jogo e o próximo`} escudo={id} /><div className="corpo">
    <section className="bloco"><label className="linha"><input type="checkbox" checked={t.auto} onChange={(e) => (e.target.checked ? act(() => { t.auto = true; }) : manual({}))} style={{ width: 22, height: 22 }} /><span className="cresce"><b>Deixar com o auxiliar</b><small style={{ display: 'block' }}>Ele escolhe carga e foco pela agenda e pelo cansaço.</small></span></label><div className="linha entre"><small>Fôlego médio do elenco</small><b>{med}%</b></div><Barra v={med} />{t.pronto && <small>Preparo para o jogo de agora: <b>{FOCO_TREINO[t.pronto].nome}</b>. O treino abaixo começa depois dele.</small>}</section>
    <section className="bloco"><h3>Carga</h3><div className="grade3">{CARGAS.map((k) => <button key={k} className="escolha" aria-pressed={v.carga === k} onClick={() => manual({ carga: k })}><b>{CARGA[k].nome}</b></button>)}</div><small>{CARGA[v.carga].txt}</small>{v.carga === 'forte' && nivelStaff(c, 'prep') < 45 && <small className="mau">Seu preparador físico é fraco: o risco de lesão é maior.</small>}</section>
    <section className="bloco"><h3>Foco</h3><div className="grade2">{FOCOS_TREINO.map((k) => <button key={k} className="escolha" aria-pressed={v.foco === k} style={{ display: 'grid', gap: 2, alignContent: 'start' }} onClick={() => manual({ foco: k })}><b>{FOCO_TREINO[k].nome}</b><small>{FOCO_TREINO[k].txt}</small></button>)}</div></section>
    <section className="bloco"><div className="linha entre"><h3>Treino individual</h3><small>{t.indiv.length} de {MAX_INDIV}</small></div><small>Cada um puxa um atributo escolhido por você. Vale também com o auxiliar no comando.</small>
      {t.indiv.map(([x, k]) => { const p = g.jogadores[x]; return p && <div className="linha" key={x}><div className="cresce"><LinhaPag pag="jogador" arg={x}><span style={{ width: 40, flex: 'none' }}><RostoJ p={p} ano={g.ano} /></span><span className="cresce"><b className="corta">{p.nome}</b><small>{ATTR_NOMES[k]}: {p.at[k]}</small></span></LinhaPag></div><Btn tipo="sec" onClick={() => act(() => { t.indiv = t.indiv.filter((i) => i[0] !== x); })}>Tirar</Btn></div>; })}
      {t.indiv.length < MAX_INDIV && <Btn tipo="sec" onClick={() => setF('quem')}>Escolher jogador</Btn>}</section>
    {f === 'quem' && <Folha titulo="Quem vai treinar à parte?" fechar={() => setF('')}><div className="banco">{el.filter((p) => !t.indiv.some((i) => i[0] === p.id)).sort((a, b) => a.ano < b.ano ? 1 : -1).map((p) => <button key={p.id} onClick={() => setF(p.id)}><RostoJ p={p} ano={g.ano} /><span className="cresce"><b className="corta">{p.nome}</b><Pos p={p.pos} /></span></button>)}</div></Folha>}
    {q && <Folha titulo={`O que ${q.nome} deve treinar?`} fechar={() => setF('')}><small>Em negrito, o que mais conta para a posição dele.</small><div className="grade2">{(Object.keys(ATTR_NOMES) as AttrKey[]).filter((k) => k !== 'agr' && (k === 'gol') <= (q.pos === 'GOL')).map((k) => <button key={k} className="escolha" onClick={() => { act(() => { t.indiv = [...t.indiv.filter((i) => i[0] !== q.id), [q.id, k] as [string, AttrKey]].slice(0, MAX_INDIV); }); setF(''); }}><span className="cresce" style={{ fontWeight: PESOS[q.pos][k] ? 800 : 400 }}>{ATTR_NOMES[k]}</span><b>{q.at[k]}</b></button>)}</div></Folha>}
  </div></>;
}
