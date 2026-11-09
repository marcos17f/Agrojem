# Constituição — Site Agrojem & Multigrãos

1. **Mudança mínima.** O site público já está aprovado: visual, textos, rotas e SEO não mudam. Toda alteração em arquivo existente é a menor possível e fica registrada no commit.
2. **Sem diferença visual.** Prints e `<head>`/JSON-LD das páginas existentes são comparados com o build anterior (`e2e/sem-diferenca.spec.ts`).
3. **Site nunca quebra.** Se a API cair, o site serve a última versão gerada (ISR) ou os dados de fallback.
4. **Dados reais.** Nada de dado da loja inventado: o que falta fica marcado como `PENDENTE:`.
5. **Segurança e LGPD.** Sem segredo no front, sem IP gravado, entrada validada nos dois lados, GA4 só com consentimento.
6. **Produção é do tech lead.** Commits locais por etapa, em português (Conventional Commits).
