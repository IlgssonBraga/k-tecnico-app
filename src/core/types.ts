import type { Analise } from './analise';
export type Pos = 'GOL' | 'ZAG' | 'LD' | 'LE' | 'VOL' | 'MC' | 'MEI' | 'PD' | 'PE' | 'ATA';
export type LeagueId = 'k1' | 'k2';

export interface Attrs {
  vel: number; res: number; fin: number; pas: number; dri: number;
  des: number; cab: number; gol: number; agr: number;
}
export type AttrKey = keyof Attrs;

export interface SeasonStats { j: number; g: number; a: number; ca: number; cv: number; nota: number }

export interface Player {
  id: string; nome: string; nat: string; ano: number; /** Aniversário (MM-DD) vindo de mod; sem ele, ver core/idade. */ dn?: string; pos: Pos; pe: 'D' | 'E' | 'A';
  num: number; at: Attrs; pot: number; sal: number; valor: number; contrato: number;
  face: number; clube: string | null; base?: boolean;
  cond: number; moral: number; lesao: number; susp: number; amarelos: number;
  st: SeasonStats; hist: { ano: number; clube: string; j: number; g: number; a: number; jr?: boolean }[];
  aVenda?: boolean; paraEmp?: boolean;
  /** Emprestado: `clube` é onde joga e `dono` é a quem pertence. `pct` = parte do salário paga por quem recebe. */
  emp?: Emprestimo;
  /** Copa e playoffs, separados da liga. */
  stc?: SeasonStats;
  /** Clube e jogos feitos por ele, para o entrosamento. */ casa?: [string, number];
  /** Convocado até a data. */ sel?: { ate: string; jovem?: boolean }; /** Jogos pela seleção principal. */ jsel?: number;
}
export type Papel = 'titular' | 'rodizio' | 'reserva' | 'promessa';
/** Promessa de minutos: vezes como titular e jogos já passados. */
export interface Promessa { pid: string; tit: number; jogos: number }
/** Estado do vestiário do clube do usuário. As semanas são contadas por ano × 100 + turno. */
export interface Vestiario { falou: number; papel: Record<string, [Papel, number]>; /** Média recente de minutos, 0 a 100. */ uso: Record<string, number>; prom: Promessa[]; calma: Record<string, number>; queixa: Record<string, number> }
export type Carga = 'leve' | 'normal' | 'forte';
export type FocoTreino = 'geral' | 'fisico' | 'ataque' | 'defesa' | 'passe' | 'parada' | 'entrosa';
/** `pronto` é o foco treinado na última semana, que vale no próximo jogo. */
export interface Treino { carga: Carga; foco: FocoTreino; indiv: [string, AttrKey][]; auto: boolean; pronto?: FocoTreino }
export interface Emprestimo { dono: string; ate: number; opcao: number | null; pct: number }

export type StaffRole = 'aux' | 'prep' | 'gol' | 'med' | 'olh' | 'base';
/** `contrato` é o último ano do vínculo; quem está sem clube não tem. */
export interface Staff { id: string; nome: string; nat: string; ano: number; dn?: string; role: StaffRole; nivel: number; sal: number; face: number; contrato?: number }
export interface Coach { nome: string; nat: string; face: number; ano: number; dn?: string }

export interface Tactics {
  form: string; xi: string[]; banco: string[]; pos: [number, number][] | null; func: number[];
  ment: number; press: number; linha: number; larg: number; ritmo: number;
  pen: string | null; falta: string | null; esc: string | null;
}

export type SponsorSlot = 'master' | 'manga' | 'material' | 'placas';
/** `marca` aponta para data/sponsors; `padrao` é o apoiador da cidade que cobre um espaço vago. */
export interface Sponsor { marca?: string; padrao?: boolean; nome: string; cor: string; slot: SponsorSlot; anual: number; ate: number; meta: number; bonus: number }

export type WorkKind = 'cap' | 'gramado' | 'conforto' | 'loja' | 'luz' | 'base';
export interface Stadium { cap: number; gramado: number; /** Desgaste do gramado, 0 a 100. */ uso?: number; conforto: number; loja: number; luz: number; preco: number; obra: { tipo: WorkKind; resta: number; total: number } | null }

export interface Ledger { [k: string]: number }

/** Objetivo do ano (ver core/foco.ts). */
export type Foco = 'liga' | 'copa' | 'acesso' | 'top4' | 'playoff' | 'quartas' | 'zebra' | 'metade' | 'rival' | 'casa' | 'base' | 'financas' | 'permanencia';
export interface ClubState {
  id: string; lg: LeagueId; caixa: number; torcida: number; rep: number;
  tat: Tactics; est: Stadium; patro: Sponsor[]; comissao: Staff[]; academia: number; focoBase: AttrKey | 'geral';
  tecnico: Coach | null; caixaAno: Ledger; forma: string[]; pressaoTec: number; publico: number[];
  foco?: Foco; tatJr?: Tactics; /** Último ano em que eliminou um time da Liga 1 na Copa. */ zebra?: number;
  /** Teto anual de salários (elenco e comissão) definido pela diretoria. */ teto?: number;
  treino?: Treino; /** Capitão escolhido. */ cap?: string;
}

export interface GoalEv { m: number; pid: string; t: 0 | 1; ast?: string; pen?: boolean; contra?: boolean }
export type Competicao = LeagueId | 'po' | 'copa' | 'jr';
export interface Fixture {
  id: string; lg: Competicao; rod: number; h: string; a: string; hs: number; as: number; ok: boolean;
  gols: GoalEv[]; pub?: number; pens?: [number, number]; grp?: string;
  /** Resumo estatístico (ver match/quickSim). */ est?: number[]; /** Escalações, só nos jogos do usuário. */ esc?: [Escalacao, Escalacao]; /** Mapa de chutes e de calor, só nos jogos que o usuário viu. */ ana?: Analise;
}
export interface Escalacao { form: string; xi: string[]; banco: string[]; notas: Record<string, number> }
export interface Negocio { ano: number; turno: number; pid: string; nome: string; de: string | null; para: string | null; valor: number; tipo: 'compra' | 'emprestimo' | 'livre' | 'saida' }

export interface Turno { data: string; k1: number | null; k2: number | null; po?: number; copa?: number; jr?: number; pre?: boolean }

/** Uma edição da Copa: começa em junho de `ano` e termina em junho do ano seguinte. Vagas ainda abertas são `V:fase:jogo`. */
export interface Copa { ano: number; jogos: Fixture[]; diretas: string[]; camp: string | null; vice: string | null }
export interface Jovem { ano: number; grupos: Record<string, string[]>; jogos: Fixture[]; gols: Record<string, { n: string; c: string; g: number }>; liga?: string; copa?: string }

export interface Tie {
  id: 'semi' | 'final' | 'k3' | 'po13' | 'po12';
  nome: string; a: string | null; b: string | null; // a = melhor campanha / clube da divisão de cima
  legs: Fixture[]; venc: string | null; tipo: 'unico' | 'idaevolta' | 'k3';
}

export interface News { id: number; turno: number; ano: number; tipo: 'geral' | 'mercado' | 'diretoria' | 'medico' | 'base' | 'liga'; tit: string; txt: string; lida?: boolean }
export interface BuyOffer { id: number; pid: string; de: string; valor: number; ate: number; emp?: { opcao: number | null; pct: number }; /** Até onde o clube iria e quantas vezes já foi pressionado. */ max?: number; pediu?: number }
export interface JobOffer { clube: string; ate: number; motivo: string }

export interface SeasonRecord { ano: number; k1: string; k2: string; sobem: string[]; caem: string[]; art: { nome: string; clube: string; g: number } | null; tec: string; copa?: string; jovem?: string; verao?: string }

export interface Career {
  nome: string; nat: string; face: number; ano: number; dn?: string; clube: string | null; rep: number;
  confianca: number; jogosNoClube: number; meta: number; hist: { ano: number; clube: string; lg: LeagueId; pos: number; v: number; e: number; d: number; nota: string }[];
  titulos: { ano: number; nome: string }[]; v: number; e: number; d: number;
}

export interface Game {
  versao: number; /** Segundos de jogo com o aplicativo aberto. */ jogado?: number; seed: number; rng: number; ano: number; turno: number; fase: 'pre' | 'liga' | 'playoff' | 'fim';
  clubes: Record<string, ClubState>; jogadores: Record<string, Player>; ligas: Record<LeagueId, string[]>;
  jogos: Fixture[]; turnos: Turno[]; ties: Tie[]; news: News[]; prox: number;
  carreira: Career; ofertas: BuyOffer[]; convites: JobOffer[]; /** Tentativas gastas por espaço e marca neste ano. */ patroNeg?: Record<string, number>; staffMerc: Staff[];
  recordes: SeasonRecord[]; k3: string[]; resumo: SeasonSummary | null; negocios: Record<string, number>;
  copa?: Copa | null; copaHist?: { ano: number; camp: string; vice: string }[]; diretas?: string[]; jovem?: Jovem | null;
  /** Garotos de mod dos clubes que o usuário não dirige. */ sub18?: Record<string, Player[]>; feitos?: Negocio[];
  vest?: Vestiario; /** Última janela de seleções já convocada e se alguma já houve. */ selT?: string; selVista?: boolean;
}

export interface SeasonSummary { ano: number; k1: string; k2: string; sobem: string[]; caem: string[]; pos: number | null; lg: LeagueId | null; premio: number; textos: string[]; copa?: string; jovem?: string }
