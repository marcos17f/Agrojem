// mesmas larguras que scripts/imagens.mjs gera
import LARGURAS from "./imagem-larguras.json";

/**
 * Carregador do next/image para site estático: aponta para as versões pré-geradas por scripts/imagens.mjs.
 * Fotos de /img e /video viram /img/_w1080/foto.webp; o resto (SVG, links externos) passa direto.
 */
export default function imagemLoader({ src, width }: { src: string; width: number }) {
  const w = LARGURAS.find((l) => l >= width) ?? LARGURAS[LARGURAS.length - 1];
  const m = src.match(/^\/(img|video)\/([^/]+)\.(webp|jpe?g|png)$/i);
  if (m) return `/${m[1]}/_w${w}/${m[2]}.webp`;
  // fotos enviadas pelo painel: a API já gera as mesmas larguras em .../uploads/_w<largura>/<nome>.webp (local ou R2)
  const u = src.match(/^(.*\/uploads)\/([^/]+\.webp)$/);
  if (u) return `${u[1]}/_w${w}/${u[2]}`;
  return src;
}
