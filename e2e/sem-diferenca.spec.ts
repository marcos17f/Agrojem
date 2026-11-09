import { expect, test, type Page } from "@playwright/test";

// Teste de aceite: as páginas que já existiam ficam iguais (visual + <head> + JSON-LD) depois da troca para a API.
const paginas = ["/", "/drones/", "/irrigacao/", "/produtos/", "/marcas/", "/contato/", "/orcamento/", "/produtos/dji-agras-t100/", "/produtos/dji-agras-t55/", "/produtos/aspersores-senninger/", "/nao-existe/"];

async function abrir(page: Page, caminho: string) {
  // banner de cookies (novo) já respondido: o print compara só o conteúdo que existia antes
  await page.addInitScript(() => localStorage.setItem("agrojem_cookies", "recusado"));
  await page.clock.install({ time: new Date("2026-01-01T12:00:00") }); // congela carrosséis e datas
  await page.clock.pauseAt(new Date("2026-01-01T12:00:01")); // timers parados: carrosséis não giram
  await page.goto(caminho); // sem "networkidle": os vídeos ficam baixando
  // rola até o fim para carregar as imagens "lazy" e volta ao topo
  await page.evaluate(() => document.querySelectorAll("img").forEach((i) => (i.loading = "eager")));
  const altura = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < altura; y += 600) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(60); }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 15_000, polling: 300 }).catch(() => undefined); // slides fora da tela podem nunca carregar;
}

for (const caminho of paginas) {
  test(`visual ${caminho}`, async ({ page }) => {
    await abrir(page, caminho);
    await expect(page).toHaveScreenshot({ fullPage: true, mask: [page.locator("video")] });
  });
}

// SEO: só o que importa ao Google (título, metas, links canônicos e JSON-LD), sem nomes de arquivos do build.
for (const caminho of ["/", "/produtos/", "/produtos/dji-agras-t100/", "/produtos/aspersores-senninger/"]) {
  test(`seo ${caminho}`, async ({ page }, info) => {
    test.skip(info.project.name !== "desktop");
    await page.goto(caminho);
    const seo = await page.evaluate(() => ({
      title: document.title,
      metas: [...document.head.querySelectorAll("meta")].map((m) => m.outerHTML).sort(),
      links: [...document.head.querySelectorAll("link[rel=canonical],link[rel=icon],link[rel=manifest]")].map((l) => l.outerHTML.replace(/\?[0-9a-f]{16}"/, '"')).sort(), // sem o hash de cache do build
      jsonLd: [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => JSON.parse(s.textContent ?? "null")),
    }));
    expect(JSON.stringify(seo, null, 2)).toMatchSnapshot(`seo${caminho.replaceAll("/", "_")}.json`);
  });
}
