import { useMemo, useState } from 'react';
import { Abas, Btn, Rosto, Topo } from '../components/index';
import { NACOES } from '../../data/nations';
import { CLUBES } from '../../data/clubs';
export function Galeria({ sair }: { sair: (() => void) | true }) {
  const [nat, setNat] = useState('KOR'); const [t, setT] = useState<'jog' | 'com'>('jog'); const [pg, setPg] = useState(1); const l = useMemo(() => Array.from({ length: 24 }, (_, i) => ((pg * 1000 + i) * 2654435761) >>> 0), [pg]); const cs = Object.keys(CLUBES);
  return <><Topo t="Galeria de rostos" s="Cada jogador tem um rosto próprio, que envelhece" sair={sair} /><div className="corpo"><Abas l={[['jog', 'Jogadores'], ['com', 'Comissão técnica']]} v={t} on={setT} /><label className="campo-f">País<select value={nat} onChange={(e) => setNat(e.target.value)}>{Object.values(NACOES).map((n) => <option key={n.id} value={n.id}>{n.nome}</option>)}</select></label><div className="rostos">{l.map((s, i) => <Rosto key={s} seed={s} nat={nat} idade={t === 'jog' ? 18 + ((i * 5) % 19) : 36 + ((i * 7) % 28)} staff={t === 'com'} clube={cs[(i + pg) % 29]} />)}</div><Btn cheio onClick={() => setPg(pg + 1)}>Mostrar outros 24</Btn></div></>;
}
