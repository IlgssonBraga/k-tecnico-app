/** Gerador determinístico (mulberry32). O estado é um único número, fácil de salvar. */
export class Rng {
  constructor(public s: number) { this.s = s >>> 0; }
  next(): number {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a: number, b: number) { return a + this.next() * (b - a); }
  int(a: number, b: number) { return Math.floor(this.range(a, b + 1)); }
  chance(p: number) { return this.next() < p; }
  pick<T>(l: readonly T[]): T { return l[Math.floor(this.next() * l.length)]; }
  gauss(m = 0, d = 1) {
    const u = 1 - this.next(), v = this.next();
    return m + d * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  weighted<T>(l: readonly (readonly [T, number])[]): T {
    let tot = 0; for (const x of l) tot += x[1];
    let r = this.next() * tot;
    for (const x of l) { r -= x[1]; if (r <= 0) return x[0]; }
    return l[l.length - 1][0];
  }
  shuffle<T>(l: T[]): T[] {
    for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
    return l;
  }
  poisson(lam: number) { const L = Math.exp(-lam); let k = 0, p = 1; do { k++; p *= this.next(); } while (p > L); return k - 1; }
}
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
