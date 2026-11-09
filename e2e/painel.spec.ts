import { expect, test } from "@playwright/test";

/**
 * Fluxo completo de aceite: login → criar produto (com foto) → produto aparece no site
 * → adicionar ao orçamento → link do WhatsApp contém o produto.
 * Precisa do site + API rodando (BASE_URL) e de um usuário do painel (E2E_EMAIL / E2E_SENHA).
 */
const EMAIL = process.env.E2E_EMAIL ?? "admin@agrojem.local";
const SENHA = process.env.E2E_SENHA ?? "senha-local-123";

// PNG 1x1 válido (a API confere o tipo real do arquivo)
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");

test("cadastro no painel chega ao site e ao WhatsApp", async ({ page, context }, info) => {
  test.skip(info.project.name !== "desktop", "um navegador basta: o fluxo grava no banco");
  test.setTimeout(180_000);
  const nome = `Kit Teste E2E ${Date.now()}`;
  // não sair para o WhatsApp de verdade: só conferimos o link aberto
  await context.route("https://wa.me/**", (r) => r.fulfill({ body: "ok" }));

  await test.step("login", async () => {
    await page.goto("/admin/produtos/");
    await expect(page).toHaveURL(/\/admin\/login\//);
    await page.getByLabel("E-mail").fill(EMAIL);
    await page.getByLabel("Senha").fill(SENHA);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page.getByRole("heading", { name: "Produtos" })).toBeVisible();
  });

  let slug = "";
  await test.step("criar produto com foto", async () => {
    await page.getByRole("link", { name: "+ Novo produto" }).click();
    await page.getByLabel("Nome", { exact: true }).fill(nome);
    slug = await page.getByLabel("Endereço da página").inputValue();
    expect(slug).toMatch(/^kit-teste-e2e-\d+$/);
    await page.getByRole("combobox", { name: /^Categoria/ }).selectOption("irrigacao");
    await page.getByLabel("Marca", { exact: true }).fill("Teste");
    await page.getByLabel("Resumo (aparece no card)").fill("Produto criado pelo teste automatizado.");
    await page.getByLabel("Descrição completa").fill("Descrição do produto de teste.");
    await page.locator('input[type="file"]').setInputFiles({ name: "foto.png", mimeType: "image/png", buffer: PNG });
    await expect(page.getByText("CAPA", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Criar produto" }).click();
    await expect(page.getByText("Produto criado e publicado no site.")).toBeVisible();
  });

  await test.step("produto aparece no site", async () => {
    // a API avisa o site (webhook) em segundo plano: tenta por alguns segundos
    await expect(async () => {
      await page.goto(`/produtos/${slug}/`);
      await expect(page.getByRole("heading", { level: 1, name: nome })).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 30_000 });
    await expect(async () => {
      await page.goto("/produtos/?categoria=irrigacao");
      await expect(page.getByRole("heading", { name: nome })).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 30_000 });
  });

  await test.step("orçamento e WhatsApp", async () => {
    await page.goto(`/produtos/${slug}/`);
    await page.getByRole("button", { name: `Adicionar ${nome} ao orçamento` }).click();
    await page.goto("/orcamento/");
    await page.getByLabel("Nome *").fill("Cliente Teste");
    await page.getByLabel("Cidade *").fill("Bom Jesus – PI");
    const [whats] = await Promise.all([page.waitForEvent("popup"), page.getByRole("button", { name: "Enviar orçamento" }).click()]);
    const texto = decodeURIComponent(new URL(whats.url()).searchParams.get("text") ?? "");
    expect(whats.url()).toContain("https://wa.me/");
    expect(texto).toContain(`1x ${nome}`);
  });
});

test("promoção criada no painel aparece no site e some ao desativar", async ({ page, context }, info) => {
  test.skip(info.project.name !== "desktop", "um navegador basta: o fluxo grava no banco");
  test.setTimeout(180_000);
  const titulo = `Oferta E2E ${Date.now()}`;
  await context.route("https://wa.me/**", (r) => r.fulfill({ body: "ok" }));

  await page.goto("/admin/login/");
  await page.getByLabel("E-mail").fill(EMAIL);
  await page.getByLabel("Senha").fill(SENHA);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("heading", { name: "Produtos" })).toBeVisible();

  await page.goto("/admin/promocoes/nova/");
  await page.getByLabel("Título").fill(titulo);
  await page.getByLabel("Condição").fill("Kit com R$ 9.000 de desconto");
  await page.getByLabel("Descrição").fill("Promoção criada pelo teste automatizado.");
  await page.getByLabel("Filtrar produtos").fill("t100");
  await page.getByRole("checkbox", { name: /DJI Agras T100/ }).check();
  await page.getByRole("button", { name: "Criar promoção" }).click();
  await expect(page.getByText("Promoção salva e no ar.")).toBeVisible();

  await test.step("página /promocoes, faixa da home, selo e menu", async () => {
    await expect(async () => {
      await page.goto("/promocoes/");
      await expect(page.getByRole("heading", { name: titulo })).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 30_000 });
    await expect(page.getByText(/Válida até \d{2}\/\d{2}/).first()).toBeVisible();
    const [whats] = await Promise.all([page.waitForEvent("popup"), page.getByRole("link", { name: "Quero essa oferta" }).first().click()]);
    expect(decodeURIComponent(new URL(whats.url()).searchParams.get("text") ?? "")).toContain(titulo);
    await whats.close();

    await page.goto("/");
    await expect(page.getByRole("region", { name: "Promoção" })).toBeVisible();
    await expect(page.getByRole("navigation").getByRole("link", { name: "Promoções" }).first()).toBeAttached();
    await page.goto("/drones/");
    await expect(page.getByText("Promoção", { exact: true }).first()).toBeVisible(); // selo no card do T100
  });

  await test.step("desativar tira do site", async () => {
    await page.goto("/admin/promocoes/");
    page.once("dialog", () => {}); // (o painel usa <dialog> próprio, não o confirm do navegador)
    await page.getByRole("listitem").filter({ hasText: titulo }).getByRole("button", { name: "Desativar" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Desativar" }).click();
    await expect(page.getByText("Promoção desativada.")).toBeVisible();
    await expect(async () => {
      await page.goto("/promocoes/");
      await expect(page.getByRole("heading", { name: titulo })).toHaveCount(0, { timeout: 2_000 });
    }).toPass({ timeout: 30_000 });
  });
});

test("dados da loja e usuários (ADMIN) abrem e salvam", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "um navegador basta");
  await page.goto("/admin/login/?volta=/admin/loja/");
  await page.getByLabel("E-mail").fill(EMAIL);
  await page.getByLabel("Senha").fill(SENHA);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("heading", { name: "Dados da loja" })).toBeVisible();
  await expect(page.getByLabel("Número (só dígitos, com 55 e DDD)")).toHaveValue(/^55\d{10,11}$/);
  await page.getByRole("button", { name: "Salvar dados da loja" }).click(); // salvar sem mudar: os dados atuais passam na validação
  await expect(page.getByText("Dados da loja salvos.")).toBeVisible();

  await page.goto("/admin/usuarios/");
  await expect(page.getByText(EMAIL)).toBeVisible();
});
