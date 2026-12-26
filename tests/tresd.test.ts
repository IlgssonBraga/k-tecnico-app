import { describe, expect, it } from 'vitest';
import { distCor, KITS, kitsDe, kitsDoJogo } from '../src/data/kits';
import { CLUBES, K1, K2 } from '../src/data/clubs';
import { nomesMod } from '../src/core/names';
import { DUR, posar, type Acao, type Estado } from '../src/match/pose';
import { faceSvg, tracos } from '../src/art/face';

describe('uniformes', () => {
  it('os 29 clubes têm casa e fora, com fora claro como a liga pede', () => { for (const c of [...K1, ...K2]) { const [, f] = KITS[c.id]; const v = [1, 3, 5].map((i) => parseInt(f.c.slice(i, i + 2), 16) / 255); const mx = Math.max(...v), mn = Math.min(...v); expect(mx, c.id).toBeGreaterThanOrEqual(0.85); expect((mx - mn) / mx, c.id).toBeLessThanOrEqual(0.12); } });
  it('em nenhum jogo as camisas, os goleiros ou o árbitro se confundem', () => { const ids = Object.keys(CLUBES); for (const h of ids) for (const a of ids) { if (h === a) continue; const k = kitsDoJogo(h, a); const [m, v] = k.times; expect(distCor(m.linha.c, v.linha.c), `${h} x ${a}`).toBeGreaterThan(100); for (const g of [m.gk, v.gk]) for (const l of [m.linha, v.linha]) expect(distCor(g.c, l.c), `goleiro ${h} x ${a}`).toBeGreaterThan(75); expect(m.gk.c).not.toBe(v.gk.c); } });
  it('cor de mod vale mais do que a tabela', () => { nomesMod.ulsan = { cores: ['#ffffff', '#00aa00', '#000000'] }; expect(kitsDe('ulsan')[0].c).toBe('#ffffff'); expect(distCor(kitsDoJogo('ulsan', 'seul').times[0].linha.c, kitsDoJogo('ulsan', 'seul').times[1].linha.c)).toBeGreaterThan(120); delete nomesMod.ulsan; });
});
describe('bonecos', () => {
  it('toda ação tem pose válida do começo ao fim, com o corpo acima do chão', () => {
    const e: Estado = { fase: 1, vel: 0, gk: false, perna: 1, tempo: 0, acao: null, t: 0, lado: 1, alto: 0.5, variante: 0, bola: false, cansado: false };
    for (const acao of [null, ...Object.keys(DUR)] as (Acao | null)[]) for (const vel of [0, 1, 4, 8]) for (const gk of [false, true]) for (const lado of [-1, 1]) for (let variante = 0; variante < 3; variante++) for (let u = 0; u <= 1; u += 0.05) { const p = posar({ ...e, acao, vel, gk, lado, variante, t: u * (acao ? DUR[acao] : 1), tempo: u * 5, fase: u * 9 }); for (const [k, v] of Object.entries(p)) expect(Number.isFinite(v), `${acao} ${k}`).toBe(true); expect(p.hip).toBeGreaterThan(0.1); expect(p.y).toBeGreaterThanOrEqual(0); }
  });
  it('pele e cabelo são os mesmos do rosto da ficha', () => { for (let s = 1; s < 400; s++) for (const nat of ['KOR', 'BRA', 'NGA']) { const t = tracos(s, nat, 24), svg = faceSvg({ seed: s, nat, idade: 24, tipo: 'jogador', camisa: ['#123456', '#ffffff'] }); expect(svg).toContain(t.pele); if (t.estilo !== 'careca') expect(svg, `${s} ${nat}`).toContain(t.cabelo); } });
});
