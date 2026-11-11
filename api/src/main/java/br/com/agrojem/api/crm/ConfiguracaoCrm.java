package br.com.agrojem.api.crm;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.List;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Linha única (id = 1) com os prazos do funil e o expediente usado para contar horas úteis. */
@Entity
public class ConfiguracaoCrm {
    /** Um intervalo de atendimento: dia 1 = segunda ... 7 = domingo; horas "HH:mm" no fuso da loja. */
    public record Expediente(int dia, String inicio, String fim) {}

    @Id
    Short id;
    int validadePropostaDias;
    int esfriandoHoras;
    int semRespostaDias;
    int retencaoMeses;
    @JdbcTypeCode(SqlTypes.JSON)
    List<Expediente> expediente;
    @Version
    long versao;
    Instant atualizadoEm;

    @PreUpdate
    void carimbar() {
        atualizadoEm = Instant.now();
    }

    public int getValidadePropostaDias() { return validadePropostaDias; }
    public int getEsfriandoHoras() { return esfriandoHoras; }
    public int getSemRespostaDias() { return semRespostaDias; }
    public int getRetencaoMeses() { return retencaoMeses; }
    public List<Expediente> getExpediente() { return expediente; }
}
