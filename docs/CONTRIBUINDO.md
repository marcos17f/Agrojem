# Contribuindo

Guia para quem vai mexer no código. Leia antes do primeiro commit.

## 1. Regra de ouro

**Push em `main` é deploy em produção** (Vercel e Render). Nada entra direto em `main`: todo trabalho passa por pull request com o CI verde.

## 2. Branches

```mermaid
gitGraph
    commit id: "produção"
    branch feat/minha-mudanca
    commit id: "trabalho"
    commit id: "testes"
    checkout main
    merge feat/minha-mudanca id: "PR com CI verde"
```

| Branch | Para quê |
|---|---|
| `main` | Produção |
| `feat/<assunto>`, `fix/<assunto>` | Seu trabalho; abra o PR para `main` |

Fluxo:
1. `git switch main && git pull && git switch -c feat/<assunto>`
2. Commits pequenos, PR para `main`.
3. CI verde (API, site e ponta a ponta) e, se mexeu em algo visível, conferir em homologação.
4. Merge pelo responsável do projeto.

## 3. Commits

[Conventional Commits](https://www.conventionalcommits.org/) em português, dizendo o efeito:

```
tipo(escopo): o que muda
```

| Tipo | Quando |
|---|---|
| `feat` | Funcionalidade nova |
| `fix` | Correção |
| `perf` | Desempenho (cold start, consultas) |
| `test` | Só testes |
| `chore` | Deploy, build, dependências |
| `docs` | Documentação |

Exemplos reais: `fix(neon): deixa o banco suspender quando ocioso`, `fix(produtos): normaliza slug e nome de imagem do Rotor PRO Sport 1`.

## 4. Antes de abrir o PR

- [ ] `cd api && ./mvnw verify` verde (Docker ligado)
- [ ] `npm test && npm run lint && npx tsc --noEmit && npm run build`
- [ ] Mudou tela do painel? `npx playwright test e2e/painel.spec.ts` e conferir no celular
- [ ] Mudou o site público? `e2e/sem-diferenca.spec.ts` (visual e SEO)
- [ ] Regra de negócio nova tem teste
- [ ] Rota, perfil, variável, tabela ou fluxo novo está na documentação (API.md, OPERACAO.md, ARQUITETURA.md)
- [ ] Decisão de arquitetura nova tem ADR em [DECISOES.md](DECISOES.md)
- [ ] Nenhum segredo, `.env`, planilha ou backup no diff

## 5. Convenções

- **Nomes em português**, como o domínio (`Orcamento`, `Frente`, `carteira`).
- **Autoridade na API.** O painel esconde e valida para ajudar; quem decide é a API.
- **Toda consulta do CRM filtra por carteira** para o `VENDEDOR` ([ADR-004](DECISOES.md#adr-004-autoridade-na-api-e-isolamento-por-carteira)).
- **Chamada HTTP externa (Evolution, R2) fora de `@Transactional`**: o pool tem 5 conexões.
- **Nada consulta o banco em loop ocioso**: a cota do Neon é por tempo acordado ([ADR-005](DECISOES.md#adr-005-custo-baixo-com-cold-start-controlado)).
- **Nada de `lazy-initialization` global** ([ADR-006](DECISOES.md#adr-006-sem-inicialização-preguiçosa-global)).
- **Função pura quando der** (`Funil`, `HorasUteis`, partes do `ConversaService`): testa sem Spring.
- **Comentário explica o porquê.** Atalho conhecido leva `shortcut: <limite>, <quando trocar>`.

## 6. Receitas

### 6.1 Migração de banco
1. `api/src/main/resources/db/migration/V17__descricao.sql` (próximo número livre).
2. **Nunca edite uma migração que já rodou.**
3. Regras de integridade vão para o banco também (`CHECK`, `UNIQUE`).
4. Coluna de filtro em tabela que cresce precisa de índice (ver V15).

### 6.2 Rota nova
1. Controller no pacote do módulo; DTO validado.
2. Perfil em `auth/SegurancaConfig.java`, **antes** da regra genérica `/v1/admin/**`.
3. Se for do CRM, aplicar o filtro de carteira no serviço.
4. Teste de integração (`*IT`), incluindo o perfil sem acesso.
5. Linha em [API.md](API.md).

### 6.3 Tela nova no painel
1. Pasta em `src/app/admin/`, usando os componentes de `_componentes/`.
2. Item no menu em `_lib/nav.config` com os perfis que veem, e teste em `nav.config.test.ts`.
3. Chamadas pela API do painel (`_lib`), nunca direto ao Render.
4. Seção no [manual do painel](manual-do-painel.md).

### 6.4 Alteração que precisa aparecer no site
Publique `ConteudoAlterado` com a tag certa (`produtos`, `promocoes`, `loja`). A revalidação roda depois do commit.

### 6.5 Variável de ambiente nova
1. `application.yml` com padrão seguro (vazio = desligado).
2. `api/.env.example` ou `.env.example` comentado.
3. `render.yaml` com `sync: false` se for segredo.
4. Tabela em [OPERACAO.md §4](OPERACAO.md#4-variáveis-de-ambiente).

## 7. Segredos

- Nunca no Git. Localmente, em `.env.local` e `api/.env` (ignorados).
- Em produção, no Render e na Vercel.
- Vazou? Troque a chave **antes** de limpar o histórico.
