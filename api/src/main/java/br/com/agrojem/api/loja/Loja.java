package br.com.agrojem.api.loja;

import br.com.agrojem.api.loja.LojaDtos.Horario;
import br.com.agrojem.api.loja.LojaDtos.Instagram;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.List;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Linha única (id = 1) com o que a loja pode mudar sozinha no painel. Nome, marcas e textos de SEO seguem no site.ts. */
@Entity
public class Loja {
    @Id
    private Short id;

    String whatsapp;
    String telefoneExibicao;
    String rua;
    String bairro;
    String cidade;
    String uf;
    String cep;
    double latitude;
    double longitude;

    @JdbcTypeCode(SqlTypes.JSON)
    List<Horario> horario;

    @JdbcTypeCode(SqlTypes.JSON)
    List<String> regiaoAtendida;

    @JdbcTypeCode(SqlTypes.JSON)
    Instagram instagram;

    Instant atualizadoEm;

    @Version
    long versao;

    @PreUpdate
    void carimbar() {
        atualizadoEm = Instant.now();
    }
}
