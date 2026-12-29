# Notas de versão

## [não publicado] — branch `fix/revisao-geral` (28/12/2026)

### Segurança
- Login: o limite de 5 tentativas a cada 15 min agora conta por IP + e-mail. Antes, entrar na própria conta zerava o contador e permitia chutar a senha de outra conta sem limite.
- Dependências da API atualizadas (Tomcat 10.1.63, Jackson 2.21.10, Netty 4.1.142, driver do Postgres 42.7.15, HttpClient 5.6.6, HttpCore 5.4.4, commons-lang3 3.18.0, Log4j 2.25.6). O Trivy caiu de 13 críticas e 16 altas para 5 críticas e 2 altas, todas no Spring Framework/Boot/Security, que só têm correção no Spring Boot 4 e não atingem recursos usados aqui (XsltView, SSE, WebFlux, EndpointRequest, ELRequestMatcher, data binding de formulário).

### Novidades
- LGPD: na ficha do cliente, administrador/gerente pode **exportar os dados** (JSON) e **anonimizar** a pedido do titular (mesma anonimização da retenção automática).
- `DB_POOL_MAX` e `HEALTH_DB`: pool de conexões e health com banco configuráveis (padrões iguais aos de hoje).
- `scripts/backup-banco.sh`: backup diário com conferência do arquivo, retenção e cópia externa via rclone.

### Correções
- Revalidação do site e chamadas à Evolution usam HTTP/1.1 fixo. Com `SITE_URL` em `http://` (VPS, local), o Java tentava HTTP/2 e o Node derrubava a conexão: o site não atualizava depois de editar no painel.
- Cookies (LGPD): recusar depois de ter aceitado desliga o Google Analytics já carregado e apaga os cookies `_ga`.
- Orçamento do site: se todos os itens saíram do catálogo, o site avisa em vez de abrir o WhatsApp com produtos que não existem mais.
- Health check (`/actuator/health`) não consulta mais o banco (deixava o Neon sempre acordado e estourou a cota). Reativar na VPS.

### Removido
- Telemetria de cliques no menu do painel (só gravava log e acordava o banco).
- Menu antigo do painel e a chave `NEW_SIDEBAR`.
- Rota `/api/saude` e o aquecimento no login e no orçamento. O login continua tentando de novo uma vez se a API estiver reiniciando.

### Testes
- Novo teste: login na própria conta não zera tentativas contra outra (falha sem a correção).
- Suíte: 65 unitários + 57 integração (Java), 17 front, 4 e2e do painel (desktop).

### Migração de banco
- Nenhuma.
