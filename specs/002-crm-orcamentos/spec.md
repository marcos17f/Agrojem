# Feature Specification: CRM de vendas — Fase 1: Orçamentos e clientes

**Feature Branch**: `feat/pacote-completo` (sem branch nova; commits locais por etapa)

**Created**: 2026-11-11

**Status**: Draft — aguardando revisão

**Input**: Prompt "Painel de vendas e WhatsApp (CRM) para a Agrojem & Multigrãos", seções 1, 3.1–3.4 e 3.9 (só o que é da fase 1), com as recomendações aprovadas em 11/11/2026.

## Contexto

Hoje o cliente monta um carrinho de orçamento no site e ele vai pelo `wa.me` sem ficar registrado: a loja não sabe quantos
orçamentos recebeu, quem atendeu, quantos viraram venda nem quem sumiu. Esta fase registra todo orçamento (do site e
dos que chegam por outros canais) num funil com regras, ligado a um cadastro único de clientes e à carteira de cada
vendedor. **Nenhuma mensagem automática de WhatsApp é enviada nesta fase.**

**Frentes** (marcas) da loja: **Gurguéia** (insumos e eucalipto), **Drones** (drones, peças, geradores, softwares) e
**Irrigação**.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Pedido do site vira orçamento registrado (Priority: P1)

O produtor monta o carrinho no site, informa nome, WhatsApp, cidade e (opcionalmente) observação e aceite de
promoções, e envia. O pedido fica registrado com um número, aparece no funil da loja e o WhatsApp abre como hoje,
já com o número do pedido na mensagem.

**Why this priority**: é o problema central — hoje esses pedidos se perdem. Sozinho já dá à loja a contagem de
orçamentos recebidos.

**Independent Test**: enviar um carrinho pelo site e conferir que o pedido aparece na coluna "Novo" do funil, com os
itens, e que a mensagem do WhatsApp traz o número do pedido.

**Acceptance Scenarios**:

1. **Given** um carrinho com 2 produtos de Drones, **When** o produtor envia com nome, WhatsApp e cidade, **Then** é
   criado 1 orçamento em "Novo" da frente Drones, com os 2 itens e quantidades, e o WhatsApp abre com "Pedido nº X".
2. **Given** um carrinho com 1 produto de Drones e 1 de Irrigação, **When** o produtor envia, **Then** são criados
   2 orçamentos (um por frente), ambos com o mesmo número de pedido.
3. **Given** um produtor que já pediu antes com o mesmo WhatsApp (escrito com ou sem DDI, espaços ou traço), **When**
   ele envia um novo pedido, **Then** o pedido é ligado ao cliente existente e nenhum cliente novo é criado.
4. **Given** que o registro do pedido falhou (sistema fora do ar), **When** o produtor envia, **Then** o WhatsApp abre
   mesmo assim com a mensagem de hoje (sem número de pedido): a loja não perde a venda.
5. **Given** que o produtor não marcou o aceite de promoções, **When** o pedido é registrado, **Then** o cliente fica
   sem consentimento de marketing; se marcou, o aceite fica gravado com data e canal "site".

---

### User Story 2 - Vendedor trabalha o funil por botões (Priority: P1)

O vendedor vê os orçamentos da sua frente, assume os novos, registra a proposta, a negociação e o resultado (ganho ou
perdido). Cada mudança segue regras e fica no histórico.

**Why this priority**: sem o funil, o registro do pedido não vira acompanhamento de venda.

**Independent Test**: com um orçamento em "Novo", um vendedor da frente assume, envia proposta, marca negociação e
fecha como ganho; o histórico mostra cada passo com quem e quando.

**Acceptance Scenarios**:

1. **Given** um orçamento "Novo" da frente Drones, **When** um vendedor de Drones clica em "Assumir", **Then** o
   orçamento vai para "Em atendimento", com ele como responsável e a hora da 1ª resposta gravada.
2. **Given** um orçamento "Em atendimento", **When** o vendedor envia a proposta sem valor total, **Then** a ação é
   recusada com a mensagem do campo; com valor e validade (padrão 7 dias), vai para "Proposta enviada".
3. **Given** um orçamento em aberto, **When** o vendedor marca "Perdido" sem motivo, **Then** é recusado; com motivo
   (e texto, quando o motivo é "Outro"), vai para "Perdido".
4. **Given** um orçamento em "Negociação", **When** o vendedor clica "Fechar venda" sem forma de pagamento ou sem data
   prevista de entrega, **Then** é recusado; com valor final, forma de pagamento e data, vai para "Ganho".
5. **Given** um orçamento em "Novo", **When** alguém tenta levá-lo direto para "Ganho", **Then** recebe a mensagem
   "transição não permitida" e nada muda.
6. **Given** um orçamento de outro vendedor, **When** um vendedor tenta movê-lo, **Then** é recusado (sem permissão),
   mesmo chamando a ação fora da tela.
7. **Given** um orçamento "Ganho" ou "Perdido", **When** um vendedor tenta reabrir, **Then** é recusado; o
   administrador reabre informando a justificativa, que fica no histórico.
8. **Given** um orçamento em "Proposta enviada", **When** o próprio vendedor (ou o administrador) usa "Voltar uma
   etapa", **Then** ele volta para "Em atendimento" e o histórico registra.
9. **Given** um valor de proposta já registrado, **When** o vendedor ajusta o valor na negociação, **Then** o valor
   anterior continua visível no histórico.

---

### User Story 3 - Cadastro de clientes e carteira (Priority: P2)

A loja tem uma ficha por cliente (produtor ou empresa), com os orçamentos dele, e cada cliente pode ter um vendedor
responsável. Orçamento novo de cliente com carteira já entra com esse vendedor; sem carteira, cai na fila da frente.

**Why this priority**: evita cliente duplicado e disputa entre vendedores; base para as fases de pós-venda e campanha.

**Independent Test**: cadastrar um cliente com vendedor responsável, registrar um orçamento para ele e conferir que já
entra atribuído; transferir a carteira como administrador e conferir o registro da transferência.

**Acceptance Scenarios**:

1. **Given** um cliente com vendedor responsável, **When** chega um orçamento novo dele (site ou painel), **Then** o
   orçamento já entra em "Em atendimento" com esse vendedor.
2. **Given** um WhatsApp já cadastrado, **When** alguém tenta cadastrar outro cliente com o mesmo número, **Then** é
   recusado e a tela indica o cliente existente.
3. **Given** um vendedor, **When** ele abre a lista de clientes, **Then** vê só os da sua carteira e os sem dono; o
   administrador vê todos.
4. **Given** um vendedor, **When** ele tenta transferir a carteira de um cliente, **Then** é recusado; o administrador
   transfere e fica registrado quem, quando, de quem e para quem.
5. **Given** a ficha de um cliente, **When** aberta, **Then** mostra dados, orçamentos abertos e fechados, valor total
   ganho e data da última compra.

---

### User Story 4 - Orçamento lançado pelo painel (Priority: P2)

Pedidos que chegam por telefone, balcão, WhatsApp direto, visita ou indicação são lançados pelo botão
"+ Novo orçamento", escolhendo ou cadastrando o cliente, a frente, a origem e os itens.

**Why this priority**: sem isso, o funil só mostra o que veio do site e os números ficam incompletos.

**Independent Test**: lançar um orçamento de origem "Balcão" para um cliente novo e conferir que aparece no funil e na
ficha do cliente.

**Acceptance Scenarios**:

1. **Given** o formulário de novo orçamento, **When** salvo sem origem ou sem frente, **Then** é recusado com a
   mensagem do campo.
2. **Given** um vendedor que lança o orçamento, **When** salvo, **Then** o orçamento já entra assumido por ele; o
   administrador pode deixar na fila ou atribuir a um vendedor da frente.

---

### User Story 5 - Visão do funil: alertas, números e filtros (Priority: P3)

O funil mostra alertas nos cards (esfriando, sem resposta, proposta vencida), os números do topo e filtros por frente,
vendedor, origem e "Meu foco".

**Why this priority**: ajuda a não deixar cliente esfriar, mas o funil funciona sem isso.

**Independent Test**: com uma base de teste conhecida, conferir cada alerta e cada número do topo contra o esperado.

**Acceptance Scenarios**:

1. **Given** um orçamento "Novo" criado há mais de 2 horas úteis, **When** o funil é aberto, **Then** o card mostra
   "Esfriando"; fora do horário da loja o relógio não corre.
2. **Given** um orçamento em "Proposta enviada" há mais de 3 dias sem mudança, **Then** o card mostra "Sem resposta".
3. **Given** uma proposta com validade vencida e ainda em aberto, **Then** o card mostra "Proposta vencida".
4. **Given** a base de teste, **Then** os números do topo (novos hoje, em aberto, valor em negociação, ganhos no mês
   em quantidade e R$, taxa de conversão do mês) batem com o cálculo manual.
5. **Given** o filtro "Meu foco", **Then** só aparecem os orçamentos do vendedor logado.

### Edge Cases

- Carrinho vazio, WhatsApp com menos de 10 dígitos, quantidades zero ou negativas, mais de 50 itens: recusado com
  mensagem clara.
- Produto do carrinho que foi desativado no catálogo entre a montagem e o envio: o item é recusado e o produtor é
  avisado, para não registrar produto que a loja não vende mais; os demais itens seguem.
- O mesmo produtor envia o mesmo carrinho duas vezes em seguida (clique duplo): registra uma vez só.
- Robô preenchendo o formulário (campo invisível preenchido) ou muitos pedidos do mesmo IP ou do mesmo número em pouco
  tempo (mais de 5 por hora): recusado sem registrar.
- Dois usuários movendo o mesmo card ao mesmo tempo: o segundo recebe aviso de que o orçamento mudou e deve recarregar.
- Vendedor desativado com orçamentos e carteira: os orçamentos abertos e a carteira dele continuam visíveis ao
  administrador, que redistribui; não somem nem voltam sozinhos para a fila.
- Produto renomeado no catálogo depois do pedido: o orçamento continua mostrando o nome da época do pedido.
- Cliente arquivado não aparece nas listas de trabalho, mas o histórico e os números continuam contando.

## Requirements *(mandatory)*

### Functional Requirements

**Pedido do site**

- **FR-001**: O sistema MUST registrar o pedido do site antes de abrir o WhatsApp, com itens e quantidades, nome,
  WhatsApp, cidade/UF, observação opcional e aceite de promoções (desmarcado por padrão).
- **FR-002**: O sistema MUST gerar um número de pedido e incluí-lo na mensagem do WhatsApp; se o registro falhar, o
  WhatsApp MUST abrir mesmo assim com a mensagem atual.
- **FR-003**: O sistema MUST dividir o pedido em um orçamento por frente, deduzida da categoria de cada produto:
  drones, drones profissionais, peças de drone, geradores e softwares → Drones; irrigação → Irrigação; insumos e
  eucalipto → Gurguéia. Categoria nova criada no painel MUST ter a frente escolhida no cadastro.
- **FR-004**: Os itens MUST guardar o nome e o endereço (slug) do produto no momento do pedido. O catálogo não tem
  preço; o valor nasce na proposta.
- **FR-005**: O pedido público MUST ser protegido contra abuso: campo invisível anti-robô, limite de pedidos por IP e
  por número (5 por hora) e tamanho máximo do envio; pedido repetido idêntico em sequência MUST ser registrado uma vez.

**Clientes e carteira**

- **FR-006**: O sistema MUST manter um cadastro único de clientes pelo WhatsApp normalizado (só dígitos, com DDD e
  DDI 55); MUST NOT existir dois clientes com o mesmo número.
- **FR-007**: O cliente MUST ter: nome, WhatsApp, cidade/UF, fazenda(s) (texto livre), culturas (soja, milho, algodão,
  feijão, fruticultura, pastagem, outra), área aproximada em hectares, origem, vendedor responsável (opcional) e
  consentimento de promoções com data e canal. CPF/CNPJ MUST NOT ser coletado nesta fase.
- **FR-008**: Orçamento novo de cliente com vendedor responsável MUST entrar atribuído a ele; sem responsável, MUST
  cair na fila aberta da frente.
- **FR-009**: Só o administrador MUST poder transferir a carteira; cada transferência MUST ficar registrada (quem,
  quando, de quem, para quem).
- **FR-010**: Cliente e orçamento MUST NOT ser apagados, só arquivados. Pedidos do site sem nenhuma movimentação há
  12 meses e cujo cliente não tem outro orçamento MUST ser arquivados e ter nome e WhatsApp anonimizados (prazo
  provisório, ver Assumptions).

**Funil**

- **FR-011**: O orçamento MUST ter frente e origem obrigatórias. Origens: site, WhatsApp, telefone, balcão, visita,
  indicação.
- **FR-012**: Status, nesta ordem: Novo → Em atendimento → Proposta enviada → Negociação → Ganho; de qualquer status
  aberto → Perdido; "Fechar venda" também direto de Proposta enviada (cliente aceitou sem negociar). Qualquer outra
  transição MUST ser recusada com mensagem clara e sem mudar nada.
- **FR-013**: "Assumir" MUST gravar o vendedor e a hora da 1ª resposta. "Enviar proposta" MUST exigir valor total e
  validade (padrão 7 dias). "Fechar venda" MUST exigir valor final, forma de pagamento (Pix, boleto, cartão,
  financiamento, barter, outro) e data prevista de entrega. "Perdido" MUST exigir motivo (preço, prazo, concorrente,
  sem resposta, sem crédito, desistiu, outro com texto obrigatório).
- **FR-014**: Na negociação, o valor e os itens MUST poder ser ajustados, com o histórico de valores preservado.
- **FR-015**: "Voltar uma etapa" MUST ser permitido só ao responsável pelo orçamento e ao administrador. Reabrir Ganho
  ou Perdido MUST ser permitido só ao administrador, com justificativa obrigatória.
- **FR-016**: Toda mudança de status, valor, responsável ou reabertura MUST ficar no histórico do orçamento (quem,
  quando, de → para, observação).
- **FR-017**: Alterações simultâneas no mesmo orçamento MUST NOT sobrescrever uma à outra: a segunda recebe aviso.

**Perfis e permissões** (conferidas no servidor, nunca só escondendo botão)

- **FR-018**: Novo perfil **Vendedor**, ligado a uma ou mais frentes. Ele MUST: ver e assumir a fila aberta das suas
  frentes; mover só os orçamentos de que é responsável; ver e editar só os clientes da sua carteira e os sem dono;
  ver o catálogo, as categorias e as promoções sem editar.
- **FR-019**: O **Administrador** MUST poder tudo: mover e redistribuir qualquer orçamento, reabrir, transferir
  carteira e cadastrar vendedores com as suas frentes.
- **FR-020**: O **Editor** (perfil atual) MUST NOT acessar funil nem clientes; o que ele faz hoje continua igual.

**Visão do funil**

- **FR-021**: Alertas calculados no servidor, sem mudar o status: "Esfriando" (Novo há mais de 2 horas úteis, contando
  só o horário de funcionamento da loja), "Sem resposta" (Proposta enviada há mais de 3 dias sem mudança) e "Proposta
  vencida" (passou da validade e ainda aberto).
- **FR-022**: Números do topo calculados no servidor: novos hoje, em aberto, valor em negociação (soma das propostas
  abertas), ganhos no mês (quantidade e R$) e taxa de conversão do mês.
- **FR-023**: Filtros: frente, vendedor, origem e "Meu foco".

### Key Entities *(include if feature involves data)*

- **Cliente**: produtor ou empresa. WhatsApp único, dados de contato e da propriedade, vendedor responsável,
  consentimento de promoções (data e canal), arquivado ou ativo.
- **Pedido do site**: o envio do carrinho; tem o número mostrado ao cliente e agrupa os orçamentos gerados (um por
  frente).
- **Orçamento**: a oportunidade de venda. Cliente, frente, origem, status, responsável, 1ª resposta, proposta (valor,
  validade), fechamento (valor final, forma de pagamento, entrega prevista) ou perda (motivo), versão para edição
  simultânea.
- **Item do orçamento**: produto (nome e slug da época) e quantidade.
- **Evento do orçamento**: histórico de mudanças (status, valores, responsável, reabertura com justificativa).
- **Transferência de carteira**: registro de troca do vendedor responsável de um cliente.
- **Usuário / Vendedor**: o usuário atual ganha o perfil Vendedor e a lista de frentes.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% dos carrinhos enviados pelo site com o sistema no ar aparecem no funil, com os itens corretos.
- **SC-002**: Nenhum cliente duplicado para o mesmo WhatsApp numa base de teste com variações de escrita do número.
- **SC-003**: 100% das transições inválidas e das ações sem permissão testadas são recusadas, inclusive chamadas fora
  da tela.
- **SC-004**: O produtor continua chegando ao WhatsApp em 100% dos envios, inclusive com o sistema fora do ar.
- **SC-005**: Numa base de teste conhecida (4 clientes fictícios, orçamentos em todos os status), alertas e números
  do topo batem com o cálculo manual.
- **SC-006**: Um vendedor leva um orçamento de "Novo" a "Ganho" em menos de 2 minutos de cliques, sem ajuda.

## Assumptions

- Recomendações aprovadas em 11/11/2026: um orçamento por frente; validade de 7 dias; "esfriando" em 2 horas úteis;
  "sem resposta" em 3 dias; formas de pagamento listadas no FR-013; sem CPF/CNPJ; Editor fora do funil.
- **Provisório, confirmar com a loja:** os vendedores reais e as frentes de cada um (até lá, usuários fictícios); o
  prazo de 12 meses para arquivar e anonimizar pedidos parados; o mapeamento categoria → frente do FR-003.
- O "horário útil" usa um expediente estruturado nas configurações do CRM (o horário da loja é texto livre para o site);
  padrão seg–sex 07:30–18:00 e sáb 07:30–12:00, editável pelo administrador.
- Carteira × frente: o orçamento só entra direto com o vendedor da carteira se ele atende aquela frente; senão vai para a
  fila da frente. Quem assume um orçamento de cliente sem dono passa a ter o cliente na carteira.
- Card na fila (sem dono): o vendedor assume antes de mexer; só o administrador marca "Perdido" direto da fila.
- Taxa de conversão do mês = ganhos ÷ (ganhos + perdidos) fechados no mês.
- **Exceção à constituição (princípios 1 e 2):** o formulário de `/orcamento` ganha o campo WhatsApp e a caixa de
  aceite de promoções; é a única página pública cujo visual muda, e a referência visual dela é atualizada de forma
  explícita. O resto do site não muda.
- O formulário "Solicitar projeto" (irrigação/drone) continua só abrindo o WhatsApp nesta fase; entra no funil numa
  etapa futura, se a loja quiser.
- O número informado no site não é comprovado nesta fase (nenhuma mensagem é enviada a ele). A comprovação pelo próprio
  WhatsApp do cliente entra na fase 2, antes de qualquer envio automático.
- Fora desta fase: WhatsApp automático e chat, equipamentos e revisões criados ao fechar venda, campanhas, metas,
  comissões e relatórios de vendas.
