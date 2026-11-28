// Gera versões menores das fotos (640/1080/1920 px) para o celular não baixar a de 2400 px.
// Roda sozinho antes do build/dev (prebuild/predev). Saída: public/<pasta>/_w<largura>/<arquivo>.webp
// Só refaz o que mudou (compara a data do arquivo original).
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import LARGURAS from "../src/lib/imagem-larguras.json" with { type: "json" };

const PASTAS = ["public/img", "public/video"];
let feitos = 0;

for (const pasta of PASTAS) {
  for (const nome of fs.readdirSync(pasta)) {
    if (!/\.(webp|jpe?g|png)$/i.test(nome)) continue;
    const origem = path.join(pasta, nome);
    const origemMtime = fs.statSync(origem).mtimeMs;
    const pendentes = LARGURAS.map((w) => ({
      w,
      destino: path.join(pasta, `_w${w}`, nome.replace(/\.(jpe?g|png)$/i, ".webp")),
    })).filter(({ destino }) => !fs.existsSync(destino) || fs.statSync(destino).mtimeMs < origemMtime);
    if (pendentes.length === 0) continue;
    const { width } = await sharp(origem).metadata();
    if (!width) continue;
    for (const { w, destino } of pendentes) {
      fs.mkdirSync(path.dirname(destino), { recursive: true });
      // nunca amplia: se a original é menor que a largura pedida, salva no tamanho original
      await sharp(origem).resize({ width: Math.min(w, width), withoutEnlargement: true }).webp({ quality: 78 }).toFile(destino);
      feitos++;
    }
  }
}
console.log(`imagens: ${feitos} versões geradas`);
