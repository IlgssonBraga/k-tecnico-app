import type { ReactNode } from 'react';
import { Escudo } from './base';
import { useGame, voltarTela } from '../../store/game';
import { CLUBES } from '../../data/clubs';
import { curtoClube } from '../../core/names';
export * from './base';
export const SetaVoltar = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8" /></svg>;
/** Cabeçalho de toda tela. Sempre tem Voltar; `sair` troca o destino. */
export function Topo({ t, s, sair, escudo, dir }: { t: string; s?: string; sair?: (() => void) | true; escudo?: string | null; dir?: ReactNode }) { return <header className="topo"><button className="volta" aria-label="Voltar" onClick={typeof sair === 'function' ? sair : voltarTela}><SetaVoltar /></button>{escudo && <EscudoLink id={escudo} t={46} />}<div><h1>{t}</h1>{s && <p>{s}</p>}</div>{dir}</header>; }

const semLink = (id: string | null | undefined) => !id || !CLUBES[id];
/** Abre a ficha do clube, a não ser que ela já esteja na tela. */
export function abrirClube(id: string) { const s = useGame.getState(); if (s.tela !== 'jogo' || (s.rota.pag === 'verclube' && s.rota.arg === id)) return; s.abrir('verclube', id); }
export function EscudoLink({ id, t }: { id: string; t: number }) { const ok = useGame((s) => s.tela === 'jogo') && !semLink(id); return ok ? <button className="esc-link" aria-label={`Ver ${curtoClube(id)}`} onClick={() => abrirClube(id)}><Escudo id={id} t={t} /></button> : <Escudo id={id} t={t} />; }
/** Linha que leva à ficha de um clube. */
export function LinhaClube({ id, children }: { id: string; children: ReactNode }) { return semLink(id) ? <div className="linha">{children}</div> : <button className="linha toca" onClick={() => abrirClube(id)}>{children}</button>; }
/** Linha que abre uma página qualquer. */
export function LinhaPag({ pag, arg, children }: { pag: string; arg?: string; children: ReactNode }) { const abrir = useGame((s) => s.abrir); return <button className="linha toca" onClick={() => abrir(pag, arg)}>{children}</button>; }
