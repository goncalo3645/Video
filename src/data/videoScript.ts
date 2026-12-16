export type ChapterId =
  | 'intro'
  | 'campeonato'
  | 'europa'
  | 'trinta_anos'
  | 'adeptos'
  | 'formacao'
  | 'desempate'
  | 'outro';

export type ClubId = 'benfica' | 'porto' | 'sporting';

export interface ScoreState {
  benfica: number;
  porto: number;
  sporting: number;
}

export interface ChapterMeta {
  id: ChapterId;
  index: string;
  title: string;
  shortTitle: string;
  start: number;
  end: number;
}

export interface ScriptBeat {
  id: string;
  chapterId: ChapterId;
  visualCue: string;
  start: number;
  end: number;
  text: string;
  scores: ScoreState;
  scoreFlash?: ClubId | null;
}

export const SCRIPT_BEATS: ScriptBeat[] = [
  // 1. INTRO (0 - 51s)
  {
    id: 'intro-1',
    chapterId: 'intro',
    visualCue: 'intro-hook',
    start: 0,
    end: 8.5,
    text: 'Há uma pergunta que já estragou jantares de Natal, amizades de infância e pelo menos um casamento: qual é o maior clube de Portugal?',
    scores: { benfica: 0, porto: 0, sporting: 0 },
  },
  {
    id: 'intro-2',
    chapterId: 'intro',
    visualCue: 'intro-stereotypes',
    start: 8.5,
    end: 18.0,
    text: 'O benfiquista responde antes de acabares a frase. O portista pergunta: «Maior em quê?» E o sportinguista diz que há coisas que não se medem em troféus.',
    scores: { benfica: 0, porto: 0, sporting: 0 },
  },
  {
    id: 'intro-3',
    chapterId: 'intro',
    visualCue: 'intro-premise',
    start: 18.0,
    end: 31.0,
    text: 'Hoje vamos medi-las na mesma. Cinco critérios, um ponto por cada um, e no fim um veredicto. Sem «mística», sem «raça» e sem aquele tio que viu o Eusébio jogar e nunca mais aceitou outro argumento.',
    scores: { benfica: 0, porto: 0, sporting: 0 },
  },
  {
    id: 'intro-4',
    chapterId: 'intro',
    visualCue: 'intro-rules',
    start: 31.0,
    end: 48.0,
    text: 'E as regras ficam definidas já, para ninguém dizer que mudámos a meio. Os cinco critérios são: história no campeonato, Europa e mundo, os últimos trinta anos, a força dos adeptos e a formação. Se houver empate, desempata o total de títulos oficiais.',
    scores: { benfica: 0, porto: 0, sporting: 0 },
  },
  {
    id: 'intro-5',
    chapterId: 'intro',
    visualCue: 'intro-start',
    start: 48.0,
    end: 51.0,
    text: 'Acabou a introdução. Vamos a contas.',
    scores: { benfica: 0, porto: 0, sporting: 0 },
  },

  // 2. CAMPEONATO (51 - 104s)
  {
    id: 'camp-1',
    chapterId: 'campeonato',
    visualCue: 'camp-intro',
    start: 51.0,
    end: 68.0,
    text: 'Começamos pela prova que define uma época inteira: o campeonato. Não se ganha com uma noite inspirada nem com um sorteio simpático. Ganha-se ao longo de meses, à chuva, em campos difíceis, com lesões e com árbitros que, curiosamente, prejudicam sempre o teu clube e nunca os outros.',
    scores: { benfica: 0, porto: 0, sporting: 0 },
  },
  {
    id: 'camp-2',
    chapterId: 'campeonato',
    visualCue: 'camp-numbers',
    start: 68.0,
    end: 75.0,
    text: 'Benfica: 38 campeonatos. Porto: 31. Sporting: 21.',
    scores: { benfica: 0, porto: 0, sporting: 0 },
  },
  {
    id: 'camp-3',
    chapterId: 'campeonato',
    visualCue: 'camp-60s70s',
    start: 75.0,
    end: 87.0,
    text: 'Aqui não há grande discussão. O Benfica tem sete de vantagem sobre o Porto e quase o dobro do Sporting. Durante décadas, sobretudo nos anos 60 e 70, ser campeão em Portugal era quase uma rotina para os lados da Luz.',
    scores: { benfica: 0, porto: 0, sporting: 0 },
  },
  {
    id: 'camp-4',
    chapterId: 'campeonato',
    visualCue: 'camp-bw',
    start: 87.0,
    end: 97.0,
    text: 'O portista vai dizer que muitos desses títulos são do tempo da televisão a preto e branco. É verdade. Mas contam. A história não perde validade só porque a imagem tem pouca qualidade.',
    scores: { benfica: 0, porto: 0, sporting: 0 },
  },
  {
    id: 'camp-5',
    chapterId: 'campeonato',
    visualCue: 'camp-point',
    start: 97.0,
    end: 104.0,
    text: 'Primeiro ponto para o Benfica. Marcador: Benfica 1, Porto 0, Sporting 0.',
    scores: { benfica: 1, porto: 0, sporting: 0 },
    scoreFlash: 'benfica',
  },

  // 3. EUROPA E MUNDO (104 - 189s)
  {
    id: 'euro-1',
    chapterId: 'europa',
    visualCue: 'euro-intro',
    start: 104.0,
    end: 110.0,
    text: 'Ganhar em casa é importante. Mas quando se fala em grandeza, há sempre a pergunta: e lá fora?',
    scores: { benfica: 1, porto: 0, sporting: 0 },
  },
  {
    id: 'euro-2',
    chapterId: 'europa',
    visualCue: 'euro-porto',
    start: 110.0,
    end: 132.0,
    text: 'O Porto tem sete títulos internacionais. Duas vezes campeão europeu, em 1987 e 2004. Uma Taça UEFA, uma Liga Europa, uma Supertaça Europeia e duas Taças Intercontinentais. E não foram todos na mesma geração: há um Porto europeu nos anos 80, outro nos anos 2000 e outro em 2011.',
    scores: { benfica: 1, porto: 0, sporting: 0 },
  },
  {
    id: 'euro-3',
    chapterId: 'europa',
    visualCue: 'euro-benfica',
    start: 132.0,
    end: 152.0,
    text: 'O Benfica tem as duas Taças dos Campeões Europeus, em 1961 e 1962. E foram enormes: um clube português no topo da Europa, duas vezes seguidas. Mas depois disso vieram oito finais europeias, e oito derrotas. Cinco na Taça dos Campeões, uma na Taça UEFA e duas na Liga Europa.',
    scores: { benfica: 1, porto: 0, sporting: 0 },
  },
  {
    id: 'euro-4',
    chapterId: 'europa',
    visualCue: 'euro-guttmann',
    start: 152.0,
    end: 168.0,
    text: 'É aqui que entra a famosa maldição de Béla Guttmann, o treinador que saiu em 1962 e que, segundo a lenda, garantiu que o clube não voltaria a ganhar na Europa durante cem anos. Cada um acredita no que quiser. Os resultados, até agora, não têm ajudado os céticos.',
    scores: { benfica: 1, porto: 0, sporting: 0 },
  },
  {
    id: 'euro-5',
    chapterId: 'europa',
    visualCue: 'euro-sporting',
    start: 168.0,
    end: 182.0,
    text: 'O Sporting tem a Taça das Taças de 1964, com o célebre canto direto de Morais. E tem a ferida de 2005: final da Taça UEFA no próprio estádio, a ganhar ao intervalo, e derrota por 3–1 contra o CSKA de Moscovo.',
    scores: { benfica: 1, porto: 0, sporting: 0 },
  },
  {
    id: 'euro-6',
    chapterId: 'europa',
    visualCue: 'euro-point',
    start: 182.0,
    end: 189.0,
    text: 'Ponto claro para o Porto. Marcador: Benfica 1, Porto 1, Sporting 0.',
    scores: { benfica: 1, porto: 1, sporting: 0 },
    scoreFlash: 'porto',
  },

  // 4. ÚLTIMOS 30 ANOS (189 - 253s)
  {
    id: '30y-1',
    chapterId: 'trinta_anos',
    visualCue: '30y-intro',
    start: 189.0,
    end: 200.0,
    text: 'Um clube grande não vive só de memórias. Por isso, olhamos para os últimos trinta campeonatos, de 1996–97 até 2025–26. É o futebol que a maioria de quem está a ver este vídeo viveu.',
    scores: { benfica: 1, porto: 1, sporting: 0 },
  },
  {
    id: '30y-2',
    chapterId: 'trinta_anos',
    visualCue: '30y-grid',
    start: 200.0,
    end: 209.0,
    text: 'Porto: 16. Benfica: 8. Sporting: 5. E o outro foi para o Boavista, que merece sempre ser lembrado.',
    scores: { benfica: 1, porto: 1, sporting: 0 },
  },
  {
    id: '30y-3',
    chapterId: 'trinta_anos',
    visualCue: '30y-porto-dominance',
    start: 209.0,
    end: 219.0,
    text: 'O Porto ganhou mais de metade. Teve um pentacampeonato nos anos 90 e um tetracampeonato entre 2006 e 2009. É o dobro do Benfica no mesmo período.',
    scores: { benfica: 1, porto: 1, sporting: 0 },
  },
  {
    id: '30y-4',
    chapterId: 'trinta_anos',
    visualCue: '30y-sporting-surge',
    start: 219.0,
    end: 233.0,
    text: 'Agora, justiça seja feita ao Sporting. Se apertarmos a janela para as últimas seis épocas, o campeão dessa amostra é ele: três títulos, contra dois do Porto e um do Benfica. Depois de dezanove anos de espera, os leões voltaram mesmo.',
    scores: { benfica: 1, porto: 1, sporting: 0 },
  },
  {
    id: '30y-5',
    chapterId: 'trinta_anos',
    visualCue: '30y-benfica-2026',
    start: 233.0,
    end: 244.0,
    text: 'E o Benfica teve em 2025–26 uma das épocas mais estranhas de que há memória: não perdeu um único jogo no campeonato e acabou em terceiro. Onze empates explicam muita coisa.',
    scores: { benfica: 1, porto: 1, sporting: 0 },
  },
  {
    id: '30y-6',
    chapterId: 'trinta_anos',
    visualCue: '30y-point',
    start: 244.0,
    end: 253.0,
    text: 'Mas o critério são trinta anos, e definimo-lo antes de começar. Marcador: Porto 2, Benfica 1, Sporting 0.',
    scores: { benfica: 1, porto: 2, sporting: 0 },
    scoreFlash: 'porto',
  },

  // 5. FORÇA DOS ADEPTOS (253 - 332s)
  {
    id: 'fans-1',
    chapterId: 'adeptos',
    visualCue: 'fans-intro',
    start: 253.0,
    end: 259.0,
    text: 'Um clube sem adeptos é só uma empresa com um relvado. E aqui os números mudam a conversa.',
    scores: { benfica: 1, porto: 2, sporting: 0 },
  },
  {
    id: 'fans-2',
    chapterId: 'adeptos',
    visualCue: 'fans-socios',
    start: 259.0,
    end: 278.0,
    text: 'Em sócios, o Benfica anunciou 321 438 em novembro de 2026, depois de uma renumeração. O Sporting ultrapassou os 200 mil em setembro. O Porto anunciava cerca de 187 500 em outubro, e tem vindo a crescer muito depressa.',
    scores: { benfica: 1, porto: 2, sporting: 0 },
  },
  {
    id: 'fans-3',
    chapterId: 'adeptos',
    visualCue: 'fans-stadiums',
    start: 278.0,
    end: 292.0,
    text: 'Nas bancadas, a Luz teve uma média de quase 59 mil pessoas em 2024–25. É outra escala. O Dragão, justiça lhe seja feita, anda muito cheio e esgotou os lugares anuais em 2025–26.',
    scores: { benfica: 1, porto: 2, sporting: 0 },
  },
  {
    id: 'fans-4',
    chapterId: 'adeptos',
    visualCue: 'fans-intercampus',
    start: 292.0,
    end: 306.0,
    text: 'E no país inteiro? Uma sondagem da Intercampus, de 2019, dava 46% ao Benfica, cerca de 25% ao Porto e 24% ao Sporting. Já tem uns anos, mas a diferença é grande.',
    scores: { benfica: 1, porto: 2, sporting: 0 },
  },
  {
    id: 'fans-5',
    chapterId: 'adeptos',
    visualCue: 'fans-pitagorica',
    start: 306.0,
    end: 324.0,
    text: 'Há, no entanto, um detalhe delicioso. Numa sondagem da Pitagórica de 2025, feita só no concelho de Lisboa, o Sporting aparecia à frente do Benfica. E no concelho do Porto, o FC Porto dominava com 63%. Ou seja: cada um é rei nalgum sítio. O Benfica é rei no conjunto.',
    scores: { benfica: 1, porto: 2, sporting: 0 },
  },
  {
    id: 'fans-6',
    chapterId: 'adeptos',
    visualCue: 'fans-point',
    start: 324.0,
    end: 332.0,
    text: 'Ponto para o Benfica, sem precisar de prolongamento. Marcador: Benfica 2, Porto 2, Sporting 0.',
    scores: { benfica: 2, porto: 2, sporting: 0 },
    scoreFlash: 'benfica',
  },

  // 6. FORMAÇÃO (332 - 393s)
  {
    id: 'acad-1',
    chapterId: 'formacao',
    visualCue: 'acad-intro',
    start: 332.0,
    end: 337.0,
    text: 'Falta saber quem dá mais ao futebol. Não quem compra melhor: quem forma.',
    scores: { benfica: 2, porto: 2, sporting: 0 },
  },
  {
    id: 'acad-2',
    chapterId: 'formacao',
    visualCue: 'acad-ballondor',
    start: 337.0,
    end: 345.0,
    text: 'O Sporting formou Luís Figo e Cristiano Ronaldo. Entre os dois somam seis Bolas de Ouro. Não há outro clube português que se aproxime disto.',
    scores: { benfica: 2, porto: 2, sporting: 0 },
  },
  {
    id: 'acad-3',
    chapterId: 'formacao',
    visualCue: 'acad-euro2016',
    start: 345.0,
    end: 356.0,
    text: 'E não são só as duas estrelas. Na final do Euro 2016, o maior momento da história do futebol português, dez dos catorze jogadores utilizados por Portugal tinham passado pela formação do Sporting.',
    scores: { benfica: 2, porto: 2, sporting: 0 },
  },
  {
    id: 'acad-4',
    chapterId: 'formacao',
    visualCue: 'acad-seixal',
    start: 356.0,
    end: 374.0,
    text: 'O benfiquista vai lembrar, e com razão, que o Seixal se tornou uma das academias mais rentáveis da Europa: Bernardo Silva, Rúben Dias, João Félix, João Neves. E vai lembrar o Eusébio, Bola de Ouro em 1965, que chegou do Sporting de Lourenço Marques. Essa parte talvez lembre mais baixinho.',
    scores: { benfica: 2, porto: 2, sporting: 0 },
  },
  {
    id: 'acad-5',
    chapterId: 'formacao',
    visualCue: 'acad-porto',
    start: 374.0,
    end: 381.0,
    text: 'O portista pode apresentar Vitinha e Diogo Costa. Mas, olhando para o conjunto da história, este ponto tem dono.',
    scores: { benfica: 2, porto: 2, sporting: 0 },
  },
  {
    id: 'acad-6',
    chapterId: 'formacao',
    visualCue: 'acad-point',
    start: 381.0,
    end: 393.0,
    text: 'O Sporting marca. A única pena é que muitos desses talentos ganharam quase tudo depois de saírem de Alvalade. Marcador: Benfica 2, Porto 2, Sporting 1.',
    scores: { benfica: 2, porto: 2, sporting: 1 },
    scoreFlash: 'sporting',
  },

  // 7. DESEMPATE & VEREDICTO (393 - 454s)
  {
    id: 'ver-1',
    chapterId: 'desempate',
    visualCue: 'ver-tie',
    start: 393.0,
    end: 401.0,
    text: 'Benfica e Porto empatados. Era mais fácil acabar o vídeo aqui e deixar toda a gente meio satisfeita. Mas prometemos um veredicto.',
    scores: { benfica: 2, porto: 2, sporting: 1 },
  },
  {
    id: 'ver-2',
    chapterId: 'desempate',
    visualCue: 'ver-totals',
    start: 401.0,
    end: 415.0,
    text: 'Total de títulos oficiais. Porto: 88. Benfica: 86. Ou 87, se contarmos a Supertaça de 1980, que o clube reclama mas que a Federação considera oficiosa. Sporting: 57.',
    scores: { benfica: 2, porto: 2, sporting: 1 },
  },
  {
    id: 'ver-3',
    chapterId: 'desempate',
    visualCue: 'ver-ahead',
    start: 415.0,
    end: 420.0,
    text: 'Com 86 ou com 87, o resultado é o mesmo: o Porto está à frente.',
    scores: { benfica: 2, porto: 2, sporting: 1 },
  },
  {
    id: 'ver-4',
    chapterId: 'desempate',
    visualCue: 'ver-winner',
    start: 420.0,
    end: 431.0,
    text: 'Pelos critérios que definimos no início, o maior clube de Portugal é o Futebol Clube do Porto. Ganha na Europa, ganha nas últimas três décadas e ganha no total de troféus.',
    scores: { benfica: 2, porto: 2, sporting: 1 },
  },
  {
    id: 'ver-5',
    chapterId: 'desempate',
    visualCue: 'ver-nuance',
    start: 431.0,
    end: 447.0,
    text: 'Mas há uma diferença entre o maior palmarés e o maior clube em gente. Se para ti a grandeza são os adeptos, os sócios e os campeonatos de sempre, o Benfica tem argumentos muito fortes. E se é a capacidade de criar jogadores que mudam o futebol, ninguém em Portugal fez o que o Sporting fez.',
    scores: { benfica: 2, porto: 2, sporting: 1 },
  },
  {
    id: 'ver-6',
    chapterId: 'desempate',
    visualCue: 'ver-margin',
    start: 447.0,
    end: 454.0,
    text: 'E a margem é curta. São dois troféus. Uma boa época do Benfica pode obrigar-nos a gravar este vídeo outra vez.',
    scores: { benfica: 2, porto: 2, sporting: 1 },
  },

  // 8. OUTRO (454 - 482s)
  {
    id: 'outro-1',
    chapterId: 'outro',
    visualCue: 'outro-comments',
    start: 454.0,
    end: 467.0,
    text: 'Agora é a tua vez. Qual é o critério que faltou? Escreve nos comentários, mas traz números. «Porque sim» não conta, e «o meu avô dizia» também não. O melhor argumento aparece no próximo vídeo.',
    scores: { benfica: 2, porto: 2, sporting: 1 },
  },
  {
    id: 'outro-2',
    chapterId: 'outro',
    visualCue: 'outro-friends',
    start: 467.0,
    end: 478.0,
    text: 'E se tens um amigo benfiquista, envia-lhe isto com carinho. Se for portista, não precisas: ele já o está a partilhar. Se for sportinguista, diz-lhe que ganhou a formação. Ele vai ficar contente.',
    scores: { benfica: 2, porto: 2, sporting: 1 },
  },
  {
    id: 'outro-3',
    chapterId: 'outro',
    visualCue: 'outro-subscribe',
    start: 478.0,
    end: 482.0,
    text: 'Subscreve o canal. Até à próxima.',
    scores: { benfica: 2, porto: 2, sporting: 1 },
  },
];

export const TOTAL_DURATION = SCRIPT_BEATS[SCRIPT_BEATS.length - 1].end;

export const CHAPTERS: ChapterMeta[] = [
  { id: 'intro', index: '00', title: 'Introdução & Regras', shortTitle: 'Regras', start: 0, end: 51.0 },
  { id: 'campeonato', index: '01', title: 'História no Campeonato', shortTitle: 'Campeonato', start: 51.0, end: 104.0 },
  { id: 'europa', index: '02', title: 'Europa e Mundo', shortTitle: 'Europa', start: 104.0, end: 189.0 },
  { id: 'trinta_anos', index: '03', title: 'Últimos 30 Anos', shortTitle: '30 Anos', start: 189.0, end: 253.0 },
  { id: 'adeptos', index: '04', title: 'Força dos Adeptos', shortTitle: 'Adeptos', start: 253.0, end: 332.0 },
  { id: 'formacao', index: '05', title: 'Formação', shortTitle: 'Formação', start: 332.0, end: 393.0 },
  { id: 'desempate', index: '06', title: 'Desempate & Veredicto', shortTitle: 'Veredicto', start: 393.0, end: 454.0 },
  { id: 'outro', index: '07', title: 'Conclusão', shortTitle: 'Final', start: 454.0, end: TOTAL_DURATION },
];

export function getBeatAtTime(time: number): ScriptBeat {
  const clamped = Math.max(0, Math.min(time, TOTAL_DURATION - 0.001));
  return (
    SCRIPT_BEATS.find((b) => clamped >= b.start && clamped < b.end) ??
    SCRIPT_BEATS[SCRIPT_BEATS.length - 1]
  );
}

export function getChapterAtTime(time: number): ChapterMeta {
  const clamped = Math.max(0, Math.min(time, TOTAL_DURATION - 0.001));
  return (
    CHAPTERS.find((c) => clamped >= c.start && clamped < c.end) ??
    CHAPTERS[CHAPTERS.length - 1]
  );
}

export const CLUB_COLORS: Record<ClubId, { primary: string; soft: string; border: string; text: string; name: string; short: string }> = {
  benfica: {
    primary: '#E11D48',
    soft: 'rgba(225, 29, 72, 0.16)',
    border: 'rgba(225, 29, 72, 0.45)',
    text: '#FDA4AF',
    name: 'SL Benfica',
    short: 'SLB',
  },
  porto: {
    primary: '#2563EB',
    soft: 'rgba(37, 99, 235, 0.16)',
    border: 'rgba(37, 99, 235, 0.45)',
    text: '#93C5FD',
    name: 'FC Porto',
    short: 'FCP',
  },
  sporting: {
    primary: '#16A34A',
    soft: 'rgba(22, 163, 74, 0.16)',
    border: 'rgba(22, 163, 74, 0.45)',
    text: '#86EFAC',
    name: 'Sporting CP',
    short: 'SCP',
  },
};
