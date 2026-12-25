/** Marcas inventadas, inspiradas na cultura coreana. Sem apostas, álcool, cigarro, empréstimos ou cripto. */
export type NivelMarca = 'elite' | 'nacional' | 'regional' | 'local';
export interface Marca { id: string; nome: string; cor: string; setor: string; nivel: NivelMarca; desc: string; material?: boolean }
const m = (nivel: NivelMarca) => (id: string, nome: string, setor: string, cor: string, desc: string, material?: boolean): Marca => ({ id, nome, setor, cor, desc, nivel, ...(material ? { material } : {}) });
const E = m('elite'), N = m('nacional'), R = m('regional'), L = m('local');
export const MARCAS: Marca[] = [
  E('haneulsan', 'Haneulsan Eletrônica', 'Eletrônicos', '#1428a0', 'Celulares e telas presentes em quase toda casa do país.'),
  E('baram', 'Motores Baram', 'Automóveis', '#1d3557', 'Baram é “vento”: a montadora que exporta para o mundo.'),
  E('garca', 'Banco Garça', 'Banco', '#0067ac', 'A garça traz vida longa; o banco guarda a poupança de gerações.'),
  E('byeolbit', 'Byeolbit Telecom', 'Telefonia', '#e4007c', '“Luz das estrelas”: a rede móvel mais rápida da península.'),
  E('lotusair', 'Lótus Air', 'Aviação', '#d6336c', 'Companhia aérea com a flor de lótus na cauda dos aviões.'),
  E('geobukseon', 'Estaleiros Geobukseon', 'Indústria naval', '#2a4d69', 'Batizado com o nome do histórico navio-tartaruga.'),
  E('dokkaebi', 'Dokkaebi Energia', 'Energia', '#4c9a00', 'O duende das lendas acende as luzes das cidades.'),
  E('baekho', 'Baekho Wear', 'Material esportivo', '#22577a', 'O tigre branco, guardião do oeste, veste os gigantes.', true),
  N('nuritech', 'NuriTech', 'Aplicativos', '#5b3df5', 'Mensagens, mapas e pagamentos em um só aplicativo.'),
  N('hallyu', 'Hallyu Play', 'Streaming', '#b5179e', 'Doramas e variedades para maratonar no metrô.'),
  N('norae', 'Estúdio Norae', 'Música', '#ff5fa2', 'Gravadora de K-pop que leva idols ao intervalo dos jogos.'),
  N('pixelpang', 'Pixel Pang Games', 'Jogos eletrônicos', '#6f2dbd', 'Dos fliperamas de bairro às finais de e-sports.'),
  N('namsan', 'Construtora Namsan', 'Construção', '#3a5a40', 'Ergue os prédios que enxergam a torre de Seul.'),
  N('taebaek', 'Aços Taebaek', 'Siderurgia', '#546a7b', 'Aço com nome da serra que corta o país.'),
  N('solbit', 'Solbit Seguros', 'Seguros', '#1c9c7c', '“Luz do pinheiro”: proteção firme em qualquer estação.'),
  N('lamen', 'Lámen Trovão', 'Lámen', '#d62828', 'O ramyeon apimentado da madrugada e da beira do rio Han.'),
  N('dongbaek', 'Cosméticos Dongbaek', 'Cosméticos', '#c9184a', 'K-beauty à base de camélia da ilha de Jeju.'),
  N('ginseng', 'Ginseng Imperial', 'Saúde', '#a44a1f', 'Ginseng vermelho em sachê, presente clássico de Chuseok.'),
  N('cheonma', 'Trens Cheonma', 'Transporte', '#003f88', 'O cavalo celestial liga Seul a Busan em poucas horas.'),
  N('norigae', 'Norigae Sport', 'Material esportivo', '#c1121f', 'Uniformes com detalhes dos pingentes do hanbok.', true),
  R('kimchi', 'Kimchi da Vovó Sunja', 'Alimentos', '#bc3908', 'Receita de kimjang feita em família desde 1961.'),
  R('hanok', 'Café Hanok', 'Cafeteria', '#7b4b2a', 'Café coado em casas tradicionais de madeira.'),
  R('mandu', 'Mandu Express', 'Entregas', '#f05a28', 'Entrega de comida quente, até no banco do parque.'),
  R('chaverde', 'Chá Nokcha', 'Chás', '#588157', 'Chá verde colhido nas colinas do sul.'),
  R('sikhye', 'Sikhye Haetae', 'Bebidas', '#c99700', 'Bebida doce de arroz, sem álcool, gelada no intervalo.'),
  R('wando', 'Algas Wando', 'Pescados', '#0b525b', 'Gim crocante direto das ilhas do sul.'),
  R('hallasan', 'Tangerinas Hallasan', 'Frutas', '#f77f00', 'Tangerinas do pé do vulcão de Jeju.'),
  R('seorak', 'Água Seorak', 'Água mineral', '#1ca3ec', 'Água das montanhas de Gangwon.'),
  R('kkokkio', 'Frango Kkokkio', 'Frango frito', '#ffb703', 'Frango frito duplo: o par oficial de dia de jogo.'),
  R('tteokbokki', 'Tteokbokki Fogo', 'Restaurantes', '#e63946', 'Bolinhos de arroz picantes, da barraca à franquia.'),
  R('onsoo', 'Jjimjilbang Onsoo', 'Spa', '#8d6a9f', 'Sauna, ovo cozido e soneca a qualquer hora.'),
  R('tokki', 'Tokki Sport', 'Material esportivo', '#343a40', 'O coelho da lua corre leve e cobra pouco.', true),
  L('kimbap', 'Kimbap Já', 'Lanches', '#2b8a3e', 'Rolinhos prontos para comer na arquibancada.'),
  L('soye', 'Hanbok Soye', 'Roupas', '#9d4edd', 'Ateliê de hanbok para festas e formaturas.'),
  L('celadon', 'Celadon Icheon', 'Cerâmica', '#6a9c89', 'Cerâmica verde-jade feita à mão.'),
  L('hanji', 'Papelaria Hanji', 'Papelaria', '#bc8a5f', 'Papel de amoreira para cadernos e lanternas.'),
  L('taekwon', 'Academia Taekwon Mirae', 'Academia', '#14213d', 'Dojang de bairro que forma faixas-pretas e torcedores.'),
  L('pcbang', 'PC Bang Meteoro', 'Lan house', '#3a0ca3', 'Computador rápido e lámen na mesa até tarde.'),
  L('jangdal', 'Mercado Jang Dal', 'Mercado', '#bb3e03', 'Feira de cinco em cinco dias que virou rede de mercados.'),
  L('pungmul', 'Pungmul', 'Material esportivo', '#ca6702', 'Pequena confecção com o ritmo dos tambores.', true),
];
export const MARCA: Record<string, Marca> = Object.fromEntries(MARCAS.map((x) => [x.id, x]));
export const NIVEL_NOMES: Record<NivelMarca, string> = { elite: 'Elite', nacional: 'Nacional', regional: 'Regional', local: 'Local' };
