package br.com.agrojem.api.evento;

import br.com.agrojem.api.comum.Limitador;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.nio.charset.StandardCharsets;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Contagem própria de cliques no WhatsApp (não depende do GA4 nem do consentimento, porque não tem dado pessoal).
 * SQL direto com JdbcClient: são só inserts e agregações, sem entidade para gerenciar.
 */
@RestController
public class EventoController {
    public record CliqueForm(
            @NotBlank @Pattern(regexp = "botao_flutuante|produto|orcamento|form_projeto|promocao|cabecalho|pagina", message = "origem inválida") String origem,
            @Pattern(regexp = "drones|irrigacao|geral", message = "setor inválido") String setor,
            @Size(max = 50) List<@Pattern(regexp = "^[a-z0-9]+(-[a-z0-9]+)*$") @Size(max = 120) String> produtos) {}

    public record Contagem(String chave, long cliques) {}

    public record ProdutoContagem(String slug, String nome, long cliques) {}

    public record Metricas(int dias, long total, List<Contagem> porDia, List<Contagem> porOrigem, List<Contagem> porSetor, List<ProdutoContagem> produtos) {}

    private static final ZoneId FUSO = ZoneId.of("America/Fortaleza");
    private static final String DIA = "(ocorrido_em at time zone 'America/Fortaleza')::date";
    private final JdbcClient db;
    private final Limitador limitador;
    private final ObjectMapper json;

    EventoController(JdbcClient db, Limitador limitador, ObjectMapper json) {
        this.db = db;
        this.limitador = limitador;
        this.json = json;
    }

    @PostMapping("/v1/eventos/clique-whatsapp")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void clique(@Valid @RequestBody CliqueForm form, HttpServletRequest req) throws JsonProcessingException {
        limitador.verificar("clique", limitador.ip(req), 20, Duration.ofMinutes(1));
        db.sql("insert into evento_clique (origem, setor, produtos) values (?, ?, ?::jsonb)")
                .params(form.origem(), form.setor(), json.writeValueAsString(form.produtos() == null ? List.of() : form.produtos()))
                .update();
    }

    @GetMapping("/v1/admin/metricas")
    @Transactional(readOnly = true)
    public Metricas metricas(@RequestParam(defaultValue = "30") int dias) {
        Timestamp desde = desdeInstant(dias);
        String filtro = " from evento_clique where ocorrido_em >= ? ";
        return new Metricas(periodo(dias),
                db.sql("select count(*)" + filtro).param(desde).query(Long.class).single(),
                contar("to_char(" + DIA + ", 'YYYY-MM-DD')", filtro, desde),
                contar("origem", filtro, desde),
                contar("coalesce(setor, 'nao_informado')", filtro, desde),
                db.sql("""
                        select x.slug, coalesce(p.nome, x.slug) as nome, count(*) as cliques
                        from evento_clique e cross join lateral jsonb_array_elements_text(e.produtos) as x(slug)
                        left join produto p on p.slug = x.slug
                        where e.ocorrido_em >= ?
                        group by x.slug, p.nome order by cliques desc, nome limit 20""")
                        .param(desde).query(ProdutoContagem.class).list());
    }

    /** CSV com ";" e BOM: abre certo no Excel em português. */
    @GetMapping("/v1/admin/metricas.csv")
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> csv(@RequestParam(defaultValue = "30") int dias) {
        String conteudo = db.sql("select dia, origem, setor, produtos, count(*) as cliques from (select to_char(" + DIA + ", 'YYYY-MM-DD') as dia, origem, "
                        + "coalesce(setor, '') as setor, coalesce((select string_agg(v, ',') from jsonb_array_elements_text(produtos) v), '') as produtos "
                        + "from evento_clique where ocorrido_em >= ?) t group by 1, 2, 3, 4 order by 1, 2, 3, 4")
                .param(desdeInstant(dias))
                .query(rs -> {
                    StringBuilder csv = new StringBuilder("\uFEFFdia;origem;setor;produtos;cliques\n");
                    while (rs.next()) {
                        csv.append(rs.getString("dia")).append(';').append(rs.getString("origem")).append(';')
                                .append(rs.getString("setor")).append(';').append(rs.getString("produtos"))
                                .append(';').append(rs.getLong("cliques")).append('\n');
                    }
                    return csv.toString();
                });
        return ResponseEntity.ok()
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"cliques-whatsapp-" + periodo(dias) + "-dias.csv\"")
                .body(conteudo.getBytes(StandardCharsets.UTF_8));
    }

    private List<Contagem> contar(String coluna, String filtro, Timestamp desde) {
        return db.sql("select " + coluna + " as chave, count(*) as cliques" + filtro + "group by 1 order by " + (coluna.startsWith("to_char") ? "1" : "2 desc"))
                .param(desde).query(Contagem.class).list();
    }

    /** Só 30, 90 ou 365 dias (o que a tela oferece). */
    private static int periodo(int dias) {
        return dias == 90 || dias == 365 ? dias : 30;
    }

    /** Início do dia local convertido para Instant/Timestamp: permite usar índice B-tree em ocorrido_em. */
    private static Timestamp desdeInstant(int dias) {
        LocalDate inicio = LocalDate.now(FUSO).minusDays(periodo(dias) - 1L);
        return Timestamp.from(inicio.atStartOfDay(FUSO).toInstant());
    }
}
