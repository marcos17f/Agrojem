import { defineConfig, devices } from "@playwright/test";

// BASE_URL: site a testar. As referências (prints/SEO) foram geradas do build estático antigo.
export default defineConfig({
  testDir: "e2e",
  timeout: 120_000,
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.001, animations: "disabled" } },
  use: { baseURL: process.env.BASE_URL ?? "http://localhost:3000", reducedMotion: "reduce" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "celular", use: { ...devices["Pixel 7"] } },
  ],
});
