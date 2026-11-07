/**
 * Dados centrais da empresa. Tudo que aparece em SEO, rodapé, JSON-LD e WhatsApp
 * vem daqui — trocou aqui, trocou no site inteiro.
 */
export const site = {
  nome: "Agrojem & Multigrãos",
  nomeCompleto: "Agrojem Gurguéia Vale & Multigrãos Irrigação",
  marcas: {
    agrojem: "Agrojem Gurguéia Vale",
    drones: "Agrojem Drones",
    multigraos: "Multigrãos Irrigação",
  },
  slogan: "Do projeto de irrigação ao drone no campo.",
  descricao:
    "Drones agrícolas DJI Agras, peças e assistência, materiais e projetos de irrigação, insumos agrícolas e eucalipto tratado em Bom Jesus (PI). Revenda autorizada DJI Agriculture e Senninger.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.agrojemmultigraos.com.br",
  whatsapp: "5586981640402",
  telefoneExibicao: "(86) 98164-0402",
  instagram: {
    agrojem: "https://www.instagram.com/agrojemgv/",
    multigraos: "https://www.instagram.com/multigraosirrigacaopiaui/",
  },
  endereco: {
    rua: "Av. Ademar Diógenes, 864 – Edifício Ferrari",
    bairro: "São Pedro",
    cidade: "Bom Jesus",
    uf: "PI",
    cep: "64900-000",
    pais: "BR",
  },
  // Aproximado (centro de Bom Jesus). Confirmar o ponto exato no Google Maps antes de publicar.
  geo: { lat: -9.0743, lng: -44.3587 },
  // PROVISÓRIO: confirmar o horário real com a loja antes de publicar.
  horario: [
    { dias: "Segunda a sexta", horas: "07:30 – 18:00" },
    { dias: "Sábado", horas: "07:30 – 12:00" },
  ],
  // PROVISÓRIO: validar com a loja quais cidades eles atendem de fato.
  regiaoAtendida: [
    "Bom Jesus",
    "Currais",
    "Santa Filomena",
    "Baixa Grande do Ribeiro",
    "Uruçuí",
    "Cristino Castro",
    "Redenção do Gurguéia",
    "Sul do Piauí (MATOPIBA)",
  ],
} as const;

export const enderecoCompleto = `${site.endereco.rua}, ${site.endereco.bairro}, ${site.endereco.cidade} – ${site.endereco.uf}`;

export const mapaEmbedUrl = `https://www.google.com/maps?q=${encodeURIComponent(
  `Av. Ademar Diógenes, 864, ${site.endereco.cidade} - ${site.endereco.uf}`,
)}&output=embed`;

export const mapaLinkUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  `Agrojem Av. Ademar Diógenes 864 Bom Jesus PI`,
)}`;
