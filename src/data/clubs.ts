export type Mascote = 'portal' | 'pipa' | 'tigre' | 'urso' | 'engrenagem' | 'tangerina' | 'uva' | 'farol' | 'lingote' | 'coruja' | 'sol' | 'asas' | 'fortaleza' | 'nuvem'
  | 'leopardo' | 'lua' | 'ponte' | 'capacete' | 'pinheiro' | 'pega' | 'rosa' | 'pomba' | 'salgueiro' | 'livro' | 'dragao' | 'lobo' | 'dracorio' | 'coroa' | 'estrela'
  | 'onda' | 'montanha' | 'baleia' | 'cha' | 'raposa' | 'trem';
export type Forma = 'classico' | 'redondo' | 'suico' | 'pontudo' | 'hexagono' | 'losango' | 'bandeira';
export type Padrao = 'liso' | 'listras' | 'faixa' | 'metade' | 'chevron' | 'aro' | 'raios';

export interface ClubDef {
  id: string; nome: string; curto: string; sigla: string; cidade: string; cores: [string, string, string];
  forca: number; torcida: number; estadio: string; cap: number; rival: string; fundado: number;
  forma: Forma; padrao: Padrao; mascote: Mascote; perfil: string;
}
const c = (id: string, nome: string, curto: string, sigla: string, cidade: string, cores: [string, string, string], forca: number, torcida: number,
  estadio: string, cap: number, rival: string, fundado: number, forma: Forma, padrao: Padrao, mascote: Mascote, perfil: string): ClubDef =>
  ({ id, nome, curto, sigla, cidade, cores, forca, torcida, estadio, cap, rival, fundado, forma, padrao, mascote, perfil });

/** Clubes fictícios. O `id` é estável e é a chave usada pelos mods (CSV e PNG). */
export const K1: ClubDef[] = [
  c('seul', 'Seul Capital FC', 'Seul Capital', 'SEU', 'Seul', ['#c8102e', '#15151a', '#f3c13a'], 75, 92, 'Arena do Portal', 66700, 'suwonasas', 1983, 'classico', 'listras', 'portal', 'Atual campeão, torcida enorme e cobrança do mesmo tamanho.'),
  c('daejeon', 'Daejeon Haneul', 'Daejeon Haneul', 'DJH', 'Daejeon', ['#00857d', '#7a1f3d', '#ffffff'], 73, 72, 'Estádio do Céu', 40900, 'gwangju', 1997, 'pontudo', 'metade', 'pipa', 'Investidor forte e vontade de ganhar o primeiro título.'),
  c('ulsan', 'Ulsan Tigres HM', 'Ulsan Tigres', 'ULT', 'Ulsan', ['#1b4fa0', '#f7b718', '#ffffff'], 74, 74, 'Toca do Tigre', 44100, 'pohang', 1983, 'suico', 'liso', 'tigre', 'Elenco caro, porto industrial e obrigação de brigar em cima.'),
  c('gangwon', 'Gangwon Ursos', 'Gangwon Ursos', 'GWU', 'Gangneung', ['#f26a1b', '#1c5c3c', '#ffffff'], 70, 56, 'Arena da Montanha', 22300, 'daejeon', 2008, 'classico', 'chevron', 'urso', 'Futebol de intensidade e boa safra de jovens.'),
  c('jeonju', 'Jeonju Motors', 'Jeonju Motors', 'JJM', 'Jeonju', ['#0a7d4b', '#f2c500', '#0e2a1e'], 75, 84, 'Castelo Verde', 42500, 'ulsan', 1994, 'hexagono', 'faixa', 'engrenagem', 'O maior colecionador de taças quer voltar ao topo.'),
  c('jeju', 'Jeju Tangerina SC', 'Jeju Tangerina', 'JEJ', 'Seogwipo', ['#f47b20', '#b3121d', '#ffffff'], 69, 48, 'Arena do Vulcão', 29800, 'incheon', 1982, 'redondo', 'aro', 'tangerina', 'O time da ilha: viagens longas e clima só seu.'),
  c('anyang', 'Anyang Violeta', 'Anyang Violeta', 'ANV', 'Anyang', ['#5b2a86', '#c9a24a', '#ffffff'], 68, 58, 'Parque das Uvas', 17100, 'seul', 2013, 'pontudo', 'liso', 'uva', 'Clube refundado pela torcida, a mais barulhenta por metro quadrado.'),
  c('incheon', 'Incheon Porto', 'Incheon Porto', 'INP', 'Incheon', ['#1c4e9d', '#101820', '#d9e4f2'], 68, 66, 'Estádio do Farol', 20900, 'seul', 2003, 'classico', 'listras', 'farol', 'Sobrevivente nato. Nunca o dê por morto.'),
  c('pohang', 'Pohang Aço', 'Pohang Aço', 'PHA', 'Pohang', ['#d3202a', '#141414', '#c9ced6'], 69, 60, 'Caldeirão de Aço', 17400, 'ulsan', 1973, 'suico', 'listras', 'lingote', 'Tradição, base forte e orçamento apertado.'),
  c('bucheon', 'Bucheon 95', 'Bucheon 95', 'B95', 'Bucheon', ['#b4122b', '#1a1a1a', '#ffffff'], 65, 44, 'Estádio das Corujas', 34500, 'jeju', 1995, 'redondo', 'metade', 'coruja', 'Recém-chegado à elite, vive cada jogo como final.'),
  c('gwangju', 'Gwangju Sol', 'Gwangju Sol', 'GWS', 'Gwangju', ['#f6b800', '#b6122a', '#231a10'], 65, 46, 'Arena da Luz', 40200, 'jeonnam', 2010, 'redondo', 'raios', 'sol', 'Pouco dinheiro, muita ideia de jogo.'),
  c('suwonasas', 'Suwon Asas Azuis', 'Suwon Asas Azuis', 'SAA', 'Suwon', ['#1157b8', '#d31f32', '#ffffff'], 70, 90, 'Ninho Azul', 44000, 'seul', 1995, 'pontudo', 'faixa', 'asas', 'Gigante de volta à primeira divisão com estádio lotado.'),
  c('suwonfort', 'Suwon Fortaleza', 'Suwon Fortaleza', 'SFT', 'Suwon', ['#14306b', '#e0242e', '#f0b429'], 66, 40, 'Parque da Muralha', 11800, 'suwonasas', 2003, 'suico', 'metade', 'fortaleza', 'O outro time da cidade, com apetite de grande.'),
  c('daegu', 'Daegu Céu', 'Daegu Céu', 'DGC', 'Daegu', ['#59b4e4', '#0d2f5a', '#ffffff'], 66, 68, 'Caixa de Som', 12400, 'gwangju', 2002, 'classico', 'chevron', 'nuvem', 'Estádio pequeno, pressão gigante.'),
];
export const K2: ClubDef[] = [
  c('seulleste', 'Seul Leste', 'Seul Leste', 'SLE', 'Seul', ['#13284c', '#c79a3b', '#e8edf4'], 65, 42, 'Estádio da Colina', 15500, 'suwonfort', 2014, 'hexagono', 'liso', 'leopardo', 'Bateu na trave no acesso. De novo.'),
  c('hwaseong', 'Hwaseong Laranja', 'Hwaseong', 'HWL', 'Hwaseong', ['#ee6a1f', '#22303f', '#ffffff'], 62, 34, 'Arena da Lua', 35300, 'suwonfort', 2013, 'redondo', 'metade', 'lua', 'Caçula ambicioso com campanha surpreendente.'),
  c('busan', 'Busan Parque', 'Busan Parque', 'BSP', 'Busan', ['#c61b2b', '#ffffff', '#1b1b22'], 63, 52, 'Estádio da Ponte', 12300, 'gyeongnam', 1979, 'classico', 'faixa', 'ponte', 'História de sobra; falta voltar à elite.'),
  c('asan', 'Asan Almirante', 'Asan Almirante', 'ASA', 'Asan', ['#1f3f94', '#f0be2d', '#ffffff'], 61, 34, 'Arena do Almirante', 19300, 'cheonan', 2020, 'suico', 'chevron', 'capacete', 'Disciplina e contra-ataque.'),
  c('gimpo', 'Gimpo Pinheiros', 'Gimpo Pinheiros', 'GPP', 'Gimpo', ['#1f7a46', '#0f2f24', '#f2f2e6'], 60, 30, 'Bosque dos Pinheiros', 5000, 'incheon', 2013, 'pontudo', 'liso', 'pinheiro', 'O menor estádio e uma das defesas mais chatas.'),
  c('seongnam', 'Seongnam Pega', 'Seongnam Pega', 'SNP', 'Seongnam', ['#17171b', '#f2f2f2', '#d8b04a'], 60, 40, 'Ninho da Pega', 16100, 'suwonasas', 1989, 'classico', 'metade', 'pega', 'Sete estrelas no passado e contas no presente.'),
  c('gyeongnam', 'Gyeongnam Rosas', 'Gyeongnam Rosas', 'GNR', 'Changwon', ['#b01030', '#1d1d24', '#e9c36a'], 60, 36, 'Jardim das Rosas', 15100, 'busan', 2006, 'losango', 'liso', 'rosa', 'Clube provincial que já foi vice da elite.'),
  c('paju', 'Paju Fronteira', 'Paju Fronteira', 'PJF', 'Paju', ['#24408e', '#5cc3c9', '#ffffff'], 59, 26, 'Campo da Paz', 23000, 'gimpo', 2012, 'bandeira', 'faixa', 'pomba', 'Projeto novo com sotaque estrangeiro.'),
  c('cheonan', 'Cheonan Cidade', 'Cheonan Cidade', 'CHC', 'Cheonan', ['#3b8fd4', '#17375e', '#ffffff'], 59, 30, 'Estádio dos Salgueiros', 26000, 'asan', 2008, 'redondo', 'aro', 'salgueiro', 'Cidade do meio do caminho querendo ser destino.'),
  c('cheongju', 'Cheongju Norte', 'Cheongju Norte', 'CJN', 'Cheongju', ['#0f3b66', '#c8322b', '#e9dcc0'], 58, 32, 'Estádio do Livro', 16300, 'cheonan', 2002, 'classico', 'aro', 'livro', 'Especialista em empates. Hora de mudar.'),
  c('yongin', 'Yongin Dragão-Rio', 'Yongin Dragão', 'YGD', 'Yongin', ['#a3172e', '#0c8f8a', '#f5e6c8'], 59, 38, 'Arena Mireu', 37200, 'suwonasas', 2025, 'hexagono', 'metade', 'dragao', 'Estádio de Copa e clube recém-nascido.'),
  c('ansan', 'Ansan Lobos', 'Ansan Lobos', 'ANL', 'Ansan', ['#17a398', '#14323b', '#ffffff'], 57, 28, 'Toca do Lobo', 35000, 'anyang', 2017, 'pontudo', 'chevron', 'lobo', 'Orçamento curto, garotada solta.'),
  c('jeonnam', 'Jeonnam Dracos', 'Jeonnam Dracos', 'JND', 'Gwangyang', ['#f3c300', '#1a1a1a', '#1f7a5a'], 58, 36, 'Forja do Sul', 13500, 'gwangju', 1994, 'suico', 'faixa', 'dracorio', 'Ano ruim, camisa pesada, chance de recomeço.'),
  c('gimhae', 'Gimhae Coroa', 'Gimhae Coroa', 'GHC', 'Gimhae', ['#8c1d2f', '#d9a521', '#ffffff'], 55, 24, 'Estádio do Reino', 15100, 'busan', 2008, 'bandeira', 'liso', 'coroa', 'Último colocado. Quem subir daqui vira lenda.'),
  c('sangmu', 'Sangmu Exército', 'Sangmu Exército', 'SGM', 'Gimcheon', ['#3f5136', '#c4353a', '#e5d9a8'], 65, 26, 'Quartel do Futebol', 25000, 'seulleste', 1984, 'bandeira', 'chevron', 'estrela', 'Time do serviço militar. Não pode subir nem contratar.'),
];
/** Clubes inventados que podem chegar da K3. */
export const K3: ClubDef[] = [
  c('gangneung', 'Gangneung Maré', 'Gangneung Maré', 'GNM', 'Gangneung', ['#0e6ba8', '#f2f7fb', '#0a2239'], 54, 26, 'Estádio da Maré', 12000, 'gangwon', 1999, 'redondo', 'metade', 'onda', 'Time litorâneo que veio da K3.'),
  c('chuncheon', 'Chuncheon Serra', 'Chuncheon Serra', 'CCS', 'Chuncheon', ['#2e7d5b', '#e7efe9', '#16382a'], 54, 24, 'Vale do Lago', 15000, 'gangwon', 2010, 'pontudo', 'chevron', 'montanha', 'Time serrano que veio da K3.'),
  c('gyeongju', 'Gyeongju Raposas', 'Gyeongju Raposas', 'GJR', 'Gyeongju', ['#b5541c', '#2b1a12', '#f6e7cf'], 54, 22, 'Estádio Milenar', 12200, 'pohang', 2008, 'classico', 'faixa', 'raposa', 'Cidade histórica, clube da K3.'),
  c('mokpo', 'Mokpo Baleias', 'Mokpo Baleias', 'MKB', 'Mokpo', ['#1d3f72', '#e05a47', '#ffffff'], 53, 22, 'Porto Sul', 10000, 'jeonnam', 2009, 'suico', 'aro', 'baleia', 'Time portuário que veio da K3.'),
  c('boseong', 'Boseong Chá Verde', 'Boseong Chá Verde', 'BCV', 'Boseong', ['#6a9c2f', '#24391a', '#f7f4df'], 53, 18, 'Campo do Chá', 8000, 'jeonnam', 2015, 'redondo', 'liso', 'cha', 'O clube mais cheiroso da K3.'),
  c('iksan', 'Iksan Trilhos', 'Iksan Trilhos', 'IKT', 'Iksan', ['#44474f', '#e8a317', '#ffffff'], 53, 20, 'Estação Central', 11000, 'jeonju', 2011, 'hexagono', 'faixa', 'trem', 'Cidade ferroviária, clube da K3.'),
];
/** Times menores que só aparecem na Copa: [id, nome, sigla, cidade, cor 1, cor 2, mascote]. */
const M: Record<'k3' | 'k4' | 'k5', [string, string, string, string, string, string, Mascote][]> = {
  k3: [['dangjin', 'Dangjin Fornalha', 'DJF', 'Dangjin', '#b3261e', '#22252b', 'lingote'], ['yangju', 'Yangju Colina', 'YJC', 'Yangju', '#2f6f4f', '#f3e9c8', 'montanha'], ['pocheon', 'Pocheon Pedreira', 'POC', 'Pocheon', '#5b6472', '#f0a500', 'fortaleza'], ['siheung', 'Siheung Lagoa', 'SHL', 'Siheung', '#1d7fa3', '#ffffff', 'onda'], ['jinju', 'Jinju Lanternas', 'JJL', 'Jinju', '#c2410c', '#1f2a44', 'farol'], ['yeoju', 'Yeoju Cerâmica', 'YJU', 'Yeoju', '#8a5a34', '#f4ead9', 'coroa'], ['geoje', 'Geoje Estaleiro', 'GJE', 'Geoje', '#14456b', '#ff7a1a', 'baleia']],
  k4: [['jecheon', 'Jecheon Ervas', 'JCE', 'Jecheon', '#4d7c2a', '#ffffff', 'cha'], ['namyangju', 'Namyangju Rio', 'NYJ', 'Namyangju', '#2563a8', '#e8f1fa', 'ponte'], ['sejong', 'Sejong Letras', 'SJL', 'Sejong', '#6b2d73', '#f5d76e', 'livro'], ['sokcho', 'Sokcho Lula', 'SKC', 'Sokcho', '#0f766e', '#fde68a', 'onda'], ['andong', 'Andong Máscaras', 'ADM', 'Andong', '#7c2d12', '#fef3c7', 'capacete'], ['suncheon', 'Suncheon Garças', 'SCG', 'Suncheon', '#3b8a5a', '#fff1e6', 'pomba'], ['wonju', 'Wonju Pinhal', 'WJP', 'Wonju', '#1e5631', '#e0b040', 'pinheiro'], ['gunsan', 'Gunsan Porto Velho', 'GSP', 'Gunsan', '#334155', '#f87171', 'farol'], ['namwon', 'Namwon Lua Cheia', 'NWL', 'Namwon', '#4338ca', '#fcd34d', 'lua']],
  k5: [['guro', 'Guro Operário', 'GRO', 'Seul', '#374151', '#facc15', 'engrenagem'], ['mapo', 'Mapo Churrasco FC', 'MPC', 'Seul', '#9f1239', '#ffe4e6', 'sol'], ['haeundae', 'Haeundae Surfe', 'HDS', 'Busan', '#0284c7', '#fef9c3', 'onda'], ['suseong', 'Suseong Lago', 'SSL', 'Daegu', '#0e7490', '#ffffff', 'nuvem'], ['yuseong', 'Yuseong Termas', 'YST', 'Daejeon', '#c2410c', '#e0f2fe', 'nuvem'], ['buk', 'Buk-gu Ferroviários', 'BKF', 'Gwangju', '#1f2937', '#f97316', 'trem'], ['ganghwa', 'Ganghwa Ilhéus', 'GHI', 'Incheon', '#15803d', '#f1f5f9', 'fortaleza'], ['seogwipo', 'Seogwipo Mergulho', 'SGM2', 'Seogwipo', '#ea580c', '#0f172a', 'baleia']],
};
const FO: Forma[] = ['classico', 'redondo', 'suico', 'pontudo', 'hexagono'], PA: Padrao[] = ['liso', 'metade', 'faixa', 'aro', 'chevron'];
const menores = (k: 'k3' | 'k4' | 'k5', forca: number) => M[k].map(([id, nome, sigla, cidade, c1, c2, masc], i) => c(id, nome, nome, sigla.slice(0, 3), cidade, [c1, c2, '#ffffff'], forca + (i % 3), 14, `Campo de ${cidade}`, 5000, id, 2005 + i, FO[i % 5], PA[(i * 2 + k.charCodeAt(1)) % 5], masc, `Clube da ${k.toUpperCase()}: só aparece na Copa.`));
export const COPA_K3 = menores('k3', 51), COPA_K4 = menores('k4', 46), COPA_K5 = menores('k5', 41);
/** Clubes das ligas (e possíveis acessos): os que aceitam elenco por mod. */
export const CLUBES: Record<string, ClubDef> = Object.fromEntries([...K1, ...K2, ...K3, ...COPA_K3, ...COPA_K4, ...COPA_K5].map((x) => [x.id, x]));
