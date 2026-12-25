// O Vitest falha no Windows quando a pasta é aberta como "c:\" minúsculo (comum no terminal do VS Code).
import { spawnSync } from 'node:child_process';
const cwd = process.cwd().replace(/^[a-z]:/, (d) => d.toUpperCase());
const r = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', '--testTimeout=60000', ...process.argv.slice(2)], { cwd, stdio: 'inherit' });
process.exit(r.status ?? 1);
