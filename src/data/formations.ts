import type { Pos } from '../core/types';
export interface Slot { pos: Pos; x: number; y: number } // x: 0 = próprio gol, 1 = gol rival; y: 0 = esquerda
const s = (pos: Pos, x: number, y: number): Slot => ({ pos, x, y });
const G = s('GOL', 0.04, 0.5);
const D4 = [s('LE', 0.24, 0.13), s('ZAG', 0.18, 0.37), s('ZAG', 0.18, 0.63), s('LD', 0.24, 0.87)];
const D3 = [s('ZAG', 0.19, 0.25), s('ZAG', 0.16, 0.5), s('ZAG', 0.19, 0.75)];
export const FORMACOES: Record<string, Slot[]> = {
  '4-4-2': [G, ...D4, s('PE', 0.5, 0.12), s('MC', 0.42, 0.38), s('MC', 0.42, 0.62), s('PD', 0.5, 0.88), s('ATA', 0.72, 0.38), s('ATA', 0.72, 0.62)],
  '4-3-3': [G, ...D4, s('VOL', 0.34, 0.5), s('MC', 0.46, 0.3), s('MC', 0.46, 0.7), s('PE', 0.68, 0.14), s('ATA', 0.75, 0.5), s('PD', 0.68, 0.86)],
  '4-2-3-1': [G, ...D4, s('VOL', 0.35, 0.37), s('VOL', 0.35, 0.63), s('PE', 0.6, 0.14), s('MEI', 0.57, 0.5), s('PD', 0.6, 0.86), s('ATA', 0.76, 0.5)],
  '4-1-4-1': [G, ...D4, s('VOL', 0.32, 0.5), s('PE', 0.55, 0.12), s('MC', 0.48, 0.37), s('MC', 0.48, 0.63), s('PD', 0.55, 0.88), s('ATA', 0.74, 0.5)],
  '4-3-1-2': [G, ...D4, s('VOL', 0.34, 0.5), s('MC', 0.43, 0.26), s('MC', 0.43, 0.74), s('MEI', 0.58, 0.5), s('ATA', 0.74, 0.36), s('ATA', 0.74, 0.64)],
  '3-5-2': [G, ...D3, s('LE', 0.44, 0.09), s('VOL', 0.35, 0.5), s('MC', 0.46, 0.33), s('MC', 0.46, 0.67), s('LD', 0.44, 0.91), s('ATA', 0.73, 0.38), s('ATA', 0.73, 0.62)],
  '3-4-3': [G, ...D3, s('LE', 0.43, 0.1), s('MC', 0.4, 0.38), s('MC', 0.4, 0.62), s('LD', 0.43, 0.9), s('PE', 0.67, 0.2), s('ATA', 0.75, 0.5), s('PD', 0.67, 0.8)],
  '5-3-2': [G, s('LE', 0.27, 0.09), s('ZAG', 0.18, 0.29), s('ZAG', 0.16, 0.5), s('ZAG', 0.18, 0.71), s('LD', 0.27, 0.91), s('VOL', 0.36, 0.5), s('MC', 0.43, 0.3), s('MC', 0.43, 0.7), s('ATA', 0.7, 0.38), s('ATA', 0.7, 0.62)],
};
export const NOMES_FORM = Object.keys(FORMACOES);

/** Função por posição: [defensiva, equilibrada, ofensiva]. */
export const FUNCOES: Record<Pos, [string, string, string]> = {
  GOL: ['Fica na linha', 'Equilibrado', 'Goleiro-líbero'],
  ZAG: ['Rebatedor', 'Equilibrado', 'Sai jogando'],
  LD: ['Só defende', 'Equilibrado', 'Ala que sobe'], LE: ['Só defende', 'Equilibrado', 'Ala que sobe'],
  VOL: ['Cão de guarda', 'Equilibrado', 'Primeiro passe'],
  MC: ['Marcador', 'Equilibrado', 'Chega na área'],
  MEI: ['Recua e arma', 'Equilibrado', 'Segundo atacante'],
  PD: ['Recompõe', 'Equilibrado', 'Corta para dentro'], PE: ['Recompõe', 'Equilibrado', 'Corta para dentro'],
  ATA: ['Falso 9', 'Equilibrado', 'Homem-gol'],
};
/** Quanto um jogador rende fora da posição de origem (1 = natural). */
const PROX: Partial<Record<Pos, Partial<Record<Pos, number>>>> = {
  ZAG: { VOL: 0.88, LD: 0.86, LE: 0.86 }, LD: { LE: 0.9, ZAG: 0.88, PD: 0.88, VOL: 0.84 }, LE: { LD: 0.9, ZAG: 0.88, PE: 0.88, VOL: 0.84 },
  VOL: { MC: 0.95, ZAG: 0.9, MEI: 0.84 }, MC: { VOL: 0.95, MEI: 0.94, PD: 0.85, PE: 0.85 }, MEI: { MC: 0.93, PD: 0.92, PE: 0.92, ATA: 0.9 },
  PD: { PE: 0.96, MEI: 0.9, ATA: 0.9, LD: 0.84 }, PE: { PD: 0.96, MEI: 0.9, ATA: 0.9, LE: 0.84 }, ATA: { PD: 0.88, PE: 0.88, MEI: 0.88 },
};
export const adaptacao = (de: Pos, em: Pos) => (de === em ? 1 : de === 'GOL' || em === 'GOL' ? 0.35 : PROX[de]?.[em] ?? 0.76);
