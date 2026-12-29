# API REST

Base: `/v1`. JSON em UTF-8. Em dev, a documentação interativa (springdoc) fica em `http://localhost:8080/docs`; em produção ela está desligada.

## Convenções

- **Autenticação:** `POST /v1/auth/login` devolve o cookie `agrojem_sessao` (JWT de 8 h, `HttpOnly`, `Secure`, `SameSite=Lax`). O painel chama a API pelo proxy `/api/v1/*` do site, nunca direto.
- **Perfis:** `ADMIN`, `GERENTE`, `VENDEDOR`, `FINANCEIRO`, `EDITOR`. A fonte da verdade é `api/src/main/java/br/com/agrojem/api/auth/SegurancaConfig.java`; o que não está liberado lá é negado (`denyAll`).
- **Isolamento:** nas rotas do CRM, `VENDEDOR` só enxerga a própria carteira e a fila das suas frentes, mesmo trocando o id na URL.
- **Concorrência:** recursos com `versao` exigem a versão que o painel abriu; versão antiga → 409.
- **Erros:**

  | Código | Quando |
  |---|---|
  | 400 | Validação (mensagem por campo) |
  | 401 | Sem sessão ou sessão revogada |
  | 403 | Perfil sem permissão, ou registro fora da carteira |
  | 404 | Não encontrado |
  | 409 | Conflito de versão ou transição de funil não permitida |
  | 413 | Corpo grande demais (64 KB nas rotas públicas, 256 KB no webhook) |
  | 429 | Limite de tentativas |

## Públicas

| Método | Rota | Para quê |
|---|---|---|
| GET | `/v1/ping` | Keep-alive **sem banco** |
| GET | `/actuator/health` | Health check (API + banco) |
| GET | `/v1/produtos`, `/v1/produtos/{slug}` | Catálogo ativo |
| GET | `/v1/categorias` | Categorias |
| GET | `/v1/promocoes/ativas` | Promoções vigentes |
| GET | `/v1/loja` | Dados da loja (contato, endereço, horário) |
| GET | `/v1/redirecionamentos/produtos` | Slugs antigos → novos (o site responde 308) |
| GET | `/imagens/**` | Fotos (só no armazenamento local) |
| POST | `/v1/orcamentos` | Pedido do carrinho do site. Honeypot `empresa`; 10/h por IP e 5/h por número; clique duplo em 2 min devolve o mesmo pedido |
| POST | `/v1/eventos/clique-whatsapp` | Clique anônimo no WhatsApp (20/min) |
| POST | `/v1/publico/whatsapp/webhook` | Webhook `MESSAGES_UPSERT` da Evolution (apikey e instância conferidas) |
| POST | `/v1/auth/login`, `/v1/auth/logout` | Entrar (5 tentativas / 15 min por IP) e sair |

## Sessão

| Método | Rota | Perfil | Para quê |
|---|---|---|---|
| GET | `/v1/auth/eu` | Todos | Quem está logado, perfil e frentes |
| GET | `/v1/admin/nav/badges` | Todos | Contadores do menu (o painel só consulta com a aba visível) |

## Catálogo

| Método | Rota | Perfil | Para quê |
|---|---|---|---|
| GET | `/v1/admin/produtos`, `/v1/admin/produtos/{id}` | ADMIN, GERENTE, EDITOR, VENDEDOR | Lista e detalhe (inclui inativos) |
| POST / PUT | `/v1/admin/produtos`, `/v1/admin/produtos/{id}` | ADMIN, GERENTE, EDITOR | Criar e editar (com `versao`). Trocar o slug grava o antigo |
| PATCH | `/v1/admin/produtos/{id}/ativo`, `.../destaque` | ADMIN, GERENTE, EDITOR | Ativar/desativar (nunca apaga) e destacar |
| POST | `/v1/admin/produtos/{id}/duplicar` | ADMIN, GERENTE, EDITOR | Copiar um produto |
| POST / PUT / DELETE | `/v1/admin/categorias`, `/v1/admin/categorias/{slug}` | ADMIN, GERENTE, EDITOR | Categorias |
| GET / POST / PUT | `/v1/admin/promocoes`, `/v1/admin/promocoes/{id}` | ADMIN, GERENTE, EDITOR (leitura também VENDEDOR) | Promoções com início e fim |
| PATCH | `/v1/admin/promocoes/{id}/ativa` | ADMIN, GERENTE, EDITOR | Ativar/desativar |
| POST | `/v1/admin/imagens` (multipart) | ADMIN, GERENTE, EDITOR | Upload; converte para WebP em 3 tamanhos |

Toda gravação no catálogo dispara a revalidação do site depois do commit.

## CRM (ADMIN, GERENTE, VENDEDOR)

| Método | Rota | Para quê |
|---|---|---|
| GET / POST | `/v1/admin/crm/clientes` | Clientes (vendedor: só a carteira e sem dono) |
| GET / PUT | `/v1/admin/crm/clientes/{id}` | Detalhe e edição |
| PATCH | `/v1/admin/crm/clientes/{id}/arquivado` | Arquivar (nunca apaga) |
| PUT | `/v1/admin/crm/clientes/{id}/carteira` | Transferir de vendedor (ADMIN/GERENTE; grava histórico) |
| GET | `/v1/admin/crm/clientes/{id}/exportar` | LGPD: tudo sobre o cliente em JSON (ADMIN/GERENTE) |
| POST | `/v1/admin/crm/clientes/{id}/anonimizar` | LGPD: anonimiza a pedido do titular, sem volta (ADMIN/GERENTE) |
| GET | `/v1/admin/crm/vendedores` | Vendedores e frentes |
| GET / POST | `/v1/admin/crm/orcamentos` | Funil e criação manual |
| GET / PUT | `/v1/admin/crm/orcamentos/{id}` | Detalhe e edição |
| POST | `.../{id}/assumir` | Vendedor assume da fila |
| POST | `.../{id}/proposta`, `.../negociacao`, `.../ganho`, `.../perdido` | Avançar no funil (perdido exige motivo) |
| POST | `.../{id}/voltar` | Voltar uma etapa |
| POST | `.../{id}/reabrir` | Reabrir fechado (ADMIN/GERENTE, com justificativa) |
| POST | `.../{id}/responsavel` | Redistribuir (ADMIN/GERENTE) |
| POST | `.../{id}/valor` | Ajustar valor e validade (só com proposta aberta) |
| POST | `.../{id}/lembrete` | Agendar retorno |
| POST | `.../{id}/whatsapp` | Mandar mensagem ao cliente pelo orçamento |
| GET / POST | `/v1/admin/crm/agenda` | Compromissos (visita, entrega, instalação, outro) |
| POST | `/v1/admin/crm/agenda/{id}/status` | Marcar como feito ou cancelado |
| GET | `/v1/admin/crm/lembretes` | Propostas em aberto esperando resposta, com a mensagem de follow-up pronta |
| GET | `/v1/admin/crm/conversas` | Caixa do WhatsApp |
| GET / POST | `/v1/admin/crm/conversas/{clienteId}` | Histórico e resposta |
| GET | `/v1/admin/crm/conversas/{clienteId}/foto` | Foto de perfil (cache de 6 h) |

## Campanhas (ADMIN, GERENTE)

| Método | Rota | Para quê |
|---|---|---|
| GET / POST | `/v1/admin/crm/campanhas` | Listar e criar (envio começa sozinho no expediente) |
| GET | `/v1/admin/crm/campanhas/destinatarios` | Quantos clientes receberiam agora (com consentimento) |

## Financeiro (ADMIN, FINANCEIRO)

| Método | Rota | Para quê |
|---|---|---|
| GET | `/v1/admin/financeiro` | DRE do mês: vendas ganhas `[início, fim)` e lançamentos |
| POST / DELETE | `/v1/admin/financeiro/lancamentos`, `.../{id}` | Lançamentos manuais |

## Métricas (ADMIN, GERENTE, FINANCEIRO, EDITOR)

| Método | Rota | Para quê |
|---|---|---|
| GET | `/v1/admin/metricas` | Cliques no WhatsApp por produto, página e período |
| GET | `/v1/admin/metricas.csv` | Mesmos dados em CSV |

## Administração (só ADMIN)

| Método | Rota | Para quê |
|---|---|---|
| PUT | `/v1/admin/loja` | Dados da loja (com `versao`) |
| GET / POST / PUT | `/v1/admin/usuarios`, `/v1/admin/usuarios/{id}` | Usuários, perfis e frentes. Nunca deixa zero ADMIN ativo |
| GET / PUT | `/v1/admin/crm/configuracao` | Expediente por dia da semana, validade da proposta, horas até "esfriando", dias até "sem resposta" e meses de retenção (LGPD) |
| GET | `/v1/admin/whatsapp/status`, `/v1/admin/whatsapp/qr` | Conexão da Evolution e QR code |
| POST | `/v1/admin/whatsapp/desconectar` | Desconectar o número (limpa o chat, mantém clientes) |
| DELETE | `/v1/admin/whatsapp/conversas` | Apagar o histórico do chat |
