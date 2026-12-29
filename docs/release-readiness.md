# Prontidão para entrega — Agrojem & Multigrãos

Auditoria de 28/12/2026, atualizada no fim da Fase 4. `main` = `a6468b0` (enviado para produção a pedido do Marcos; publicação na Vercel/Render **não confirmada**). Branch `fix/revisao-geral` = `4f3f6ab` (LGPD, backup e roteiro da VPS ainda fora do `main`). Contexto: produção (Render + Neon + Vercel) fora do ar desde 28/12 por cota do Neon; a próxima entrega é a migração para uma VPS.

## 1. O projeto

| | |
|---|---|
| Objetivo | Site da loja (catálogo de drones agrícolas, irrigação e loja geral, pedidos de orçamento) + painel com CRM de vendas |
| Stack | Next 15 + React 19 + TypeScript (site e painel) · Spring Boot 3.5.16 / Java 21 (API) · PostgreSQL 16 · Flyway |
| Arquitetura | Navegador → Next (páginas estáticas com ISR + proxy `/api/v1/*`) → API REST → Postgres. A API avisa o site para revalidar o cache (`/api/revalidar`) |
| Integrações | Evolution API (WhatsApp, não oficial) · Cloudflare R2 (fotos) · Google Analytics 4 (após consentimento) |
| Autenticação | JWT HS256 em cookie httpOnly/Secure/SameSite=Lax; perfis ADMIN, GERENTE, VENDEDOR, FINANCEIRO, EDITOR; perfil e "ativo" relidos do banco a cada requisição |
| Ambientes | Local (docker compose) e produção (Render/Neon/Vercel). Homologação prevista em `docs/OPERACAO.md` com `NAO_INDEXAR=1` (não verificado se existe) |
| Fluxos críticos | Pedido de orçamento do site → card no funil → proposta → ganho/perdido · Webhook do WhatsApp → cliente/card · Campanhas (LGPD, anti-bloqueio) · Edição de catálogo → revalidação do site |
| Módulos opcionais | **CRM: sim** (um tenant, vários vendedores com carteira) · **WhatsApp: sim** · **IA: não se aplica** (nenhum provedor no código) · **Pagamentos: não se aplica** ("PIX" é só um valor de forma de pagamento) |

## 2. Tabela de itens

Legenda: FEITO · PARCIAL · FALTANDO · NÃO VERIFICADO · NÃO SE APLICA

### A) Qualidade de código
| Item | Status | Evidência | Risco | O que fazer |
|---|---|---|---|---|
| Code review | PARCIAL | Revisão completa nesta sessão; achados corrigidos em `e2c434e`/`f410f40`. Segundo revisor (Codex) não rodou: sandbox bloqueou leitura | Médio | Revisão humana do PR |
| Proteção da branch `main` | NÃO VERIFICADO | `gh` sem login | Médio | Logar o `gh` ou conferir no GitHub: PR obrigatório + CI verde |
| Testes unitários | FEITO | `mvnw verify`: 65/65 · `npm test`: 17/17 | — | — |
| Testes de integração | FEITO | `mvnw verify`: 57/57 (Postgres real via Testcontainers) | — | — |
| Análise estática | FEITO | SonarQube 26.12 local: 0 vulnerabilidades, 0 hotspots, quality gate OK, 3,6% duplicação; 8 "bugs" revisados = falsos positivos (promessas tratadas dentro de `carregar()`, regex de `Slugs.java` correta) | Baixo | Rodar o Sonar na CI (opcional) |
| Cobertura | FALTANDO | Sem JaCoCo em `api/pom.xml`; Sonar mostra 0% por falta de relatório | Baixo | Adicionar JaCoCo (é plugin novo: precisa da sua aprovação) |
| Build | FEITO | `mvnw package` e `npm run build` sem erro; `tsc --noEmit` e `next lint` limpos | — | — |

### B) Qualidade funcional
| Item | Status | Evidência | Risco | O que fazer |
|---|---|---|---|---|
| Testes de API | FEITO | ITs com MockMvc cobrem auth, CRM, pedidos, produtos, promoções, eventos, webhook | — | — |
| UI / E2E | FEITO | `e2e/painel.spec.ts` desktop 4/4 contra API + site locais com banco zerado (como a CI) | — | — |
| Regressão visual | PARCIAL | `e2e/sem-diferenca.spec.ts` falha em todas as páginas: prints de 28/11, site mudou depois (logo, banner, rodapé). Não roda na CI | Baixo | Aprovar o visual atual e regenerar os prints |
| Smoke pós-deploy | PARCIAL | Passos manuais no plano de rollback (`docs/OPERACAO.md` §5) | Médio | Script de smoke (health + 1 página + login) |
| UAT / homologação | NÃO VERIFICADO | — | Alto | Você ou a loja validam em homologação |
| Contrato API ↔ site | PARCIAL | Tipos TS em `src/app/admin/_lib/tipos.ts` + e2e; sem teste de contrato formal | Baixo | Proporcional ao projeto: os e2e bastam |
| Regras de negócio e casos extremos | PARCIAL | `FunilTest`, `HorasUteisTest`, `CampanhaServiceTest`, `OrcamentoIT` (conflito de versão, itens recusados, LGPD opt-out) | Médio | Validação com a loja |
| Compatibilidade e acessibilidade | NÃO VERIFICADO | e2e só Chromium desktop; o painel no celular é pulado de propósito | Médio | Teste manual em celular real; checagem de acessibilidade |

### C) Segurança e privacidade
| Item | Status | Evidência | Risco | O que fazer |
|---|---|---|---|---|
| Autenticação e perfis | FEITO | `SegurancaConfig.java`; `AuthIT` (inclui teste de força bruta que falha sem a correção); `CrmAcessoIT` | — | — |
| Isolamento entre vendedores (CRM) | FEITO | `ClienteService.visivel`, `OrcamentoService.podeVer/podeOperar`, `AgendaService.podeVer`; `CrmAcessoIT` 7/7 | — | — |
| MFA para administradores | FALTANDO | Nenhum TOTP/2FA no código | Médio | P2 (proporcional: poucos admins, senha forte, limite de tentativas) |
| Log de auditoria | PARCIAL | Histórico de orçamento (`OrcamentoEvento`) e de carteira (`CarteiraTransferencia`); sem log de mudanças em usuários, loja e financeiro | Médio | P2 |
| Validação de entrada / upload / CORS / rate limit / headers | FEITO | Bean Validation nos DTOs; `ImagemController` (magic bytes, limite de pixels); `LimiteCorpo`; `Limitador`; CORS por lista; CSP/HSTS/XFO em `next.config.ts` | — | — |
| Dependências | PARCIAL | Trivy no JAR: 13 críticas + 16 altas → 5 críticas + 2 altas após o bloco de versões em `api/pom.xml` (não commitado). As restantes (Spring Framework/Boot/Security) só têm correção no Boot 4 e exigem recursos não usados (XsltView, SSE, WebFlux, EndpointRequest, ELRequestMatcher, data binding de formulário). npm: postcss só no build | Médio | Commitar o `pom.xml`; planejar Spring Boot 4 |
| SAST | FEITO | SonarQube (acima) | — | — |
| DAST (ZAP) | FALTANDO | — | Médio | Rodar ZAP contra homologação/local (nunca produção) |
| Segredos no código e no histórico | FEITO | Gitleaks em todo o histórico: nenhum vazamento; `.env*` fora do Git | — | — |
| LGPD: base legal, política, consentimento | FEITO | `src/app/privacidade/page.tsx`; banner de cookies; opt-in de promoções no formulário; opt-out "SAIR" | — | — |
| LGPD: retenção | FEITO | `RetencaoCrm` (anonimiza após `retencaoMeses`), `RetencaoCliques` (400 dias) | — | — |
| LGPD: exportação e exclusão a pedido do titular | FEITO | `GET /clientes/{id}/exportar` e `POST /clientes/{id}/anonimizar` (ADMIN/GERENTE), botões na ficha; `ClienteIT.lgpdExportaEAnonimizaAPedidoDoTitularSoGestor` (falhou antes da implementação) | — | — |
| Logs sem dados sensíveis | FEITO | IP só como HMAC (`Limitador`); senha nunca logada | — | — |

### D) Performance
| Item | Status | Evidência | Risco | O que fazer |
|---|---|---|---|---|
| Carga e estresse | FEITO | k6, API em container com limites do plano Starter (512 MB). Painel realista (pausa de 2-5 s): 0,5 CPU + 5 conexões → p95 de 1 a 6 s já com 20 usuários. 2 CPUs + 5 conexões → p95 abaixo de 0,3 s com 20 usuários, trava em ~14 req/s. 2 CPUs + 20 conexões → 0 erros com 200 usuários, 33 req/s | Alto se a VPS tiver pouca CPU | VPS com 2+ vCPU; pool de conexões por variável |
| Pool de conexões | FEITO | `maximum-pool-size: ${DB_POOL_MAX:5}` (`a6468b0`); VPS: 15 em `docs/OPERACAO.md` | — | Definir `DB_POOL_MAX=15` na VPS |
| JVM | FEITO | `JAVA_TOOL_OPTIONS` da VPS sem `TieredStopAtLevel=1` documentado em `docs/OPERACAO.md` (seção VPS) | — | Aplicar na VPS |
| Índices e N+1 | FEITO | `V15__indices_crm.sql`; `@BatchSize` e `join fetch` no funil | — | — |
| Timeouts em chamadas externas | FEITO | Evolution 5 s conexão / 20 s leitura; revalidação 5/10 s; proxy 55 s | — | — |
| Mais de uma instância | PARCIAL | Rate limit e cache de fotos em memória; agendadores (`@Scheduled`) rodariam em cada instância (campanha enviaria em dobro) | Baixo (1 instância) | Documentado; manter 1 instância |
| CPU e memória | FEITO | Pico de 440 MB de 512 MB com 200 usuários; boot de ~74 s com 2 CPUs e ~114 s com 0,5 CPU | Médio | 1 GB de RAM para a API na VPS |

### E) Banco de dados
| Item | Status | Evidência | Risco | O que fazer |
|---|---|---|---|---|
| Migrações versionadas | FEITO | Flyway V1–V16 | — | — |
| Migração em banco vazio | FEITO | Testcontainers e e2e sobem do zero | — | — |
| Migração em cópia com dados | PARCIAL | Banco local com 222 produtos sobe com a versão atual; cópia do Neon indisponível até 01/01 | Médio | Restaurar o dump do Neon na VPS e subir a API antes de virar o DNS |
| Expand and contract | FEITO | Esta entrega não tem migração | — | — |
| Backup automático e cópia fora do servidor | PARCIAL | `scripts/backup-banco.sh` (dump + conferência + retenção + rclone), testado contra o banco local: sucesso, limpeza de antigos e falha sem deixar arquivo parcial | **Alto** até instalar | P0: instalar no cron da VPS com `BACKUP_REMOTO` definido |
| Restauração testada | FEITO | `pg_dump -Fc` → `pg_restore` em banco vazio: 23 tabelas com a mesma contagem, MD5 dos produtos igual | — | Repetir com o dump do Neon |
| Dados no rollback | FEITO | `docs/OPERACAO.md` §5 (Flyway não desfaz; restaurar dump se precisar) | — | — |

### F) Infraestrutura e DevOps
| Item | Status | Evidência | Risco | O que fazer |
|---|---|---|---|---|
| Ambientes | PARCIAL | Local e produção; homologação não verificada | Médio | Homologação na própria VPS (outro subdomínio) |
| Variáveis e `.env.example` | FEITO | `.env.example`, `api/.env.example`, tabela em `docs/OPERACAO.md` §4 | — | Acrescentar `DB_POOL_MAX` |
| CI bloqueia entrega | PARCIAL | `.github/workflows/ci.yml` roda em push/PR (API, site, e2e). Render e Vercel publicam no push em `main`, com ou sem CI verde | Médio | Na VPS: deploy só depois da CI verde |
| Docker / mesmo artefato | PARCIAL | `api/Dockerfile`; o site não tem Dockerfile | Médio | Definir o deploy da VPS (Docker compose ou systemd) |
| Versão e tag | FALTANDO | 0 tags; `CHANGELOG.md` criado | Baixo | Tag `v1.1.0` no merge |
| HTTPS e certificado | NÃO SE APLICA hoje / FALTANDO na VPS | Render/Vercel cuidam; na VPS não existe | Alto na VPS | Certbot com renovação automática + alerta de vencimento |

### G) Rollback e implantação
| Item | Status | Evidência | Risco | O que fazer |
|---|---|---|---|---|
| Plano de rollback | PARCIAL | Escrito em `docs/OPERACAO.md` §5; não testado em homologação | Médio | Ensaiar uma vez na VPS |
| Critério de acionamento e quem decide | FEITO | `docs/OPERACAO.md` §5: 10 min de login/pedido/WhatsApp quebrado ou 5xx > 5%; decide o Marcos | — | Confirmar |
| Estratégia (rolling/blue-green) | NÃO SE APLICA | 1 instância; proporcional | — | — |
| Recuperação após falha | PARCIAL | Banco fora: a API responde 503; o site público continua no cache. Evolution fora: só o envio falha (timeout). Reinício: campanha retoma sozinha | — | — |
| RTO / RPO | FEITO | RTO 2 h, RPO 24 h em `docs/OPERACAO.md` §5 | — | Confirmar |

### H) Monitoramento e operação
| Item | Status | Evidência | Risco | O que fazer |
|---|---|---|---|---|
| Health check | PARCIAL | `management.health.db.enabled: ${HEALTH_DB:false}` (`a6468b0`); padrão desligado para não estourar o Neon | Alto na VPS | `HEALTH_DB=true` na VPS |
| Monitor externo e alertas | FALTANDO | — | **Alto** | P0 na VPS: UptimeRobot (grátis) em `/actuator/health` e no site |
| Logs e métricas | PARCIAL | Logs de aplicação; métricas de negócio no painel; sem rastreio de erros | Médio | P2 |
| Alerta de custo | NÃO SE APLICA | VPS com preço fixo; sem IA | — | — |
| Plano de incidente / vazamento | PARCIAL | Runbook em `docs/OPERACAO.md` §9; sem roteiro de vazamento de dados (LGPD: comunicar à ANPD e aos titulares) | Médio | P2 |

### I) Liberação
| Item | Status | Evidência | Risco | O que fazer |
|---|---|---|---|---|
| Critérios de aceite e homologação | NÃO VERIFICADO | — | Alto | Você/loja |
| Documentação e manual | FEITO | `docs/` (arquitetura, API, operação, decisões, manual do painel) atualizados nesta branch | — | — |
| Release Notes | FEITO | `CHANGELOG.md` | — | Commitar |
| Bug crítico impeditivo | FEITO | Nenhum conhecido; os achados foram corrigidos | — | — |
| Autorização | NÃO VERIFICADO | — | — | Sua |

### WhatsApp (módulo opcional)
| Item | Status | Evidência | Risco | O que fazer |
|---|---|---|---|---|
| API oficial | FALTANDO | Evolution (WhatsApp Web, não oficial) | **Risco de bloqueio do número** | Decisão sua: aceitar o risco ou migrar para a Cloud API oficial |
| Assinatura do webhook | PARCIAL | Confere `apikey` + `instance` do corpo em tempo constante (`ConversaService.webhookAutorizado`); a Evolution não assina com HMAC | Médio | Webhook só por HTTPS; trocar a chave se vazar |
| Idempotência | FEITO | `wa_id` único + `registrarSeNovo` (ON CONFLICT); trava por número (`travarWhatsapp`) | — | — |
| Fila, novas tentativas e DLQ | PARCIAL | Envio síncrono; campanha marca a falha por destinatário e segue; sem nova tentativa | Baixo | P2 |
| Opt-in, opt-out e limites | FEITO | Opt-in no formulário; "SAIR"; teto diário de 200; intervalo de 15 a 35 s; só no expediente | — | — |
| Atendente humano | FEITO | Não há bot: o atendimento é humano pelo painel | — | — |

## 3. Problemas por prioridade

**P0 — bloqueiam a migração para a VPS**
1. **Commitar e juntar a branch `fix/revisao-geral`**, que tem as correções de segurança, as dependências corrigidas e o HTTP/1.1 fixo. Sem o HTTP/1.1, o site não atualiza depois de editar no painel quando a API chama o site por `http://`.
2. **Backup automático com cópia fora da VPS**: cron diário de `pg_dump` + envio para fora (R2, Drive ou outro servidor) + retenção de 7 dias.
3. **Monitor externo e health com banco**: reativar `management.health.db.enabled` e criar o UptimeRobot.
4. **Homologação** da versão na VPS antes de virar o DNS.

**P1 — importantes**
5. Pool de conexões configurável (`DB_POOL_MAX`), JVM sem `TieredStopAtLevel=1`, VPS com 2+ vCPU e 1 GB para a API.
6. LGPD: exportar e anonimizar um cliente a pedido dele.
7. HTTPS na VPS com renovação automática e alerta de vencimento.
8. Deploy só depois da CI verde; tag de versão.
9. Definir RTO/RPO, critério de rollback e ensaiar o rollback uma vez.
10. Planejar o Spring Boot 4 (CVEs restantes do Spring, hoje sem caminho de exploração aqui).

**P2 — melhorias**
11. MFA para administradores · log de auditoria de usuários/loja/financeiro.
12. JaCoCo (cobertura) · regenerar os prints do teste visual · script de smoke.
13. DAST com ZAP em homologação · rastreio de erros · roteiro de vazamento de dados.
14. Nova tentativa automática no envio de WhatsApp.

## 4. O que depende de você
- Aprovar este diagnóstico e o plano (nada mais será alterado antes disso).
- Revisar e autorizar o commit e o merge da branch (eu não faço merge nem push no `main`).
- Dados da VPS: provedor, CPU/RAM, domínio e se a Evolution vai junto.
- Dump do Neon depois de 01/01 (a cota volta) para restaurar na VPS.
- Homologação e aceite (você ou a loja).
- Decisões: aceitar o risco da Evolution (não oficial); RTO/RPO; se quer MFA e JaCoCo (JaCoCo é plugin novo).
- Login do `gh` (`! gh auth login`) para validar a proteção de branch e a CI.
- Liberar a leitura de arquivos no Codex, se quiser a revisão dele como segundo revisor.

## 5. Fase 4 — o que foi feito

| Commit | O quê | Testes |
|---|---|---|
| `5559a52` | Dependências corrigidas (Trivy 13C/16A → 5C/2A), rollback, CHANGELOG, este relatório | Suíte completa verde |
| `a6468b0` | `DB_POOL_MAX` e `HEALTH_DB` por variável, padrões de hoje mantidos | `AuthIT` 7/7 |
| `4f3f6ab` | LGPD exportar/anonimizar (API + painel), `scripts/backup-banco.sh`, seção VPS, critério de rollback, RTO/RPO | 65 unitários + 58 integração, 17 front, tsc/lint limpos |

`main` foi enviado para produção (`a6468b0`) a pedido do Marcos. Até 22:21, o site ainda servia a versão anterior (`/api/saude` = 503) e a API do Render não respondia: a publicação **não foi confirmada**.

**Pendente:** instalar backup e monitor na VPS, homologação, levar `4f3f6ab` ao `main` e conferir a publicação nos painéis da Vercel e do Render. P2 ficou de fora, como combinado.

## 6. Parecer

**NO-GO para a migração à VPS hoje.** O código está saudável:
- 122 testes Java, 17 do front e 4 e2e passando;
- Sonar sem vulnerabilidades, Gitleaks limpo;
- autorização testada, restauração de backup testada.

O que falta é operação: não há backup automático fora do servidor, monitor nem alerta, a homologação não foi feita e a branch com as correções não está no `main`. Com os 4 P0 resolvidos, o parecer passa a **GO**.

**Atualização no fim da Fase 4:** continua **NO-GO para a VPS**, agora só por itens que dependem da VPS e de você: instalar backup com cópia externa e monitor, homologar e levar `4f3f6ab` ao `main`. Tudo o que dependia de código foi feito e testado.
