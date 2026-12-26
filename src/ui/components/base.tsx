import { memo, useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react';
import type { Player } from '../../core/types';
import { faceSvg, lum, mix } from '../../art/face';
import { crestSvg, flagSvg, leagueSvg, type Torneio } from '../../art/crest';
import { CLUBES } from '../../data/clubs';
import { NACOES } from '../../data/nations';
import { coresClube, curtoClube, siglaClube } from '../../core/names';
import { useMods } from '../../store/mods';
import { ovr } from '../../core/players';

const Svg = memo(({ s, c, rot }: { s: string; c: string; rot?: string }) => <span className={c} role="img" aria-label={rot} dangerouslySetInnerHTML={{ __html: s }} />);
export const Rosto = memo(function Rosto({ seed, nat, idade, staff, clube, id }: { seed: number; nat: string; idade: number; staff?: boolean; clube?: string | null; id?: string }) {
  const img = useMods((s) => (id ? s.imgs['jogador_' + id] : undefined)); useMods((s) => s.clubes); const c = clube ? coresClube(clube) : (['#5a6b7d', '#ffffff', '#ffffff'] as const); const c1 = c[0], c2 = c[1];
  const s = useMemo(() => faceSvg({ seed, nat, idade, tipo: staff ? 'staff' : 'jogador', camisa: [c1, c2] }), [seed, nat, idade, staff, c1, c2]);
  return img ? <img className="rosto foto" src={img} alt="" /> : <Svg s={s} c="rosto" />;
});
export function RostoJ({ p, ano }: { p: Player; ano: number }) { return <Rosto seed={p.face} nat={p.nat} idade={ano - p.ano} clube={p.clube} id={p.id} />; }
export const Escudo = memo(function Escudo({ id, t = 40 }: { id: string; t?: number }) {
  const img = useMods((s) => s.imgs[id]); const mod = useMods((s) => s.clubes); const s = useMemo(() => { const d = CLUBES[id]; return d ? crestSvg({ ...d, sigla: siglaClube(id), cores: coresClube(id) }) : ''; }, [id, mod]);
  return <span className="escudo" style={{ width: t, height: t * 1.2 }}>{img ? <img src={img} alt={curtoClube(id)} /> : <Svg s={s} c="cheio" rot={curtoClube(id)} />}</span>;
});
export function LogoLiga({ lg, t = 48 }: { lg: Torneio; t?: number }) { const img = useMods((s) => s.imgs[lg]); return <span className="escudo" style={{ width: t, height: t }}>{img ? <img src={img} alt="" /> : <Svg s={leagueSvg(lg)} c="cheio" rot={{ k1: 'Liga 1', k2: 'Liga 2', copa: 'Copa', jovem: 'Sub-18' }[lg]} />}</span>; }
export const Bandeira = memo(({ nat }: { nat: string }) => { const n = NACOES[nat]; return <Svg s={flagSvg(n.bandeira, n.dir, nat)} c="bandeira" rot={n.nome} />; });
export const contraste = (c: string) => (lum(c) > 0.56 ? '#14182b' : '#ffffff');
export function temaClube(id: string | null): CSSProperties {
  const [c1, c2] = id ? coresClube(id) : ['#0b2a6b', '#e4002b']; const forte = lum(c1) > 0.6 ? mix(c1, '#14182b', 0.55) : c1;
  return { '--c1': c1, '--c2': c2, '--ct': contraste(c1), '--forte': forte, '--papel': mix('#eef2f5', c1, 0.07), '--leve': mix('#ffffff', c1, 0.12) } as CSSProperties;
}
export const corForca = (v: number) => (v >= 78 ? '#0b7a4b' : v >= 70 ? '#3c8f2f' : v >= 62 ? '#b07a00' : v >= 54 ? '#c2571a' : '#a3313d');
export const Forca = ({ v }: { v: number }) => <b className="forca" style={{ background: corForca(v) }}>{v}</b>;
export const Pos = ({ p }: { p: string }) => <span className={`pos p-${p === 'GOL' ? 'g' : ['ZAG', 'LD', 'LE'].includes(p) ? 'd' : ['VOL', 'MC', 'MEI'].includes(p) ? 'm' : 'a'}`}>{p}</span>;
export const Barra = ({ v, cor }: { v: number; cor?: string }) => <span className="barra"><i style={{ width: `${Math.max(2, Math.min(100, v))}%`, background: cor ?? (v > 70 ? '#2b9a57' : v > 45 ? '#d79a10' : '#cf3f45') }} /></span>;
/** Número da camisa. */
export const Camisa = ({ n }: { n: number }) => <span className="camisa" aria-label={`Camisa ${n}`}>{n}</span>;
export function Figurinha({ p, ano, onClick }: { p: Player; ano: number; onClick?: () => void }) {
  return <button className="figurinha" onClick={onClick}><span className="fig-arte"><RostoJ p={p} ano={ano} /><Forca v={ovr(p)} /><span className="fig-pos">{p.pos}</span><Bandeira nat={p.nat} />{p.num > 0 && <Camisa n={p.num} />}</span><span className="fig-nome">{p.nome}</span></button>;
}
export function Btn({ children, onClick, tipo = 'pri', disabled, cheio }: { children: ReactNode; onClick?: () => void; tipo?: 'pri' | 'sec' | 'mau' | 'fant'; disabled?: boolean; cheio?: boolean }) { return <button className={`btn ${tipo}${cheio ? ' cheio' : ''}`} onClick={onClick} disabled={disabled}>{children}</button>; }
export function Abas<T extends string>({ l, v, on }: { l: readonly (readonly [T, string])[]; v: T; on: (t: T) => void }) { return <div className="abas" role="tablist">{l.map(([k, n]) => <button key={k} role="tab" aria-selected={k === v} onClick={() => on(k)}>{n}</button>)}</div>; }
export function Folha({ children, titulo, fechar }: { children: ReactNode; titulo: string; fechar?: () => void }) {
  const ref = useRef<HTMLDivElement>(null); const f = useRef(fechar); f.current = fechar; useEffect(() => { const ant = document.activeElement as HTMLElement | null; ref.current?.focus(); const k = (e: KeyboardEvent) => { if (e.key === 'Escape') f.current?.(); }; addEventListener('keydown', k); return () => { removeEventListener('keydown', k); ant?.focus?.(); }; }, []);
  return <div className="veu" onClick={(e) => { if (e.target === e.currentTarget) fechar?.(); }}><div className="folha" role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1} ref={ref}><header><h2>{titulo}</h2>{fechar && <button className="fechar" onClick={fechar} aria-label="Fechar">✕</button>}</header><div className="folha-corpo">{children}</div></div></div>;
}
export function Nivel({ rot, v, on, nomes }: { rot: string; v: number; on: (v: number) => void; nomes: string[] }) { return <div className="nivel"><span>{rot}<b>{nomes[v - 1]}</b></span><div role="group" aria-label={rot}>{[1, 2, 3, 4, 5].map((i) => <button key={i} aria-label={`${rot}: ${nomes[i - 1]}`} aria-pressed={i === v} className={i <= v ? 'on' : ''} onClick={() => on(i)} />)}</div></div>; }
export const Forma = ({ l }: { l: string[] }) => <span className="forma">{l.slice(-5).map((x, i) => <i key={i} className={'f' + x}>{x}</i>)}</span>;
export const nomeSave = (g: { ano: number; turno: number }) => `k-tecnico-${g.ano}-semana-${g.turno + 1}.json`;
export function baixar(nome: string, txt: string, tipo = 'text/csv') { const u = URL.createObjectURL(new Blob([txt], { type: tipo + ';charset=utf-8' })); const a = document.createElement('a'); a.href = u; a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(u), 2000); }
