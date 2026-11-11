package br.com.agrojem.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.agrojem.api.crm.RetencaoCrm;
import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import java.time.LocalDate;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.ResultActions;

/** Spec 002, histórias 2, 4 e 5: funil por botões, permissões no servidor, histórico, alertas, números e retenção. */
class OrcamentoIT extends TesteIntegracao {
    private static final LocalDate HOJE = LocalDate.now(ZoneId.of("America/Fortaleza"));

    @Autowired
    JdbcClient db;

    @Autowired
    RetencaoCrm retencao;

    // ---------- apoio ----------

    private long cliente(Cookie quem) throws Exception {
        String r = mvc.perform(post("/v1/admin/crm/clientes").cookie(quem).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Produtor\",\"whatsapp\":\"" + numeroFicticio() + "\",\"cidade\":\"Bom Jesus\",\"origem\":\"TELEFONE\"}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(r, "$.id")).longValue();
    }

    private long orcamento(Cookie quem, long clienteId, String frente) throws Exception {
        String r = mvc.perform(post("/v1/admin/crm/orcamentos").cookie(quem).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"clienteId\":" + clienteId + ",\"frente\":\"" + frente + "\",\"origem\":\"BALCAO\","
                                + "\"itens\":[{\"produtoNome\":\"Kit de bicos\",\"quantidade\":2}]}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(r, "$.card.id")).longValue();
    }

    /** Orçamento na fila (sem dono) da frente: criado pelo administrador para um cliente sem carteira. */
    private long naFila(String frente) throws Exception {
        Cookie admin = admin();
        return orcamento(admin, cliente(admin), frente);
    }

    private ResultActions acao(Cookie quem, long id, String acao, String corpo) throws Exception {
        return mvc.perform(post("/v1/admin/crm/orcamentos/" + id + "/" + acao).cookie(quem).contentType(MediaType.APPLICATION_JSON).content(corpo));
    }

    private long id(Cookie quem) throws Exception {
        return ((Number) JsonPath.read(mvc.perform(get("/v1/auth/eu").cookie(quem)).andReturn().getResponse().getContentAsString(), "$.id")).longValue();
    }

    // ---------- testes ----------

    @Test
    void fluxoCompletoAteGanhoComHistoricoEFichaDoCliente() throws Exception {
        Cookie vendedor = novoUsuario("VENDEDOR", "DRONES");
        long id = naFila("DRONES");

        acao(vendedor, id, "assumir", "{}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.card.status").value("EM_ATENDIMENTO"))
                .andExpect(jsonPath("$.card.vendedor.nome").value("VENDEDOR de teste"))
                .andExpect(jsonPath("$.primeiraRespostaEm", notNullValue()));
        acao(vendedor, id, "proposta", "{}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.valor").value("informe o valor total"));
        acao(vendedor, id, "proposta", "{\"valor\":185000}")
                .andExpect(jsonPath("$.card.status").value("PROPOSTA_ENVIADA"))
                .andExpect(jsonPath("$.card.validadeProposta").value(HOJE.plusDays(7).toString()));
        acao(vendedor, id, "negociacao", "{}").andExpect(jsonPath("$.card.status").value("NEGOCIACAO"));
        acao(vendedor, id, "valor", "{\"valor\":179500}").andExpect(jsonPath("$.card.valorProposta").value(179500));
        acao(vendedor, id, "ganho", "{\"valorFinal\":179500,\"entregaPrevista\":\"" + HOJE.plusDays(10) + "\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.formaPagamento").value("escolha a forma de pagamento"));
        String fechado = acao(vendedor, id, "ganho", "{\"valorFinal\":179500,\"formaPagamento\":\"BARTER\",\"entregaPrevista\":\"" + HOJE.plusDays(10) + "\"}")
                .andExpect(jsonPath("$.card.status").value("GANHO"))
                .andExpect(jsonPath("$.card.formaPagamento").value("BARTER"))
                .andReturn().getResponse().getContentAsString();
        // histórico: os dois valores da proposta continuam visíveis
        assertThat(JsonPath.<java.util.List<String>>read(fechado, "$.historico[*].tipo"))
                .containsSubsequence("CRIADO", "STATUS", "STATUS", "VALOR", "STATUS", "VALOR", "STATUS", "VALOR");
        assertThat(JsonPath.<java.util.List<Number>>read(fechado, "$.historico[?(@.tipo == 'VALOR')].valor"))
                .extracting(Number::intValue).containsExactly(185000, 179500, 179500);

        long clienteId = ((Number) JsonPath.read(fechado, "$.card.cliente.id")).longValue();
        mvc.perform(get("/v1/admin/crm/clientes/" + clienteId).cookie(vendedor))
                .andExpect(jsonPath("$.vendedor.nome").value("VENDEDOR de teste")) // quem assumiu cliente sem dono fica com ele
                .andExpect(jsonPath("$.totalGanho").value(179500))
                .andExpect(jsonPath("$.ultimaCompra", notNullValue()))
                .andExpect(jsonPath("$.orcamentos[0].status").value("GANHO"));
    }

    @Test
    void transicaoInvalidaE409SemMudarNada() throws Exception {
        Cookie admin = admin();
        long id = naFila("IRRIGACAO");
        acao(admin, id, "ganho", "{\"valorFinal\":10,\"formaPagamento\":\"PIX\",\"entregaPrevista\":\"" + HOJE + "\"}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Transição não permitida: de \"Novo\" para \"Ganho\"."));
        acao(admin, id, "assumir", "{}").andExpect(status().isOk());
        acao(admin, id, "negociacao", "{}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail").value("Transição não permitida: de \"Em atendimento\" para \"Negociação\"."));
        mvc.perform(get("/v1/admin/crm/orcamentos/" + id).cookie(admin)).andExpect(jsonPath("$.card.status").value("EM_ATENDIMENTO"));
    }

    @Test
    void vendedorSoMexeNosSeusEVeAFilaDaSuaFrente() throws Exception {
        Cookie ana = novoUsuario("VENDEDOR", "DRONES");
        Cookie beto = novoUsuario("VENDEDOR", "DRONES");
        Cookie irrigacao = novoUsuario("VENDEDOR", "IRRIGACAO");
        long id = naFila("DRONES");

        mvc.perform(get("/v1/admin/crm/orcamentos").cookie(irrigacao)).andExpect(jsonPath("$.cards[*].id", not(hasItem((int) id))));
        mvc.perform(get("/v1/admin/crm/orcamentos/" + id).cookie(irrigacao)).andExpect(status().isForbidden());
        acao(irrigacao, id, "assumir", "{}")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.detail").value("Você não atende a frente deste orçamento."));
        mvc.perform(get("/v1/admin/crm/orcamentos").cookie(beto)).andExpect(jsonPath("$.cards[*].id", hasItem((int) id)));
        acao(beto, id, "perdido", "{\"motivo\":\"PRECO\"}")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.detail").value("Assuma o orçamento antes de mexer nele."));

        acao(ana, id, "assumir", "{}").andExpect(status().isOk());
        acao(beto, id, "proposta", "{\"valor\":100}")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.detail").value("Este orçamento é de outro vendedor."));
        acao(beto, id, "assumir", "{}").andExpect(status().isConflict()); // já não está na fila
        mvc.perform(get("/v1/admin/crm/orcamentos/" + id).cookie(beto)).andExpect(status().isForbidden());
        mvc.perform(get("/v1/admin/crm/orcamentos?meuFoco=true").cookie(ana)).andExpect(jsonPath("$.cards[*].id", hasItem((int) id)));

        // redistribuir: só o administrador, e só para quem atende a frente
        acao(ana, id, "responsavel", "{\"vendedorId\":" + id(beto) + "}").andExpect(status().isForbidden());
        acao(admin(), id, "responsavel", "{\"vendedorId\":" + id(irrigacao) + "}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.vendedorId").value("este vendedor não atende esta frente"));
        acao(admin(), id, "responsavel", "{\"vendedorId\":" + id(beto) + "}")
                .andExpect(jsonPath("$.card.vendedor.id").value(id(beto)))
                .andExpect(jsonPath("$.historico[-1].tipo").value("RESPONSAVEL"));
    }

    @Test
    void voltarEtapaEReabrirComJustificativa() throws Exception {
        Cookie ana = novoUsuario("VENDEDOR", "GURGUEIA");
        Cookie admin = admin();
        long id = naFila("GURGUEIA");
        acao(ana, id, "assumir", "{}");
        acao(ana, id, "proposta", "{\"valor\":5000}");
        acao(ana, id, "voltar", "{}").andExpect(jsonPath("$.card.status").value("EM_ATENDIMENTO"));
        acao(ana, id, "voltar", "{}")
                .andExpect(jsonPath("$.card.status").value("NOVO"))
                .andExpect(jsonPath("$.card.vendedor").doesNotExist()); // devolvido para a fila
        acao(ana, id, "voltar", "{}").andExpect(status().isForbidden()); // na fila não é de ninguém

        acao(ana, id, "assumir", "{}");
        acao(ana, id, "perdido", "{\"motivo\":\"OUTRO\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.texto").value("descreva o motivo"));
        acao(ana, id, "perdido", "{\"motivo\":\"OUTRO\",\"texto\":\"Comprou usado\"}").andExpect(jsonPath("$.card.status").value("PERDIDO"));
        acao(ana, id, "reabrir", "{\"justificativa\":\"cliente voltou\"}").andExpect(status().isForbidden());
        acao(admin, id, "reabrir", "{}").andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.justificativa").exists());
        acao(admin, id, "reabrir", "{\"justificativa\":\"Cliente voltou a negociar\"}")
                .andExpect(jsonPath("$.card.status").value("EM_ATENDIMENTO"))
                .andExpect(jsonPath("$.card.motivoPerda").doesNotExist())
                .andExpect(jsonPath("$.historico[-1].tipo").value("REABERTO"))
                .andExpect(jsonPath("$.historico[-1].observacao").value("Cliente voltou a negociar"));
    }

    @Test
    void versaoAntigaDa409() throws Exception {
        Cookie admin = admin();
        long id = naFila("DRONES");
        long versao = ((Number) JsonPath.read(acao(admin, id, "assumir", "{\"versao\":0}").andReturn().getResponse().getContentAsString(), "$.card.versao")).longValue();
        acao(admin, id, "proposta", "{\"valor\":10,\"versao\":" + versao + "}").andExpect(status().isOk());
        acao(admin, id, "negociacao", "{\"versao\":" + versao + "}").andExpect(status().isConflict()); // outra aba ainda com a versão velha
    }

    @Test
    void carteiraSoAtribuiQuandoOVendedorAtendeAFrente() throws Exception {
        Cookie drones = novoUsuario("VENDEDOR", "DRONES");
        long clienteDele = cliente(drones); // quem cadastra fica com o cliente
        Cookie admin = admin();
        long mesmaFrente = orcamento(admin, clienteDele, "DRONES");
        long outraFrente = orcamento(admin, clienteDele, "IRRIGACAO");
        mvc.perform(get("/v1/admin/crm/orcamentos/" + mesmaFrente).cookie(admin))
                .andExpect(jsonPath("$.card.status").value("EM_ATENDIMENTO"))
                .andExpect(jsonPath("$.card.vendedor.id").value(id(drones)));
        mvc.perform(get("/v1/admin/crm/orcamentos/" + outraFrente).cookie(admin))
                .andExpect(jsonPath("$.card.status").value("NOVO"))
                .andExpect(jsonPath("$.card.vendedor").doesNotExist());
        // o vendedor lança orçamento de uma frente que não atende: vai para a fila de quem atende
        long lancado = orcamento(drones, clienteDele, "GURGUEIA");
        mvc.perform(get("/v1/admin/crm/orcamentos/" + lancado).cookie(admin)).andExpect(jsonPath("$.card.status").value("NOVO"));
    }

    @Test
    void itemDoCatalogoUsaONomeDoProdutoEOrigemSiteNaoEntraPeloPainel() throws Exception {
        Cookie admin = admin();
        long c = cliente(admin);
        mvc.perform(post("/v1/admin/crm/orcamentos").cookie(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"clienteId\":" + c + ",\"frente\":\"DRONES\",\"origem\":\"VISITA\",\"itens\":[{\"produtoSlug\":\"dji-agras-t100\",\"quantidade\":1}]}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.card.itens[0].produtoNome").value("DJI Agras T100"));
        mvc.perform(post("/v1/admin/crm/orcamentos").cookie(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"clienteId\":" + c + ",\"frente\":\"DRONES\",\"origem\":\"VISITA\",\"itens\":[{\"produtoSlug\":\"nao-existe\",\"quantidade\":1}]}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos['itens[0].produtoSlug']").value("produto fora do catálogo"));
        mvc.perform(post("/v1/admin/crm/orcamentos").cookie(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"clienteId\":" + c + ",\"frente\":\"DRONES\",\"origem\":\"SITE\",\"itens\":[{\"produtoNome\":\"x\",\"quantidade\":1}]}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.origem").exists());
        mvc.perform(post("/v1/admin/crm/orcamentos").cookie(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"clienteId\":" + c + ",\"frente\":\"DRONES\",\"origem\":\"VISITA\",\"itens\":[]}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.itens").value("inclua pelo menos um item"));
    }

    @Test
    void alertasENumerosDoTopo() throws Exception {
        Cookie v = novoUsuario("VENDEDOR", "IRRIGACAO");
        long vid = id(v);
        long[] ids = new long[5];
        for (int i = 0; i < 5; i++) {
            ids[i] = naFila("IRRIGACAO");
            acao(v, ids[i], "assumir", "{}");
        }
        acao(v, ids[1], "proposta", "{\"valor\":1000}");
        acao(v, ids[2], "proposta", "{\"valor\":500}");
        acao(v, ids[2], "negociacao", "{}");
        acao(v, ids[3], "proposta", "{\"valor\":2500}");
        acao(v, ids[3], "ganho", "{\"valorFinal\":2000,\"formaPagamento\":\"PIX\",\"entregaPrevista\":\"" + HOJE + "\"}");
        acao(v, ids[4], "perdido", "{\"motivo\":\"PRAZO\"}");

        mvc.perform(get("/v1/admin/crm/orcamentos?vendedor=" + vid).cookie(admin()))
                .andExpect(jsonPath("$.numeros.novosHoje").value(5))
                .andExpect(jsonPath("$.numeros.emAberto").value(3))
                .andExpect(jsonPath("$.numeros.valorEmNegociacao").value(1500))
                .andExpect(jsonPath("$.numeros.ganhosMes").value(1))
                .andExpect(jsonPath("$.numeros.valorGanhoMes").value(2000))
                .andExpect(jsonPath("$.numeros.conversaoMes").value(50))
                .andExpect(jsonPath("$.validadePadraoDias").value(7));

        // "sem resposta" (proposta parada há 5 dias) e "proposta vencida" (validade ontem)
        db.sql("update orcamento set status_desde = now() - interval '5 days', validade_proposta = ? where id = ?").params(HOJE.minusDays(1), ids[1]).update();
        // "esfriando": na fila há 10 dias (passa de 2 horas úteis em qualquer expediente)
        long fila = naFila("IRRIGACAO");
        db.sql("update orcamento set status_desde = now() - interval '10 days' where id = ?").param(fila).update();
        mvc.perform(get("/v1/admin/crm/orcamentos/" + ids[1]).cookie(admin()))
                .andExpect(jsonPath("$.card.alertas", contains("SEM_RESPOSTA", "PROPOSTA_VENCIDA")));
        mvc.perform(get("/v1/admin/crm/orcamentos/" + fila).cookie(admin())).andExpect(jsonPath("$.card.alertas", contains("ESFRIANDO")));
        mvc.perform(get("/v1/admin/crm/orcamentos/" + ids[0]).cookie(admin())).andExpect(jsonPath("$.card.alertas").isEmpty());
    }

    @Test
    void retencaoAnonimizaSoOPedidoDoSiteParadoESemAceite() throws Exception {
        long parado = db.sql("insert into cliente (nome, whatsapp, cidade, origem, atualizado_em) values ('Lead antigo', '5500999990001', 'Bom Jesus', 'SITE', now() - interval '13 months') returning id")
                .query(Long.class).single();
        long comAceite = db.sql("insert into cliente (nome, whatsapp, cidade, origem, aceita_promocoes, consentimento_em, consentimento_canal, atualizado_em) values ('Aceitou', '5500999990002', 'Bom Jesus', 'SITE', true, now(), 'site', now() - interval '13 months') returning id")
                .query(Long.class).single();
        for (long c : new long[] {parado, comAceite}) {
            db.sql("insert into orcamento (cliente_id, frente, origem, status, criado_em, atualizado_em) values (?, 'DRONES', 'SITE', 'NOVO', now() - interval '13 months', now() - interval '13 months')").param(c).update();
        }
        retencao.aplicar();
        assertThat(db.sql("select nome from cliente where id = ?").param(parado).query(String.class).single()).isEqualTo("Cliente anonimizado");
        assertThat(db.sql("select bool_and(arquivado) from orcamento where cliente_id = ?").param(parado).query(Boolean.class).single()).isTrue();
        assertThat(db.sql("select nome from cliente where id = ?").param(comAceite).query(String.class).single()).isEqualTo("Aceitou");
    }
}
