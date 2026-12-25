import { useState } from 'react';
import { ajustarVol, tocar, volumes, type VolSom } from '../../audio/sons';
import { Btn } from './base';

const L: [keyof VolSom, string, string][] = [['jogo', 'Lances da partida', 'Apito, gol, cartões, VAR, lesão e substituição'], ['torcida', 'Torcida', 'Murmúrio, palmas e reação nos momentos críticos'], ['menu', 'Menus', 'Toques curtos nos botões']];
const ANTES: VolSom = { jogo: 0.8, torcida: 0.7, menu: 0.4 };
/** Três volumes independentes, guardados no aparelho. */
export function AjusteSom() {
  const [v, setV] = useState(volumes()); const set = (p: Partial<VolSom>) => { ajustarVol(p); setV(volumes()); }; const tudo = v.jogo + v.torcida + v.menu > 0;
  return <><Btn cheio tipo="sec" onClick={() => set(tudo ? { jogo: 0, torcida: 0, menu: 0 } : ANTES)}>{tudo ? 'Silenciar tudo' : 'Ligar os sons'}</Btn>{L.map(([k, n, d]) => <label className="campo-f" key={k}><span className="linha entre">{n}<b>{v[k] ? `${Math.round(v[k] * 100)}%` : 'Desligado'}</b></span><input type="range" min={0} max={100} step={5} value={Math.round(v[k] * 100)} onChange={(e) => set({ [k]: +e.target.value / 100 })} onPointerUp={() => tocar(k === 'jogo' ? 'apito' : k === 'torcida' ? 'uuh' : 'certo')} /><small>{d}</small></label>)}</>;
}
