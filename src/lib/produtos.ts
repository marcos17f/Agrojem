/**
 * Catálogo: vem da API (Spring Boot + PostgreSQL, editado no painel /admin), no mesmo formato de sempre.
 * Os dados abaixo ficam como reserva (build sem API) e foram a origem do seed do banco.
 * Sem preço de propósito: produto agro de ticket alto fecha no WhatsApp.
 */
import { buscarApi } from "./api";
import { promocoesAtivas } from "./promocoes";


/** Slug da categoria. Era uma lista fixa; agora as categorias são cadastradas no painel. */
export type Categoria = string;
export type Divisao = "agrojem" | "multigraos";
export type Icone = "drone" | "bateria" | "helice" | "bico" | "controle" | "aspersor" | "cano" | "gota" | "relogio" | "gado" | "bomba" | "semente" | "tora" | "folha" | "software";

/** Foto ou vídeo (vídeo toca sozinho, sem som, em loop). */
export type Midia = { video: string; poster: string } | { imagem: string; alt: string };

/** Conteúdo da página "vitrine" no modelo das páginas de produto da DJI. */
export interface Vitrine {
  intro: string;
  cartoes: { titulo: string; subtitulo?: string; midia: Midia; largo?: boolean }[];
  faixa?: { rotulo: string; titulo: string; imagem: string };
  blocos: { titulo: string; texto: string; midia: Midia }[];
}

export interface Especificacao {
  rotulo: string;
  valor: string;
}

export interface Produto {
  slug: string;
  nome: string;
  categoria: Categoria;
  divisao: Divisao;
  marca: string;
  resumo: string;
  descricao: string;
  destaques: string[];
  especificacoes?: Especificacao[];
  imagem?: string;
  /** Foto de terceiros com licença livre: autor, licença e link da fonte (exigido pela licença). */
  credito?: { autor: string; licenca: string; fonte: string };
  /** Página "vitrine" dos drones: foto larga para o topo e vídeo de produto. */
  heroImagem?: string;
  video?: { src: string; poster: string };
  vitrine?: Vitrine;
  icone: Icone;
  selo?: string;
  /** Painel: até 6 fotos (a 1ª é a "imagem") e SEO opcional. */
  fotos?: { url: string; alt: string }[];
  metaTitulo?: string;
  metaDescricao?: string;
  /** Calculados ao carregar: nome da categoria e título da promoção ativa (selo no card). */
  categoriaNome?: string;
  promocao?: string;
}

const categoriasReserva: Record<Categoria, { nome: string; descricao: string }> = {
  drones: { nome: "Drones agrícolas", descricao: "Linha DJI Agras para pulverização, espalhamento e transporte." },
  "drones-profissionais": { nome: "Drones profissionais", descricao: "Mapeamento, monitoramento de lavoura e inspeção." },
  "pecas-drone": { nome: "Peças e acessórios de drone", descricao: "Baterias, carregadores, hélices, bicos e reposição." },
  geradores: { nome: "Geradores e carregamento", descricao: "Energia no campo para revezar baterias sem parar a operação." },
  softwares: { nome: "Softwares", descricao: "Mapeamento, modelos 3D e planejamento de voo." },
  irrigacao: { nome: "Irrigação", descricao: "Aspersores, tubos, conexões, automação e projetos completos." },
  insumos: { nome: "Insumos agrícolas", descricao: "Sementes e insumos para a sua safra." },
  madeira: { nome: "Eucalipto tratado", descricao: "Toras tratadas para cerca, curral e estrutura." },
};

const produtosReserva: Produto[] = [
  // ───────────── DRONES (Agrojem Drones · revenda DJI Agriculture) ─────────────
  {
    slug: "dji-agras-t100",
    nome: "DJI Agras T100",
    categoria: "drones",
    divisao: "agrojem",
    marca: "DJI Agriculture",
    selo: "Topo de linha",
    resumo: "O drone agrícola de maior capacidade da DJI, feito para grandes áreas e safras com prazo apertado.",
    descricao:
      "Projetado para grandes produtores e prestadores de serviço, o Agras T100 pulveriza, espalha e transporta carga. Ideal para quem precisa cobrir muitos hectares por dia com precisão e segurança.",
    destaques: ["Pulverização, espalhamento e içamento de carga", "Sistema de visão e radar para desvio de obstáculos", "Treinamento e pós-venda Agrojem"],
    especificacoes: [
      { rotulo: "Tanque de pulverização", valor: "100 L" },
      { rotulo: "Tanque de espalhamento", valor: "150 L" },
      { rotulo: "Içamento de carga", valor: "até 80 kg" },
      { rotulo: "Vazão de pulverização", valor: "até 40 L/min" },
    ],
    imagem: "/img/dji-agras-t100.webp",
    heroImagem: "/img/hero-agras-t100.webp",
    video: { src: "/video/agras-t100.mp4", poster: "/video/agras-t100-poster.webp" },
    icone: "drone",
  },
  {
    slug: "dji-agras-t70p",
    nome: "DJI Agras T70P",
    categoria: "drones",
    divisao: "agrojem",
    marca: "DJI Agriculture",
    selo: "Custo-benefício",
    resumo: "O equilíbrio entre capacidade e agilidade para médias e grandes propriedades.",
    descricao:
      "O T70P entrega o mesmo desempenho de pulverização e espalhamento do T100 num tamanho mais prático de transportar e operar. É o cavalo de batalha do dia a dia na fazenda.",
    destaques: ["Mesma vazão do T100 em corpo menor", "Função de içamento de carga", "Ótimo custo por hectare"],
    especificacoes: [
      { rotulo: "Tanque de pulverização", valor: "70 L" },
      { rotulo: "Tanque de espalhamento", valor: "100 L" },
      { rotulo: "Içamento de carga", valor: "até 65 kg" },
      { rotulo: "Vazão de pulverização", valor: "até 40 L/min" },
    ],
    imagem: "/img/dji-agras-t70p.webp",
    heroImagem: "/img/hero-agras-t70p.webp",
    video: { src: "/video/agras-t70p.mp4", poster: "/video/agras-t70p-poster.webp" },
    icone: "drone",
  },
  {
    slug: "dji-agras-t55",
    nome: "DJI Agras T55",
    categoria: "drones",
    divisao: "agrojem",
    marca: "DJI Agriculture",
    selo: "Lançamento",
    resumo: "A nova geração Agras: pulveriza e espalha com mais capacidade, sem complicar a operação.",
    descricao:
      "O T55 é o lançamento da DJI Agriculture para quem quer subir de nível na aplicação com drone. Pulverização e espalhamento no mesmo equipamento, com treinamento e pós-venda da Agrojem.",
    destaques: ["Pulverização e espalhamento", "Nova geração DJI Agras", "Treinamento e pós-venda Agrojem"],
    especificacoes: [
      { rotulo: "Tanque de pulverização", valor: "50 L" },
      { rotulo: "Vazão de pulverização", valor: "até 50 L/min" },
      { rotulo: "Espalhamento", valor: "55 kg" },
      { rotulo: "Vazão de espalhamento", valor: "até 400 kg/min" },
    ],
    vitrine: {
      intro:
        "Leve, intuitivo e pronto para o dia a dia da fazenda: o Agras T55 pulveriza com alta vazão, espalha sólidos com precisão e ainda transporta carga. Mais segurança em cada voo e um conjunto que cabe no planejamento do produtor.",
      cartoes: [
        { titulo: "Tanque de 50 L", subtitulo: "Vazão de até 50 L/min", largo: true, midia: { video: "/video/agras-t55-pulverizacao.mp4", poster: "/video/agras-t55-pulverizacao-poster.webp" } },
        { titulo: "55 kg de espalhamento", subtitulo: "Até 400 kg/min", midia: { imagem: "/img/hero-agras-t55.webp", alt: "DJI Agras T55 pousado ao lado da lavoura" } },
        { titulo: "Operação automática", subtitulo: "Planeja, voa e volta sozinho", midia: { video: "/video/agras-t55-automatico.mp4", poster: "/video/agras-t55-automatico-poster.webp" } },
        { titulo: "Estrutura leve", subtitulo: "Uma pessoa carrega e monta", largo: true, midia: { imagem: "/img/t55-transporte.webp", alt: "Operador tirando o DJI Agras T55 da caminhonete" } },
      ],
      faixa: { rotulo: "Fácil de usar", titulo: "Do primeiro voo à rotina da safra", imagem: "/img/t55-operador.webp" },
      blocos: [
        { titulo: "Facilita o transporte", texto: "Estrutura leve e prática: uma pessoa só tira o drone da caminhonete, monta e começa a operar, sem precisar de ajuda.", midia: { video: "/video/agras-t55.mp4", poster: "/video/agras-t55-poster.webp" } },
        { titulo: "Planejamento direto no controle", texto: "Defina a área, a dose e o tipo de aplicação na tela do controle. Com um toque o T55 segue a rota e volta sozinho quando o tanque ou a bateria acabam.", midia: { imagem: "/img/t55-controle.webp", alt: "Operador configurando a aplicação na tela do controle DJI" } },
        { titulo: "Aplicação uniforme no talhão", texto: "Alta vazão e faixa de aplicação estável para cobrir a lavoura por igual, do milho à soja, com menos retrabalho.", midia: { imagem: "/video/agras-t55-automatico-poster.webp", alt: "DJI Agras T55 aplicando sobre arrozal" } },
      ],
    },
    imagem: "/img/dji-agras-t55.webp",
    heroImagem: "/img/hero-agras-t55.webp",
    video: { src: "/video/agras-t55.mp4", poster: "/video/agras-t55-poster.webp" },
    icone: "drone",
  },
  {
    slug: "dji-agras-t25p",
    nome: "DJI Agras T25P",
    categoria: "drones",
    divisao: "agrojem",
    marca: "DJI Agriculture",
    selo: "Opera com 1 pessoa",
    resumo: "Compacto e dobrável: uma pessoa só monta, transporta e opera.",
    descricao:
      "O T25P é a porta de entrada para a pulverização com drone. Cabe na caminhonete, dobra em segundos e atende áreas menores, talhões recortados e serviços pontuais.",
    destaques: ["Design dobrável, fácil de transportar", "Espalhamento de sólidos de 25 kg", "Ideal para pequenas e médias áreas"],
    especificacoes: [
      { rotulo: "Carga de pulverização", valor: "20 kg" },
      { rotulo: "Espalhamento", valor: "25 kg" },
      { rotulo: "Vazão de pulverização", valor: "16 L/min" },
      { rotulo: "Tamanho de gota", valor: "50 – 500 μm" },
    ],
    imagem: "/img/dji-agras-t25p.webp",
    heroImagem: "/img/hero-agras-t25.webp",
    video: { src: "/video/agras-t25.mp4", poster: "/video/agras-t25-poster.webp" },
    icone: "drone",
  },

  // ───────────── DRONES PROFISSIONAIS ─────────────
  {
    slug: "dji-mavic-3-multispectral",
    nome: "DJI Mavic 3 Multispectral",
    categoria: "drones-profissionais",
    divisao: "agrojem",
    marca: "DJI Agriculture",
    selo: "Monitoramento de lavoura",
    resumo: "Drone compacto com câmera multiespectral para enxergar o vigor da lavoura antes do olho.",
    descricao:
      "O Mavic 3M combina câmera RGB e sensores multiespectrais para gerar mapas de vigor (NDVI) e de prescrição. Junto com o Agras, você aplica só onde precisa.",
    destaques: ["Mapas de vigor e prescrição", "Integra com a linha Agras", "Compacto, cabe na mochila"],
    especificacoes: [
      { rotulo: "Câmera RGB", valor: "4/3 CMOS, 20 MP" },
      { rotulo: "Sensores multiespectrais", valor: "4 bandas (G, R, RE, NIR)" },
      { rotulo: "Tempo de voo", valor: "até 43 min" },
    ],
    imagem: "/img/dji-mavic-3-multispectral.webp",
    credito: { autor: "ZLEA", licenca: "CC BY-SA 4.0", fonte: "https://commons.wikimedia.org/w/index.php?curid=155597163" },
    icone: "drone",
  },
  {
    slug: "dji-mavic-3-enterprise",
    nome: "DJI Mavic 3 Enterprise",
    categoria: "drones-profissionais",
    divisao: "agrojem",
    marca: "DJI Enterprise",
    resumo: "Mapeamento e topografia com precisão, num drone que uma pessoa leva e opera.",
    descricao:
      "Indicado para levantamento de áreas, curvas de nível, projetos de irrigação e acompanhamento de obras. Com o módulo RTK, dispensa boa parte dos pontos de controle.",
    destaques: ["Mapeamento 2D e 3D", "Compatível com módulo RTK", "Ótimo para projetos de irrigação"],
    especificacoes: [
      { rotulo: "Câmera", valor: "4/3 CMOS, 20 MP, obturador mecânico" },
      { rotulo: "Tempo de voo", valor: "até 45 min" },
    ],
    imagem: "/img/dji-mavic-3-enterprise.webp",
    credito: { autor: "ZLEA", licenca: "CC BY-SA 4.0", fonte: "https://commons.wikimedia.org/wiki/File:DJI_M3T_Mavic_3T_Thermal_(FA3TEKXHYY)_(4-9-2024).jpg" },
    icone: "drone",
  },
  {
    slug: "dji-matrice-350-rtk",
    nome: "DJI Matrice 350 RTK",
    categoria: "drones-profissionais",
    divisao: "agrojem",
    marca: "DJI Enterprise",
    resumo: "Plataforma robusta para inspeção, LiDAR e câmera térmica.",
    descricao:
      "Drone industrial com cargas intercambiáveis (zoom, térmica, LiDAR). Para inspeção de redes, silos e pivôs e para levantamentos de alta precisão.",
    destaques: ["Cargas intercambiáveis", "Resistente a chuva e poeira", "RTK integrado"],
    especificacoes: [
      { rotulo: "Tempo de voo", valor: "até 55 min" },
      { rotulo: "Proteção", valor: "IP55" },
    ],
    imagem: "/img/dji-matrice-350-rtk.webp",
    credito: { autor: "Superbass", licenca: "CC BY-SA 4.0", fonte: "https://commons.wikimedia.org/wiki/File:2025-07-10-Waldbrand%C3%BCbung-3630.jpg" },
    icone: "drone",
  },

  // ───────────── PEÇAS E ACESSÓRIOS DE DRONE ─────────────
  {
    slug: "baterias-inteligentes-dji-agras",
    nome: "Baterias inteligentes DJI Agras",
    categoria: "pecas-drone",
    divisao: "agrojem",
    marca: "DJI Agriculture",
    resumo: "Baterias originais para manter o drone voando o dia todo, sem parar a operação.",
    descricao: "Baterias de voo originais para a linha Agras. Informe o modelo do seu drone e indicamos a bateria e a quantidade ideal para o seu ciclo de trabalho.",
    destaques: ["Peça original DJI", "Compatibilidade conferida pelo modelo", "Orientação de ciclo de carga"],
    imagem: "/img/ilustracoes/baterias-inteligentes-dji-agras.svg",
    icone: "bateria",
  },
  {
    slug: "carregadores-e-geradores",
    nome: "Carregadores e geradores",
    categoria: "geradores",
    divisao: "agrojem",
    marca: "DJI Agriculture",
    resumo: "Carregamento rápido no campo para revezar baterias sem perder tempo.",
    descricao: "Carregadores rápidos e geradores inversores para operação a campo. Dimensionamos o conjunto conforme o número de baterias e o ritmo da sua equipe.",
    destaques: ["Carregamento rápido", "Dimensionado para o seu ritmo", "Ideal para operação longe da sede"],
    imagem: "/img/ilustracoes/carregadores-e-geradores.svg",
    icone: "bateria",
  },
  {
    slug: "helices-dji-agras",
    nome: "Hélices e braços",
    categoria: "pecas-drone",
    divisao: "agrojem",
    marca: "DJI Agriculture",
    resumo: "Reposição de hélices, braços e componentes estruturais.",
    descricao: "Hélices e peças estruturais de reposição para a linha Agras. Troca rápida para o drone voltar ao trabalho no mesmo dia.",
    destaques: ["Reposição rápida", "Peças originais", "Instalação na loja"],
    imagem: "/img/helices-dji-agras.webp",
    credito: { autor: "Blervis", licenca: "CC0", fonte: "https://commons.wikimedia.org/wiki/File:DJI_Agras_T50_on_ground.jpg" },
    icone: "helice",
  },
  {
    slug: "bicos-e-atomizadores",
    nome: "Bicos, atomizadores e bombas",
    categoria: "pecas-drone",
    divisao: "agrojem",
    marca: "DJI Agriculture",
    resumo: "Bicos e atomizadores para manter a gota certa em cada aplicação.",
    descricao: "Componentes do sistema de pulverização: bicos, atomizadores centrífugos, bombas e mangueiras. Manutenção preventiva evita falha de aplicação no meio da safra.",
    destaques: ["Aplicação uniforme", "Manutenção preventiva", "Peças para toda a linha Agras"],
    imagem: "/img/bicos-e-atomizadores.webp",
    credito: { autor: "Blervis", licenca: "CC0", fonte: "https://commons.wikimedia.org/wiki/File:DJI_Agras_T50_demonstrating_sprayers_in_flight.jpg" },
    icone: "bico",
  },
  {
    slug: "controles-e-radios",
    nome: "Controles remotos e rádios",
    categoria: "pecas-drone",
    divisao: "agrojem",
    marca: "DJI Agriculture",
    resumo: "Controles, rádios e acessórios de comunicação.",
    descricao: "Controles remotos, estações e acessórios de comunicação para a operação com drones Agras.",
    destaques: ["Compatível com a linha Agras", "Configuração na loja", "Suporte técnico"],
    imagem: "/img/ilustracoes/controles-e-radios.svg",
    icone: "controle",
  },

  // ───────────── GERADORES E SOFTWARES ─────────────
  {
    slug: "gerador-inversor-dji",
    nome: "Gerador inversor multifuncional DJI",
    categoria: "geradores",
    divisao: "agrojem",
    marca: "DJI Agriculture",
    resumo: "Gerador feito para a linha Agras: carrega as baterias no ritmo da operação.",
    descricao:
      "Gerador inversor da própria DJI, pensado para o ritmo de trabalho dos Agras. Informe o modelo do seu drone e indicamos o gerador e o número de baterias para voar sem pausa.",
    destaques: ["Compatibilidade conferida pelo modelo", "Carregamento rápido", "Feito para operar longe da sede"],
    imagem: "/img/ilustracoes/gerador-inversor-dji.svg",
    icone: "bateria",
  },
  {
    slug: "dji-terra",
    nome: "DJI Terra",
    categoria: "softwares",
    divisao: "agrojem",
    marca: "DJI Enterprise",
    selo: "Licença anual ou perpétua",
    resumo: "Transforma as fotos do drone em mapas, ortomosaicos e modelos 3D.",
    descricao:
      "Software de mapeamento da DJI para processar voos do Mavic 3 e da linha Matrice. Gera ortomosaico, modelo de elevação e mapas multiespectrais. Versões Pro e Electricity.",
    destaques: ["Ortomosaico e modelo 3D", "Mapas de vigor (multiespectral)", "Licença anual ou perpétua"],
    imagem: "/img/ilustracoes/dji-terra.svg",
    icone: "software",
  },
  {
    slug: "pix4d",
    nome: "Pix4D",
    categoria: "softwares",
    divisao: "agrojem",
    marca: "Pix4D",
    resumo: "Fotogrametria profissional para topografia, agricultura e obras.",
    descricao: "Suíte de fotogrametria compatível com diversos drones. Indicamos a versão certa (Mapper, Fields) para o seu tipo de trabalho.",
    destaques: ["Compatível com vários drones", "Versões para campo e escritório", "Orientação na escolha da licença"],
    imagem: "/img/ilustracoes/pix4d.svg",
    icone: "software",
  },

  // ───────────── IRRIGAÇÃO (Multigrãos Irrigação) ─────────────
  {
    slug: "aspersores-senninger",
    nome: "Aspersores Senninger",
    categoria: "irrigacao",
    divisao: "multigraos",
    marca: "Senninger",
    selo: "Revenda autorizada",
    resumo: "Aspersores de baixa pressão e alto desempenho para lavoura e pivô.",
    descricao: "Somos revenda autorizada Senninger. Aspersores de baixa pressão que distribuem a água de forma uniforme, gastam menos energia e duram mais.",
    destaques: ["Baixa pressão, menos energia", "Distribuição uniforme", "Garantia de fábrica"],
    imagem: "/img/aspersores-senninger.webp",
    icone: "aspersor",
  },
  {
    slug: "aspersores-para-gramado",
    nome: "Aspersores para gramado",
    categoria: "irrigacao",
    divisao: "multigraos",
    marca: "Rain Bird",
    resumo: "Rotores e sprays escamoteáveis para jardins, campos e áreas de lazer.",
    descricao: "Aspersores de alta performance para gramados, jardins, campos de futebol e condomínios. Fazemos o projeto para o verde ficar uniforme o ano todo.",
    destaques: ["Escamoteáveis", "Ajuste de ângulo e alcance", "Projeto paisagístico"],
    imagem: "/img/aspersores-para-gramado.webp",
    credito: { autor: "Ildar Sagdejev (Specious)", licenca: "CC BY-SA 3.0", fonte: "https://commons.wikimedia.org/w/index.php?curid=4277818" },
    icone: "aspersor",
  },
  {
    slug: "controlador-rain-bird-esp-rzxe",
    nome: "Controlador Rain Bird ESP-RZXe",
    categoria: "irrigacao",
    divisao: "multigraos",
    marca: "Rain Bird",
    selo: "Automação",
    resumo: "Irrigação automática: o sistema liga e desliga sozinho, na hora certa.",
    descricao: "Controlador programável por setor que automatiza a irrigação, economiza água e tira a preocupação do dia a dia.",
    destaques: ["Programação por setor", "Ajuste sazonal", "Economia de água"],
    imagem: "/img/ilustracoes/controlador-rain-bird-esp-rzxe.svg",
    icone: "relogio",
  },
  {
    slug: "tubos-pvc-irrigacao",
    nome: "Tubos de PVC para irrigação",
    categoria: "irrigacao",
    divisao: "multigraos",
    marca: "Tigre",
    resumo: "Tubos de PVC para adução e linhas de irrigação em várias bitolas.",
    descricao: "Tubos de PVC para irrigação e adução de água em diversas bitolas e classes de pressão. Dimensionamos a rede pelo projeto da sua área.",
    destaques: ["Várias bitolas e classes", "Marca Tigre", "Dimensionamento técnico"],
    imagem: "/img/tubos-pvc-irrigacao.webp",
    credito: { autor: "Pam_Broviak", licenca: "CC BY-SA 2.0", fonte: "https://www.flickr.com/photos/23870457@N06/2269567444" },
    icone: "cano",
  },
  {
    slug: "conexoes-e-valvulas",
    nome: "Conexões e válvulas",
    categoria: "irrigacao",
    divisao: "multigraos",
    marca: "Diversas",
    resumo: "Conexões, registros e válvulas para um sistema seguro e durável.",
    descricao: "Curvas, tês, registros, válvulas de alívio e ventosas de alta qualidade para o sistema trabalhar sem vazamento e sem golpe de aríete.",
    destaques: ["Alta durabilidade", "Linha completa", "Orientação técnica"],
    imagem: "/img/conexoes-e-valvulas.webp",
    credito: { autor: "rawpixel", licenca: "CC0 1.0", fonte: "https://www.rawpixel.com/image/6016296/photo-image-public-domain-green-nature" },
    icone: "cano",
  },
  {
    slug: "gotejamento-e-microaspersao",
    nome: "Gotejamento e microaspersão",
    categoria: "irrigacao",
    divisao: "multigraos",
    marca: "Diversas",
    resumo: "Água na raiz, sem desperdício, para fruticultura e hortaliças.",
    descricao: "Mangueiras gotejadoras, microaspersores e filtros para irrigação localizada. Máxima economia de água e fertirrigação na medida.",
    destaques: ["Economia de água", "Permite fertirrigação", "Ideal para frutas e hortaliças"],
    imagem: "/img/gotejamento-e-microaspersao.webp",
    credito: { autor: "JobyOne", licenca: "CC BY 2.0", fonte: "https://www.flickr.com/photos/20260568@N07/5571239036" },
    icone: "gota",
  },
  {
    slug: "distribuicao-agua-gado",
    nome: "Distribuição de água para gado",
    categoria: "irrigacao",
    divisao: "multigraos",
    marca: "Projeto Multigrãos",
    resumo: "Redes e bebedouros para levar água a todos os piquetes.",
    descricao: "Projetamos e instalamos a rede de distribuição de água da sua fazenda até os bebedouros, para o rebanho ter água limpa em todos os piquetes.",
    destaques: ["Projeto e instalação", "Bebedouros e boias", "Assistência técnica"],
    imagem: "/img/distribuicao-agua-gado.webp",
    credito: { autor: "Philip Halling", licenca: "CC BY-SA 2.0", fonte: "https://commons.wikimedia.org/w/index.php?curid=191931265" },
    icone: "gado",
  },
  {
    slug: "conjuntos-motobomba",
    nome: "Conjuntos motobomba",
    categoria: "irrigacao",
    divisao: "multigraos",
    marca: "Diversas",
    resumo: "Bombas dimensionadas para a vazão e a altura que o seu projeto exige.",
    descricao: "Conjuntos motobomba elétricos e a combustão, escolhidos pelo cálculo de vazão e altura manométrica do seu sistema.",
    destaques: ["Dimensionamento técnico", "Elétrica ou a combustão", "Instalação"],
    imagem: "/img/ilustracoes/conjuntos-motobomba.svg",
    icone: "bomba",
  },

  {
    slug: "canhoes-e-carreteis",
    nome: "Canhões e carretéis irrigadores",
    categoria: "irrigacao",
    divisao: "multigraos",
    marca: "Diversas",
    resumo: "Grande alcance para pastagem, cana e áreas abertas.",
    descricao: "Canhões setoriais, mini canhões e carretéis autopropelidos para irrigar grandes faixas com pouca mão de obra. Dimensionamos pela vazão e pela pressão disponíveis.",
    destaques: ["Grande raio de alcance", "Pouca mão de obra", "Dimensionamento técnico"],
    imagem: "/img/canhoes-e-carreteis.webp",
    credito: { autor: "David Wright", licenca: "CC BY-SA 2.0", fonte: "https://commons.wikimedia.org/wiki/File:Irrigation_Hose_Reel_-_geograph.org.uk_-_3084826.jpg" },
    icone: "aspersor",
  },
  {
    slug: "filtros-e-fertirrigacao",
    nome: "Filtros e fertirrigação",
    categoria: "irrigacao",
    divisao: "multigraos",
    marca: "Diversas",
    resumo: "Filtros de disco e injetores venturi para proteger o sistema e adubar pela água.",
    descricao: "Água limpa evita entupimento de gotejadores e microaspersores. Com o injetor, o fertilizante vai junto com a irrigação, na dose certa.",
    destaques: ["Filtros de disco e tela", "Injetor venturi", "Menos entupimento"],
    imagem: "/img/ilustracoes/filtros-e-fertirrigacao.svg",
    icone: "gota",
  },
  {
    slug: "valvulas-solenoides-e-automacao",
    nome: "Válvulas solenoides e automação",
    categoria: "irrigacao",
    divisao: "multigraos",
    marca: "Hunter",
    resumo: "Válvulas elétricas, controladores e módulos Wi-Fi para irrigar por setor, sozinho.",
    descricao: "Automação completa: válvulas solenoides, controladores por Bluetooth ou Wi-Fi, decoders e transformadores. Você acompanha e ajusta pelo celular.",
    destaques: ["Controle pelo celular", "Irrigação por setor", "Economia de água e energia"],
    imagem: "/img/ilustracoes/valvulas-solenoides-e-automacao.svg",
    icone: "relogio",
  },
  {
    slug: "bombas-solares",
    nome: "Bombas solares",
    categoria: "irrigacao",
    divisao: "multigraos",
    marca: "Diversas",
    resumo: "Água sem conta de luz, ideal para poço e bebedouro longe da rede.",
    descricao: "Bombas alimentadas por painel solar para poços, cisternas e bebedouros. Dimensionamos painel e bomba pela profundidade e pela vazão que você precisa.",
    destaques: ["Sem custo de energia", "Funciona longe da rede", "Projeto de painel e bomba"],
    imagem: "/img/bombas-solares.webp",
    credito: { autor: "Shailsh Telang", licenca: "CC BY-SA 4.0", fonte: "https://commons.wikimedia.org/w/index.php?curid=107729703" },
    icone: "bomba",
  },
  {
    slug: "caixas-dagua-e-reservatorios",
    nome: "Caixas d’água e reservatórios",
    categoria: "irrigacao",
    divisao: "multigraos",
    marca: "Diversas",
    resumo: "Tanques de polietileno para guardar a água da irrigação e do rebanho.",
    descricao: "Caixas d’água e tanques em vários volumes para reservar água, montar a fertirrigação ou abastecer bebedouros.",
    destaques: ["Vários volumes", "Polietileno resistente", "Entrega na região"],
    imagem: "/img/caixas-dagua-e-reservatorios.webp",
    credito: { autor: "W.carter", licenca: "CC0", fonte: "https://commons.wikimedia.org/wiki/File:Blue_plastic_water_tank_1.jpg" },
    icone: "gota",
  },
  {
    slug: "projeto-de-irrigacao",
    nome: "Projeto de irrigação sob medida",
    categoria: "irrigacao",
    divisao: "multigraos",
    marca: "Projeto Multigrãos",
    selo: "Projeto técnico",
    resumo: "Lavoura, pomar, jardim ou campo de futebol: projetamos do zero.",
    descricao: "Levantamento da área e da fonte de água, cálculo hidráulico, lista de material e instalação. Você recebe o sistema certo, sem superdimensionar.",
    destaques: ["Cálculo hidráulico", "Lista de material completa", "Instalação e assistência"],
    imagem: "/img/projeto-de-irrigacao.webp",
    credito: { autor: "UDel Carvel REC", licenca: "CC BY 2.0", fonte: "https://www.flickr.com/photos/29127563@N03/14159069098" },
    icone: "aspersor",
  },

  // ───────────── INSUMOS E MADEIRA ─────────────
  {
    slug: "sementes-de-hortalicas",
    nome: "Sementes de hortaliças",
    categoria: "insumos",
    divisao: "agrojem",
    marca: "Sakata e outras",
    resumo: "Sementes de alta germinação para horta comercial.",
    descricao: "Sementes de tomate, pimentão, melancia, folhosas e mais, de marcas reconhecidas. Consulte as variedades disponíveis para a sua região.",
    destaques: ["Alta germinação", "Marcas reconhecidas", "Orientação de plantio"],
    imagem: "/img/sementes-de-hortalicas.webp",
    credito: { autor: "Oregon State University", licenca: "CC BY-SA 2.0", fonte: "https://www.flickr.com/photos/33247428@N08/32931448211" },
    icone: "semente",
  },
  {
    slug: "insumos-agricolas",
    nome: "Insumos agrícolas",
    categoria: "insumos",
    divisao: "agrojem",
    marca: "Diversas",
    resumo: "Insumos para o planejamento e a condução da sua safra.",
    descricao: "Linha de insumos agrícolas com atendimento técnico próximo ao produtor. Fale com a equipe para montar a lista da sua safra.",
    destaques: ["Atendimento técnico", "Do planejamento à colheita", "Entrega na região"],
    imagem: "/img/insumos-agricolas.webp",
    credito: { autor: "Jacqueline284", licenca: "CC BY-SA 4.0", fonte: "https://commons.wikimedia.org/wiki/File:Bultos_de_fertilizante_Inorg%C3%A1nico.jpg" },
    icone: "folha",
  },
  {
    slug: "eucalipto-tratado",
    nome: "Toras de eucalipto tratado",
    categoria: "madeira",
    divisao: "multigraos",
    marca: "União Madeiras",
    selo: "Garantia de 15 anos",
    resumo: "Eucalipto tratado da variedade Cloeziana para cerca, curral e estrutura.",
    descricao: "Em parceria com a União Madeiras, vendemos toras de eucalipto tratado da variedade Cloeziana, com entrega garantida e preço diferenciado.",
    destaques: ["Garantia de 15 anos", "Entrega garantida", "Preços diferenciados"],
    imagem: "/img/eucalipto-tratado.webp",
    icone: "tora",
  },
];

/** Categorias na ordem definida no painel. */
export async function categorias(): Promise<Record<Categoria, { nome: string; descricao: string }>> {
  const lista = await buscarApi<{ slug: string; nome: string; descricao: string }[] | null>("/v1/categorias", "produtos", null);
  return lista ? Object.fromEntries(lista.map((c) => [c.slug, { nome: c.nome, descricao: c.descricao }])) : categoriasReserva;
}

/** Produtos ativos, já com o nome da categoria e a promoção ativa resolvidos (o card não precisa buscar nada). */
export async function produtos(): Promise<Produto[]> {
  const [lista, cats, promos] = await Promise.all([buscarApi("/v1/produtos", "produtos", produtosReserva), categorias(), promocoesAtivas()]);
  return lista.map((p) => ({
    ...p,
    categoriaNome: cats[p.categoria]?.nome ?? p.categoria,
    promocao: promos.find((promo) => promo.produtos.includes(p.slug))?.titulo,
  }));
}

export async function buscarProduto(slug: string): Promise<Produto | undefined> {
  return (await produtos()).find((p) => p.slug === slug);
}

/** Slug atual de um produto cujo endereço mudou no painel (redirecionamento 308: o Google não perde a página). */
export async function slugAtual(slugAntigo: string): Promise<string | undefined> {
  const mapa = await buscarApi<Record<string, string>>("/v1/redirecionamentos/produtos", "produtos", {}).catch(() => ({}) as Record<string, string>);
  return mapa[slugAntigo];
}

export async function produtosDaCategoria(categoria: Categoria): Promise<Produto[]> {
  return (await produtos()).filter((p) => p.categoria === categoria);
}
