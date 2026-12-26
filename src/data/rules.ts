/**
 * Regulamento da temporada 2027 em diante.
 * Itens marcados SUPOSIÇÃO não tinham decisão oficial localizada quando o jogo foi feito:
 * corrija aqui, sem mexer na lógica.
 */
export const REGRAS = {
  anoInicial: 2027,
  k1: { times: 14, turnos: 3 },               // confirmado: 39 rodadas, sem Final A/B
  k2: { times: 15, turnos: 3 },               // 15 times confirmado; 3 turnos = SUPOSIÇÃO
  militar: 'sangmu',                          // fixo na K2, não pode subir
  playoffK2: { de: 3, ate: 5 },               // SUPOSIÇÃO (modelo 1+2 usado até 2025)
  k3: { chanceLicenca: 0.5 },                 // o campeão da K3 só joga se tiver licença
  relacionados: 20, minSub22: 2, idadeSub22: 22,
  estrangeiros: { k1: 5, k2: 4 },             // confirmado (2026): relacionados e em campo
  subs: { max: 5, paradas: 3, extraProrrogacao: 1, hidratacaoContaParada: true },
  hidratacao: { minutos: [22, 67], duracao: 3 },
  amarelosSuspensao: 5,
  vermelhoJogos: 2,
  elenco: { min: 20, max: 38 },
  /** Janelas [mês-dia de abertura, mês-dia de fechamento]. 19/07 cai sempre na penúltima semana de julho. */
  janelas: [['01-01', '03-31'], ['07-19', '08-31']] as [string, string][],
  /** SUPOSIÇÃO: limites e valores de empréstimo. Vão até dezembro do ano em que são fechados. */
  emprestimo: { maxRecebidos: 5, maxCedidos: 8, taxa: 0.08, taxaJovem: 0.04, extraOpcao: 1.3, precoOpcao: 1.15 },
  /** Copa: jogo único com prorrogação e pênaltis e VAR das quartas em diante (confirmado, edição 2026-27). */
  copa: {
    varDesde: 6,                              // 6 = quartas de final
    premio: { campeao: 500e6, vice: 100e6 },  // campeão confirmado; vice = SUPOSIÇÃO
    diretas: 4,                               // times da Liga 1 que entram só nas oitavas
    times: { k3: 13, k4: 9, k5: 8 },          // SUPOSIÇÃO: K4 com 9 (eram 13) para fechar a chave com 14 times na Liga 1
  },
  /** Sub-18: grupos por região e returno dividido são reais; tamanho dos grupos e datas = SUPOSIÇÃO. */
  jovem: { idadeMax: 18, idadeSaida: 20, elenco: 20 },
} as const;

/** Período em que as seleções ficam com os jogadores. `asia` = só seleções asiáticas. */
export interface JanelaFifa { nome: string; ini: string; fim: string; asia?: boolean }
const segunda = (ano: number, mes: number, ate: number) => { const d = new Date(Date.UTC(ano, mes - 1, ate)); while (d.getUTCDay() !== 1) d.setUTCDate(d.getUTCDate() - 1); return d; };
const mais = (d: Date, n: number) => new Date(d.getTime() + n * 864e5).toISOString().slice(0, 10);
/**
 * Datas FIFA por ano: março, junho, a janela dupla de setembro e outubro e novembro.
 * Março e junho de 2027 são confirmadas. As demais seguem o mesmo padrão de semanas = SUPOSIÇÃO: confira no calendário oficial.
 */
export const janelasFifa = (ano: number): JanelaFifa[] => ([['Data FIFA de março', 3, 24, 8], ['Data FIFA de junho', 6, 7, 8], ['Data FIFA de setembro e outubro', 9, 26, 15], ['Data FIFA de novembro', 11, 14, 8]] as const).map(([nome, m, ate, n]) => { const d = segunda(ano, m, ate); return { nome, ini: mais(d, 0), fim: mais(d, n) }; });
/** Copa da Ásia adiada para a virada de 2027 para 2028. */
export const COPA_ASIA: JanelaFifa[] = [{ nome: 'Copa da Ásia', ini: '2027-12-23', fim: '2028-01-21', asia: true }];
/** Força mínima para um jogador da liga ser chamado pela seleção principal do país. SUPOSIÇÃO. */
export const CORTE_SELECAO: Record<string, number> = { KOR: 72, BRA: 92, ARG: 92, FRA: 92, POR: 90, CRO: 84, SRB: 80, COL: 83, NGA: 80, SWE: 80, GHA: 77, JPN: 82, AUS: 74, BIH: 75, ALB: 74, MNE: 71, UZB: 71, JOR: 67 };

/** Tamanho máximo da lista de relacionados conforme o número de sub-22 (0 → 18, 1 → 19, 2+ → 20). */
export const maxRelacionados = (sub22: number) => REGRAS.relacionados - Math.max(0, REGRAS.minSub22 - sub22);
export const FASES_COPA = ['', 'Preliminar', '1ª fase', '2ª fase', '3ª fase', 'Oitavas de final', 'Quartas de final', 'Semifinal', 'Final'];
export const FASES_JOVEM = (n: number) => (n <= 9 ? `1º turno · rodada ${n}` : n <= 12 ? `Copa de Verão · grupos ${n - 9}` : n === 13 ? 'Copa de Verão · oitavas' : n === 14 ? 'Copa de Verão · quartas' : n === 15 ? 'Copa de Verão · semifinal' : n === 16 ? 'Copa de Verão · final' : `2º turno · rodada ${n - 16}`);
export const NOME_COPA = 'Copa Garça da Coreia', NOME_JOVEM = 'Liga Jovem Sub-18', NOME_VERAO = 'Copa Jovem de Verão';
