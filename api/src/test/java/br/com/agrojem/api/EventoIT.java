package br.com.agrojem.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mock.web.MockMultipartFile;

class EventoIT extends TesteIntegracao {
    @Autowired
    JdbcClient db;

    private void clique(String ip, String json, int esperado) throws Exception {
        mvc.perform(post("/v1/eventos/clique-whatsapp").with(r -> { r.setRemoteAddr(ip); return r; })
                        .contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().is(esperado));
    }

    @Test
    void registraCliqueSemDadoPessoalEMostraNasMetricas() throws Exception {
        clique("10.2.0.1", "{\"origem\":\"orcamento\",\"setor\":\"irrigacao\",\"produtos\":[\"aspersores-senninger\",\"tubos-pvc-irrigacao\"]}", 204);
        clique("10.2.0.1", "{\"origem\":\"botao_flutuante\",\"setor\":\"drones\"}", 204);
        clique("10.2.0.1", "{\"origem\":\"inventada\"}", 400);

        // a tabela não tem nenhuma coluna de IP
        List<String> colunas = db.sql("select column_name from information_schema.columns where table_name = 'evento_clique'").query(String.class).list();
        assertThat(colunas).containsExactlyInAnyOrder("id", "ocorrido_em", "origem", "setor", "produtos");

        mvc.perform(get("/v1/admin/metricas?dias=90").cookie(admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dias").value(90))
                .andExpect(jsonPath("$.porOrigem[*].chave", hasItem("orcamento")))
                .andExpect(jsonPath("$.produtos[*].slug", hasItem("aspersores-senninger")));

        String csv = mvc.perform(get("/v1/admin/metricas.csv?dias=30").cookie(admin())).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
        assertThat(csv).startsWith("﻿dia;origem;setor;produtos;cliques").contains("orcamento;irrigacao;aspersores-senninger,tubos-pvc-irrigacao;1");
    }

    @Test
    void rateLimitPorIp() throws Exception {
        for (int i = 0; i < 20; i++) clique("10.3.0.1", "{\"origem\":\"cabecalho\"}", 204);
        clique("10.3.0.1", "{\"origem\":\"cabecalho\"}", 429);
        clique("10.3.0.2", "{\"origem\":\"cabecalho\"}", 204); // outro IP segue normal
    }

    @Test
    void uploadSoAceitaImagemDeVerdadeEGeraAsLarguras() throws Exception {
        BufferedImage img = new BufferedImage(1500, 1000, BufferedImage.TYPE_INT_RGB);
        ByteArrayOutputStream png = new ByteArrayOutputStream();
        ImageIO.write(img, "png", png);

        String json = mvc.perform(multipart("/v1/admin/imagens").file(new MockMultipartFile("arquivo", "foto.png", "image/png", png.toByteArray())).cookie(admin()))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String url = com.jayway.jsonpath.JsonPath.read(json, "$.url");
        assertThat(url).matches("/imagens/uploads/[0-9a-f-]+\\.webp");
        String nome = url.substring(url.lastIndexOf('/') + 1);
        for (String pasta : List.of("", "_w640/", "_w1080/", "_w1920/")) {
            assertThat(Files.exists(Path.of("target/uploads-teste/uploads/" + pasta + nome))).as(pasta).isTrue();
        }

        // texto com extensão .png e Content-Type mentiroso é recusado
        mvc.perform(multipart("/v1/admin/imagens").file(new MockMultipartFile("arquivo", "x.png", "image/png", "<svg onload=alert(1)>".getBytes())).cookie(admin()))
                .andExpect(status().isUnsupportedMediaType());
    }
}
