import type { Tempo } from '../core/calendar';
/** Botões de balanceamento do motor 2D. Confira com `npm test` depois de mexer. */
export const CONFIG = { mando: 0.04, amarelo: 0.16, cansaco: 0.5, intercepta: 0.2, avanco: 0.075, freioLonga: 2.4, golXg: 1.27, falta: 0.262, desarme: 0.2, vontadeChute: 4.5,
  // infiltrações, impedimentos, escanteios e quem recebe na área
  sobe: 0.03, segundoPau: 0.3, impArrisca: 0.45, cantoCorte: 0.85, cantoEspera: 3.4, lota: 1.1, pivo: 1.8, fecha: 0.7, impCorre: 1, cruza: 0.6, trava: 0.5, tras: 0.6, lateral: 0.14, segura: 0.25, desvio: 0.36, parede: 1.8, espera9: 0.45, meiaBate: 2,
  chuteLonge: 0.25, marcacao: 0.55,
  // VAR: chance de checagem demorada e de mudança da decisão
  varGol: 0.2, varAnula: 0.3, varPenalti: 0.5, varPenCai: 0.25, varVermCai: 0.15, varPerdido: 0.005, varPenDado: 0.6 };
/**
 * Efeito do tempo. `rola`: atrito da bola no chão (menor = corre mais); `passe`: erro somado ao passe; `escapa`: domínio que foge; `solta`: goleiro que rebate;
 * `escorrega`: chance por segundo de quem corre; `cansa`: gasto de fôlego. `chutes` e `gk` são o equivalente no simulador rápido.
 */
export const PISO: Record<Tempo, { rola: number; passe: number; escapa: number; solta: number; escorrega: number; cansa: number; chutes: number; gk: number }> = (() => { const seco = { rola: 1, passe: 0, escapa: 0, solta: 0, escorrega: 0, cansa: 1, chutes: 1, gk: 0 }; return { limpo: seco, nublado: seco,
  chuva: { rola: 0.72, passe: 0.1, escapa: 0.025, solta: 0.08, escorrega: 0.0025, cansa: 1.03, chutes: 1.01, gk: 0 }, temporal: { rola: 1.35, passe: 0.22, escapa: 0.06, solta: 0.14, escorrega: 0.005, cansa: 1.08, chutes: 0.94, gk: 0 }, neve: { rola: 1.5, passe: 0.16, escapa: 0.045, solta: 0.1, escorrega: 0.007, cansa: 1.07, chutes: 0.9, gk: 0 } }; })();
/** Ganho nos atributos ligados ao foco treinado na semana. */
export const PREPARO = 0.02;
/** Simulador rápido: finalizações e faltas por time em 90 minutos, mando, peso da diferença de força, qualidade média das chances. Mantenha perto do motor 2D. */
export const SIM = { chutes: 9.6, casa: 1.1, abismo: 0.019, qualidade: 0.074, penalti: 0.013, parada: 0.15, cansaco: 0.28, faltas: 11.9, amarelo: 0.155, lesao: 0.12 };
