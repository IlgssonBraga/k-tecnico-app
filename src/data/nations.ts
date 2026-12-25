import type { Rng } from '../core/rng';

/** Tons de pele do mais claro (0) ao mais escuro (9). */
export const PELES = ['#ffe3cf', '#fbd5b8', '#f4c7a1', '#eab98d', '#dba577', '#c68b5c', '#a96f45', '#8a5634', '#6b4028', '#4d2d1e'];
export type TipoCabelo = 'liso' | 'ondulado' | 'cacheado' | 'crespo';

export interface Nation {
  id: string; nome: string; gent: string; bandeira: string[]; dir: 'h' | 'v' | 'esp';
  pele: number[];               // peso de cada tom 0..9 (faixas amplas de propósito)
  cabelo: [number, number, number, number]; // liso, ondulado, cacheado, crespo
  cor: [number, number, number, number, number, number]; // preto, castanho escuro, castanho, castanho claro, loiro, ruivo
  palpebra: number;             // chance de pálpebra lisa/dobra suave (existe em todos os países)
  peso: number;                 // presença no mercado de estrangeiros
  nomes: string; sobrenomes: string; ordem?: 'sn'; // sn = sobrenome primeiro
}
const n = (x: Nation) => x;

export const NACOES: Record<string, Nation> = Object.fromEntries([
  n({ id: 'KOR', nome: 'Coreia do Sul', gent: 'sul-coreano', bandeira: ['#fff', '#cd2e3a', '#0047a0'], dir: 'esp', pele: [10, 20, 26, 20, 12, 5, 1, 0, 0, 0], cabelo: [70, 24, 5, 1], cor: [62, 30, 6, 2, 0, 0], palpebra: 0.62, peso: 0, ordem: 'sn',
    nomes: '', sobrenomes: 'Kim,Kim,Kim,Kim,Lee,Lee,Lee,Park,Park,Choi,Choi,Jung,Jung,Kang,Cho,Yoon,Jang,Lim,Han,Oh,Seo,Shin,Kwon,Hwang,Ahn,Song,Ryu,Hong,Jeon,Ko,Moon,Yang,Son,Bae,Baek,Heo,Nam,Shim,Noh,Ha,Gwak,Sung,Cha,Joo,Woo,Koo,Min,Na,Jin,Ji,Eom,Chae,Won,Cheon,Bang,Gong,Hyun,Ham,Byun,Yeom,Tak,Pyo,Do,Seok,Seon,Seol,Ma,Gil,Myung,Ki,Ban,Wang,Geum,Ok,Yuk,In,Maeng,Je,Mo,Namgung,Seonwoo' }),
  n({ id: 'BRA', nome: 'Brasil', gent: 'brasileiro', bandeira: ['#009c3b', '#ffdf00', '#002776'], dir: 'esp', pele: [3, 7, 11, 13, 14, 14, 14, 11, 8, 5], cabelo: [18, 26, 28, 28], cor: [40, 34, 15, 6, 4, 1], palpebra: 0.1, peso: 34,
    nomes: 'Caio,Wesley,Thiago,Bruno,Matheus,Lucas,Gustavo,Rafael,Igor,Vinícius,Renan,Jefferson,Everton,Douglas,Leandro,Maicon,Robson,Fabrício,Wallace,Danilo,Juninho,Yago,Kauê,Edson,Marlon,Hugo,Otávio,Ruan,Willian,Alisson,Tiaguinho,Derick,Jonatas,Breno,Cauã,Nathan', sobrenomes: 'Silva,Santos,Oliveira,Souza,Pereira,Lima,Carvalho,Ferreira,Ribeiro,Almeida,Costa,Gomes,Martins,Araújo,Barbosa,Rocha,Dias,Nascimento,Andrade,Moreira,Teixeira,Cardoso,Batista,Freitas,Vieira,Monteiro,Moura,Cavalcanti,Farias,Peixoto,Sampaio,Queiroz' }),
  n({ id: 'JPN', nome: 'Japão', gent: 'japonês', bandeira: ['#fff', '#bc002d', '#fff'], dir: 'esp', pele: [10, 20, 26, 20, 12, 6, 2, 0, 0, 0], cabelo: [60, 32, 7, 1], cor: [58, 30, 8, 3, 1, 0], palpebra: 0.52, peso: 13,
    nomes: 'Haruto,Ren,Sota,Yuto,Kaito,Riku,Daichi,Shun,Takumi,Kenta,Ryota,Yuma,Hayato,Kazuki,Naoki,Tsubasa,Shota,Koki,Itsuki,Masaya,Taiga,Junpei,Hiroto,Yusei', sobrenomes: 'Sato,Suzuki,Takahashi,Tanaka,Watanabe,Ito,Nakamura,Kobayashi,Kato,Yoshida,Yamada,Sasaki,Matsumoto,Inoue,Kimura,Hayashi,Shimizu,Mori,Abe,Ikeda,Hashimoto,Ishikawa,Ogawa,Fujita,Okada,Hasegawa' }),
  n({ id: 'SRB', nome: 'Sérvia', gent: 'sérvio', bandeira: ['#c6363c', '#0c4076', '#fff'], dir: 'h', pele: [18, 28, 26, 16, 9, 3, 0, 0, 0, 0], cabelo: [48, 38, 13, 1], cor: [16, 34, 28, 14, 7, 1], palpebra: 0.06, peso: 6,
    nomes: 'Marko,Nikola,Stefan,Luka,Miloš,Nemanja,Aleksandar,Uroš,Dušan,Filip,Vladimir,Bojan,Lazar,Ognjen,Veljko', sobrenomes: 'Jovanović,Petrović,Nikolić,Marković,Đorđević,Stojanović,Ilić,Stanković,Pavlović,Milošević,Živković,Tomić,Ristić,Lukić,Savić' }),
  n({ id: 'CRO', nome: 'Croácia', gent: 'croata', bandeira: ['#ff0000', '#fff', '#171796'], dir: 'h', pele: [18, 30, 26, 15, 8, 3, 0, 0, 0, 0], cabelo: [48, 38, 13, 1], cor: [12, 32, 30, 16, 9, 1], palpebra: 0.06, peso: 5,
    nomes: 'Ivan,Ante,Josip,Mateo,Marin,Tomislav,Dario,Petar,Domagoj,Karlo,Borna,Mislav,Toni,Zvonimir', sobrenomes: 'Horvat,Kovačević,Babić,Marić,Jurić,Novak,Knežević,Vuković,Matić,Božić,Perković,Šarić,Radić,Grgić,Pavić' }),
  n({ id: 'BIH', nome: 'Bósnia', gent: 'bósnio', bandeira: ['#002395', '#fecb00', '#002395'], dir: 'esp', pele: [16, 28, 27, 16, 9, 4, 0, 0, 0, 0], cabelo: [48, 38, 13, 1], cor: [16, 34, 28, 14, 7, 1], palpebra: 0.06, peso: 4,
    nomes: 'Amar,Haris,Edin,Dino,Armin,Kenan,Emir,Adnan,Mirza,Tarik,Benjamin,Nermin', sobrenomes: 'Hodžić,Hadžić,Delić,Begić,Mujić,Halilović,Suljić,Kovač,Alić,Omerović,Zukić,Salihović' }),
  n({ id: 'MNE', nome: 'Montenegro', gent: 'montenegrino', bandeira: ['#c40308', '#d3ae3b', '#c40308'], dir: 'esp', pele: [14, 27, 28, 17, 10, 4, 0, 0, 0, 0], cabelo: [46, 38, 15, 1], cor: [20, 36, 26, 12, 5, 1], palpebra: 0.05, peso: 3,
    nomes: 'Vuk,Danilo,Balša,Igor,Milan,Andrija,Luka,Savo,Novak,Petar', sobrenomes: 'Radulović,Vujović,Popović,Bulatović,Perović,Đukanović,Raičević,Šćepanović,Marušić' }),
  n({ id: 'ALB', nome: 'Albânia', gent: 'albanês', bandeira: ['#e41e20', '#111', '#e41e20'], dir: 'v', pele: [12, 26, 28, 18, 11, 5, 0, 0, 0, 0], cabelo: [46, 38, 15, 1], cor: [22, 36, 25, 11, 5, 1], palpebra: 0.05, peso: 3,
    nomes: 'Arben,Ardit,Endri,Klaus,Erion,Bledar,Gentian,Altin,Kristi,Florian', sobrenomes: 'Hoxha,Shehu,Krasniqi,Gashi,Berisha,Leka,Dervishi,Basha,Kola,Marku' }),
  n({ id: 'COL', nome: 'Colômbia', gent: 'colombiano', bandeira: ['#fcd116', '#003893', '#ce1126'], dir: 'h', pele: [2, 5, 11, 15, 17, 15, 13, 11, 7, 4], cabelo: [24, 28, 25, 23], cor: [50, 34, 11, 3, 2, 0], palpebra: 0.14, peso: 6,
    nomes: 'Andrés,Juan,Camilo,Sebastián,Yeison,Jhon,Daniel,Duván,Mateo,Brayan,Stiven,Carlos,Wilmar', sobrenomes: 'Rodríguez,Gómez,Mosquera,Moreno,Ríos,Cuesta,Palacios,Valencia,Restrepo,Hinestroza,Zapata,Murillo,Ospina,Cárdenas' }),
  n({ id: 'ARG', nome: 'Argentina', gent: 'argentino', bandeira: ['#74acdf', '#fff', '#74acdf'], dir: 'h', pele: [8, 18, 25, 21, 14, 8, 4, 1, 1, 0], cabelo: [38, 40, 19, 3], cor: [26, 38, 22, 8, 5, 1], palpebra: 0.09, peso: 4,
    nomes: 'Franco,Tomás,Facundo,Lautaro,Nicolás,Matías,Ezequiel,Agustín,Leandro,Joaquín,Ramiro,Gonzalo', sobrenomes: 'González,Fernández,López,Romero,Sosa,Benítez,Acosta,Medina,Herrera,Aguirre,Giménez,Cabrera,Ledesma,Peralta' }),
  n({ id: 'NGA', nome: 'Nigéria', gent: 'nigeriano', bandeira: ['#008751', '#fff', '#008751'], dir: 'v', pele: [0, 0, 0, 1, 2, 6, 14, 24, 30, 23], cabelo: [2, 4, 20, 74], cor: [84, 14, 1, 0, 1, 0], palpebra: 0.1, peso: 5,
    nomes: 'Chinedu,Emeka,Tunde,Samuel,Ifeanyi,Kelechi,Obinna,Sunday,David,Uche,Femi,Ahmed', sobrenomes: 'Okafor,Adeyemi,Balogun,Eze,Nwankwo,Obi,Adebayo,Musa,Okoro,Chukwu,Bello,Ogunleye' }),
  n({ id: 'GHA', nome: 'Gana', gent: 'ganês', bandeira: ['#ce1126', '#fcd116', '#006b3f'], dir: 'h', pele: [0, 0, 0, 1, 2, 5, 13, 24, 31, 24], cabelo: [2, 4, 18, 76], cor: [85, 13, 1, 0, 1, 0], palpebra: 0.1, peso: 4,
    nomes: 'Kwame,Kofi,Kwesi,Emmanuel,Yaw,Richmond,Isaac,Prince,Abdul,Ebenezer', sobrenomes: 'Mensah,Owusu,Boateng,Asante,Appiah,Osei,Agyeman,Addo,Amoah,Acheampong,Tetteh' }),
  n({ id: 'AUS', nome: 'Austrália', gent: 'australiano', bandeira: ['#00247d', '#fff', '#cf142b'], dir: 'esp', pele: [22, 26, 19, 12, 8, 5, 3, 2, 2, 1], cabelo: [44, 36, 15, 5], cor: [14, 26, 24, 17, 14, 5], palpebra: 0.13, peso: 4,
    nomes: 'Jack,Liam,Connor,Mitch,Josh,Ryan,Harrison,Daniel,Nathan,Cameron,Aiden,Lachlan', sobrenomes: 'Wilson,Taylor,Murray,Bennett,Kelly,Campbell,Hughes,Nguyen,Doyle,Papadopoulos,Mitchell,Fraser' }),
  n({ id: 'UZB', nome: 'Uzbequistão', gent: 'uzbeque', bandeira: ['#0099b5', '#fff', '#1eb53a'], dir: 'h', pele: [6, 16, 25, 23, 17, 9, 4, 0, 0, 0], cabelo: [58, 31, 10, 1], cor: [46, 36, 13, 4, 1, 0], palpebra: 0.4, peso: 4,
    nomes: 'Jasur,Otabek,Sardor,Rustam,Bobur,Azizbek,Doston,Sherzod,Ulugbek,Farrukh', sobrenomes: 'Karimov,Rakhimov,Yusupov,Tursunov,Abdullaev,Ismoilov,Nazarov,Umarov,Saidov,Ergashev' }),
  n({ id: 'JOR', nome: 'Jordânia', gent: 'jordaniano', bandeira: ['#111', '#fff', '#007a3d'], dir: 'h', pele: [2, 9, 19, 23, 21, 14, 8, 3, 1, 0], cabelo: [30, 42, 24, 4], cor: [48, 36, 12, 3, 1, 0], palpebra: 0.07, peso: 3,
    nomes: 'Omar,Yazan,Ali,Khaled,Tariq,Hamza,Ahmad,Mahmoud,Zaid,Laith', sobrenomes: 'Haddad,Khalil,Mansour,Saleh,Nasser,Obeidat,Rawashdeh,Awad,Shami,Qasem' }),
  n({ id: 'POR', nome: 'Portugal', gent: 'português', bandeira: ['#046a38', '#da291c', '#da291c'], dir: 'v', pele: [9, 20, 24, 18, 11, 6, 4, 4, 3, 1], cabelo: [38, 36, 18, 8], cor: [24, 40, 22, 8, 5, 1], palpebra: 0.07, peso: 4,
    nomes: 'João,Tiago,Diogo,Gonçalo,Rúben,Nuno,André,Bernardo,Fábio,Miguel,Hélder,Duarte', sobrenomes: 'Sousa,Correia,Pinto,Lopes,Marques,Fonseca,Tavares,Neves,Coelho,Mendes,Semedo,Varela,Simões' }),
  n({ id: 'SWE', nome: 'Suécia', gent: 'sueco', bandeira: ['#006aa7', '#fecc02', '#006aa7'], dir: 'esp', pele: [30, 27, 15, 8, 5, 4, 3, 3, 3, 2], cabelo: [50, 30, 12, 8], cor: [12, 18, 20, 20, 25, 5], palpebra: 0.1, peso: 2,
    nomes: 'Erik,Oscar,Viktor,Gustav,Anton,Elias,Isak,Emil,Filip,Simon', sobrenomes: 'Andersson,Johansson,Karlsson,Nilsson,Lindberg,Berg,Sandström,Ekström,Holm,Diallo,Hassan' }),
  n({ id: 'FRA', nome: 'França', gent: 'francês', bandeira: ['#0055a4', '#fff', '#ef4135'], dir: 'v', pele: [11, 16, 14, 11, 9, 9, 9, 8, 8, 5], cabelo: [28, 28, 20, 24], cor: [34, 30, 19, 9, 6, 2], palpebra: 0.09, peso: 3,
    nomes: 'Mathis,Hugo,Théo,Enzo,Yanis,Moussa,Antoine,Julien,Karim,Ibrahim,Bastien,Kévin', sobrenomes: 'Martin,Bernard,Dubois,Moreau,Traoré,Laurent,Diarra,Lefèvre,Garnier,Cissé,Benali,Rousseau,Konaté' }),
].map((x) => [x.id, x]));

// Sílabas usadas para montar nomes coreanos
const S1 = 'Min,Ji,Seung,Jun,Hyun,Dong,Sang,Young,Jae,Tae,Woo,Sung,Kyung,Jin,Ki,Do,Si,Ha,Yu,Eun,In,Chan,Gun,Hee,Seong,Beom,Won,Kwang,Byung,Chang,Myung,Yong,Ho,Ye,Su,Seo,Ro,Han'.split(',');
const S2 = 'jun,woo,ho,hyun,min,soo,seok,jin,gyu,hwan,bin,seong,hoon,young,won,ki,jae,il,geun,chan,hyuk,sik,tae,pyo,wook,yeol,kyu,seo,han,ryul,beom,do,san,gyeom,cheol,mo'.split(',');
/** Combinações sorteáveis que coincidiriam com atletas muito conhecidos: são trocadas. */
const EVITAR = new Set(['Son Heung-min', 'Kim Min-jae', 'Lee Kang-in', 'Hwang Hee-chan', 'Park Ji-sung', 'Cho Gue-sung', 'Hwang In-beom', 'Lee Jae-sung', 'Kim Seung-gyu', 'Cho Hyun-woo', 'Kim Young-gwon', 'Lee Seung-woo', 'Ki Sung-yueng', 'Lee Dong-gook', 'Lee Chung-yong', 'Na Sang-ho', 'Kim Jin-su', 'Seol Young-woo', 'Yang Min-hyuk', 'Oh Hyun-gyu', 'Bae Jun-ho', 'Park Yong-woo', 'Joo Min-kyu', 'Um Won-sang', 'Moon Seon-min', 'Kim Do-hoon', 'Lucas Lima', 'Bruno Fernandes', 'João Félix', 'Rúben Neves', 'Gonçalo Ramos', 'Takumi Minamino', 'Yuto Nagatomo']);

export function gerarNome(r: Rng, nat: string): string {
  const N = NACOES[nat];
  for (let i = 0; i < 12; i++) {
    const sob = r.pick(N.sobrenomes.split(','));
    let nome: string;
    if (nat === 'KOR') {
      const a = r.pick(S1); let b = r.pick(S2);
      while (b === a.toLowerCase()) b = r.pick(S2);
      nome = r.chance(0.04) ? `${sob} ${a}` : `${sob} ${a}-${b}`;
    } else {
      const p = r.pick(N.nomes.split(','));
      nome = nat === 'BRA' && r.chance(0.28) ? p : `${p} ${sob}`;
    }
    if (!EVITAR.has(nome)) return nome;
  }
  return 'Han Byeol';
}
export const sortearNacao = (r: Rng) => r.weighted(Object.values(NACOES).filter((x) => x.peso > 0).map((x) => [x.id, x.peso] as const));
/** Nome curto para gramado e listas. */
export function nomeCurto(nome: string, nat: string) {
  const p = nome.split(' ');
  if (p.length === 1) return nome;
  return nat === 'KOR' ? nome : `${p[0][0]}. ${p.slice(1).join(' ')}`;
}
