import { useSyncExternalStore } from 'react';
/** Tela larga: PC, notebook e tablet. Celular deitado continua com o visual de celular. Repita em `largo.css` se mudar. */
export const LARGO = '(min-width: 740px) and (min-height: 540px)';
const mq = typeof matchMedia === 'function' ? matchMedia(LARGO) : null;
export const useLargo = () => useSyncExternalStore((f) => { mq?.addEventListener('change', f); return () => mq?.removeEventListener('change', f); }, () => !!mq?.matches, () => false);
