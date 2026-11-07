// mesmas larguras que scripts/imagens.mjs gera
import LARGURAS from "./imagem-larguras.json";

/**
 * Carregador do next/image para site estático: aponta para as versões pré-geradas por scripts/imagens.mjs.
 * Fotos de /img e /video viram /img/_w1080/foto.webp; o resto (SVG, links externos) passa direto.
 */
export default function imagemLoader({ src, width }: { src: string; width: number }) {
  const m = src.match(/^\/(img|video)\/([^/]+)\.(webp|jpe?g|png)$/i);
  if (!m) return src;
  const w = LARGURAS.find((l) => l >= width) ?? LARGURAS[LARGURAS.length - 1];
  return `/${m[1]}/_w${w}/${m[2]}.webp`;
}
