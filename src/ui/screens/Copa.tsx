import { useState } from 'react';
import { useG } from '../../store/game';
import { Abas, Escudo, LinhaClube, LogoLiga } from '../components/index';
import { FASES_COPA, NOME_COPA, REGRAS } from '../../data/rules';
import { climaDe, dataBr, datasCopa } from '../../core/calendar';
import { jogosFase, nomeEdicao, situacaoCopa } from '../../core/copa';
import { nomeClube, curtoClube } from '../../core/names';
import { won } from '../../core/fmt';
import { LinhaJogo } from './Inicio';

/** Data da fase no calendário do jogo ou, para o ano seguinte, a data prevista. */
export function dataFase(g: ReturnType<typeof useG>, rod: number) { const c = g.copa!; const ano = rod >= 6 ? c.ano + 1 : c.ano; return (ano === g.ano ? g.turnos.find((t) => t.copa === rod)?.data : undefined) ?? datasCopa(ano).find(([f]) => f === rod)![1]; }
export function Copa() {
  const g = useG(); const c = g.copa; const [ab, setAb] = useState<'jogos' | 'regras' | 'hist'>('jogos'); const fases = c ? [...new Set(c.jogos.map((f) => f.rod))].sort((a, b) => a - b) : []; const atual = fases.find((r) => jogosFase(c, r).some((f) => !f.ok)) ?? fases[fases.length - 1]; const [sel, setSel] = useState<number | null>(null); const rod = sel && fases.includes(sel) ? sel : atual; const eu = g.carreira.clube; const s = eu ? situacaoCopa(c, eu) : null;
  return <><div className="linha"><LogoLiga lg="copa" t={52} /><div className="cresce"><h2>{NOME_COPA}</h2><small>{c ? `Edição ${nomeEdicao(c.ano)}` : 'Começa em junho'}</small></div></div><Abas l={[['jogos', 'Jogos'], ['regras', 'Regulamento'], ['hist', 'Campeões']]} v={ab} on={setAb} />
    {ab === 'jogos' && (c ? <>{eu && <p className={s?.vivo || s?.campeao ? 'bom' : 'suave'}><b>{!s ? 'Seu time não está nesta edição.' : s.campeao ? 'Seu time é o campeão!' : s.vivo ? `Seu time está vivo: ${FASES_COPA[s.rod].toLowerCase()}.` : `Seu time caiu na fase: ${FASES_COPA[s.rod].toLowerCase()}.`}</b></p>}
      <div className="pilulas" role="group" aria-label="Fase">{fases.map((r) => <button key={r} aria-pressed={r === rod} onClick={() => setSel(r)}>{FASES_COPA[r].replace(' de final', '')}</button>)}</div>
      {rod && <section className="bloco"><div><h3>{FASES_COPA[rod]}</h3><small>{dataBr(dataFase(g, rod))} de {dataFase(g, rod).slice(0, 4)} · jogo único{rod >= REGRAS.copa.varDesde ? ' · com VAR' : ''}</small></div>{jogosFase(c, rod).map((f) => <LinhaJogo key={f.id} id={f.id} h={f.h} a={f.a} m={f.ok ? `${f.hs} – ${f.as}` : climaDe(f, dataFase(g, rod)).hora} s={f.pens ? `pên. ${f.pens[0]}–${f.pens[1]}` : undefined} />)}{rod > 1 && jogosFase(c, rod).some((f) => f.h.startsWith('V:') || f.a.startsWith('V:')) && <small>“Venc. jogo” é quem ganhar aquele jogo da fase anterior, na ordem da lista.</small>}</section>}
      {rod === 5 && !fases.includes(6) && <small>As quartas até a final são sorteadas depois das oitavas e jogadas em maio e junho do ano seguinte.</small>}</> : <p>A chave da próxima edição sai em junho.</p>)}
    {ab === 'regras' && <section className="bloco"><h3>Como funciona</h3><p>Todos os jogos são únicos. Empate leva à prorrogação e, se preciso, aos pênaltis.</p><p>A K5 joga a preliminar em junho. K3 e K4 entram na 1ª fase, a Liga 2 na 2ª e a Liga 1 na 3ª, em julho. Os {REGRAS.copa.diretas} primeiros da Liga 1 anterior entram só nas oitavas, em agosto.</p><p>Quartas, semifinal e final ficam para maio e junho do ano seguinte.</p><p>O VAR só trabalha das quartas em diante. O campeão recebe {won(REGRAS.copa.premio.campeao)}.</p></section>}
    {ab === 'hist' && (g.copaHist?.length ? <section className="bloco">{g.copaHist.map((h) => <LinhaClube id={h.camp} key={h.ano}><Escudo id={h.camp} t={36} /><span className="cresce"><b className="corta">{nomeClube(h.camp)}</b><small>{nomeEdicao(h.ano)} · vice: {curtoClube(h.vice)}</small></span></LinhaClube>)}</section> : <p>A primeira final desta carreira é em junho.</p>)}</>;
}
