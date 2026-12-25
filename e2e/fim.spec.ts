import { expect, test } from '@playwright/test';
import { concluirTurno, novoJogo } from '../src/core/season';
test('importa save, vê o fim da temporada, vira o ano e mede fluidez', async ({ page: p }) => {
  const erros: string[] = []; p.on('pageerror', (e) => erros.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
  const g = novoJogo({ seed: 77, nome: 'Ana Prado', nat: 'BRA', face: 99, ano: 1985, clube: 'seul' }); while (g.fase !== 'fim') concluirTurno(g); const n = test.info().project.name;
  await p.goto('/'); await p.locator('.capa-menu input[type=file]').setInputFiles({ name: 's.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(g)) });
  await expect(p.getByText('Fim da temporada 2027')).toBeVisible(); await p.waitForTimeout(300); await p.screenshot({ path: `e2e/shots/${n}-30-fimtemp.png` }); await p.locator('.toca').first().tap(); await expect(p.getByRole('tab', { name: 'Resumo' })).toBeVisible(); await p.getByRole('button', { name: 'Voltar' }).tap(); await expect(p.getByText('Fim da temporada 2027')).toBeVisible(); await p.getByRole('button', { name: 'Começar 2028' }).tap(); await expect(p.locator('.topo')).toContainText('2028', { timeout: 20000 }); await p.screenshot({ path: `e2e/shots/${n}-31-2028.png` });
  await p.locator('.nav button', { hasText: 'Liga' }).tap(); await p.getByRole('tab', { name: 'Campeões' }).tap(); await expect(p.getByText('campeão da Liga 2')).toBeVisible();
  await p.locator('.nav button', { hasText: 'Clube' }).tap(); await p.locator('.menu button', { hasText: 'Patrocínios' }).tap(); await p.waitForTimeout(300); await p.screenshot({ path: `e2e/shots/${n}-32-patro.png` });
  if (g.carreira.clube) {
    await p.locator('.nav button', { hasText: 'Início' }).tap(); await p.getByRole('button', { name: 'Ir direto para a estreia' }).tap(); await expect(p.getByRole('button', { name: 'Ir direto para a estreia' })).toBeHidden({ timeout: 20000 }); const c = await p.context().newCDPSession(p); await p.getByRole('button', { name: 'Jogar partida' }).tap().catch(() => {}); const e = p.getByRole('button', { name: 'Arrumar para mim' }); if (await e.isVisible().catch(() => false)) { await e.tap(); await p.getByRole('button', { name: 'Jogar partida' }).tap(); } await expect(p.locator('canvas')).toBeVisible();
    await c.send('Emulation.setCPUThrottlingRate', { rate: 4 }); const fps = await p.evaluate(() => new Promise<number>((r) => { let k = 0; const t0 = performance.now(); const f = () => { k++; if (performance.now() - t0 > 4000) r(k / 4); else requestAnimationFrame(f); }; requestAnimationFrame(f); })); console.log(`FPS com CPU 4x mais lenta (${n}): ${fps}`); expect(fps).toBeGreaterThan(45);
  }
  expect(erros).toEqual([]);
});
