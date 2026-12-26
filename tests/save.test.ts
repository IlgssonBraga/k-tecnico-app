import { expect, it } from 'vitest';
import { duracao, quandoFoi } from '../src/core/fmt';
it('escreve o tempo jogado e o último acesso', () => {
  expect([0, 59, 60, 3599, 3600, 11100].map(duracao)).toEqual(['menos de 1 min', 'menos de 1 min', '1 min', '59 min', '1 h 00 min', '3 h 05 min']);
  const agora = new Date(2027, 2, 1, 0, 10).getTime(); expect(quandoFoi(new Date(2027, 2, 1, 0, 5).getTime(), agora)).toBe('hoje às 00:05'); expect(quandoFoi(new Date(2027, 1, 28, 23, 50).getTime(), agora)).toBe('ontem às 23:50'); expect(quandoFoi(new Date(2026, 11, 5, 9, 3).getTime(), agora)).toBe('05/12/2026 às 09:03');
});
