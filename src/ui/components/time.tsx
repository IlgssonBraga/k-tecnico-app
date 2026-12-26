import { useState } from 'react';
import type { Fixture, Game, Player, Tactics } from '../../core/types';
import { useG, useGame } from '../../store/game';
import { FORMACOES } from '../../data/formations';
import { ovr, ovrEm } from '../../core/players';
import { nomeCurto } from '../../data/nations';
import { elenco, escalar } from '../../core/lineup';
import { espiarMenor } from '../../core/clube';
import { taticaPrevista } from '../../core/plano';
import { capitaoDe } from '../../core/vestiario';
import { acharJogador } from '../../core/jovem';
import { corForca, Forca, Pos, RostoJ } from './base';
import { curtoClube } from '../../core/names';
import { dec } from '../../core/fmt';

export interface TimeVisto { form: string; xi: string[]; banco: string[]; tat?: Tactics; P: (id: string) => Player | undefined; notas?: Record<string, number>; cap?: string }
/** Time em campo, só para ver. Tocar em alguém abre a ficha (menos durante a partida). */
export function CampoTime({ t, parado }: { t: TimeVisto; parado?: boolean }) {
  const g = useG(); const abrir = useGame((s) => s.abrir); const sl = FORMACOES[t.form] ?? FORMACOES['4-2-3-1']; const ir = (p?: Player) => { if (p && !parado) abrir('jogador', p.id); };
  return <><div className="campo mini"><div className="area" style={{ top: '3%' }} /><div className="area" style={{ bottom: '3%' }} />{sl.map((s, i) => { const p = t.P(t.xi[i]); const n = p ? t.notas?.[p.id] : undefined; return <button key={i} className="peca" disabled={parado} onClick={() => ir(p)} aria-label={`${s.pos}: ${p?.nome ?? 'vago'}`} style={{ left: `${s.y * 100}%`, top: `${(1 - (i === 0 ? 0.075 : s.x * 0.85 + 0.1)) * 100}%` }}>{p ? <><RostoJ p={p} ano={g.ano} />{n !== undefined ? <b className="forca" style={{ background: corForca(n * 10 + 2) }}>{dec(n)}</b> : <Forca v={Math.round(ovrEm(p, s.pos))} />}<span className="cn">{p.num}</span>{t.cap === p.id && <span className="faixa-c" aria-label="Capitão">C</span>}<b>{nomeCurto(p.nome, p.nat)}</b></> : <><span className="rosto" /><b>{s.pos}</b></>}</button>; })}</div>
    {t.banco.length > 0 && <div className="banco">{t.banco.map((x) => t.P(x)).filter((p) => !!p).map((p) => <button key={p.id} disabled={parado} onClick={() => ir(p)}><Forca v={ovr(p)} /><span className="cresce"><b className="corta">{p.num} {nomeCurto(p.nome, p.nat)}</b><Pos p={p.pos} />{t.notas?.[p.id] !== undefined && <small> nota {dec(t.notas[p.id])}</small>}</span></button>)}</div>}</>;
}
/** Escalação provável de qualquer clube; a do usuário é a que ele montou. */
export function timePrevisto(g: Game, id: string, f?: Fixture | null): TimeVisto {
  const c = g.clubes[id]; if (id === g.carreira.clube) return { ...c.tat, tat: c.tat, P: (x) => g.jogadores[x], cap: capitaoDe(g, id, c.tat.xi)?.id }; if (c && elenco(g, id).length >= 11) { const t = taticaPrevista(g, id, f ? (f.h === id ? f.a : f.h) : null, f); return { ...t, tat: t, P: (x) => g.jogadores[x], cap: capitaoDe(g, id, t.xi)?.id }; }
  const m = espiarMenor(g, id), t = escalar(g, m.l, m.c.tat), P = new Map(m.l.map((p) => [p.id, p])); return { ...t, tat: t, P: (x) => P.get(x) };
}
/** As duas escalações de um jogo, uma por vez. */
export function Escalacoes({ ids, times, parado, ini = 0 }: { ids: [string, string]; times: [TimeVisto, TimeVisto]; parado?: boolean; ini?: 0 | 1 }) {
  const [v, setV] = useState<0 | 1>(ini); const t = times[v];
  return <><div className="faixa2">{([0, 1] as const).map((k) => <button key={k} className="escolha" aria-pressed={v === k} onClick={() => setV(k)}><b className="corta">{curtoClube(ids[k])}</b></button>)}</div><b>{t.form}</b><CampoTime t={t} parado={parado} /></>;
}
export const timeGuardado = (g: Game, f: Fixture, k: 0 | 1): TimeVisto => ({ ...f.esc![k], P: (x) => acharJogador(g, x) });
