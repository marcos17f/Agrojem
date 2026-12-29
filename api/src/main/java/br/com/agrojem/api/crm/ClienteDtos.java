package br.com.agrojem.api.crm;

import br.com.agrojem.api.usuario.Usuario;
import br.com.agrojem.api.usuario.Usuario.Perfil;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.Set;

public final class ClienteDtos {
    private ClienteDtos() {}

    public record PessoaDto(Long id, String nome) {
        static PessoaDto de(Usuario u) {
            return u == null ? null : new PessoaDto(u.getId(), u.getNome());
        }
    }

    /** Quem pode receber orçamento ou carteira (filtros e atribuição no painel). */
    public record VendedorDto(Long id, String nome, Perfil perfil, Set<Frente> frentes) {
        static VendedorDto de(Usuario u) {
            return new VendedorDto(u.getId(), u.getNome(), u.getPerfil(), Set.copyOf(u.getFrentes()));
        }
    }

    public record ClienteResumo(Long id, String nome, String whatsapp, String cidade, String uf, Origem origem,
                                PessoaDto vendedor, boolean aceitaPromocoes, boolean arquivado) {
        static ClienteResumo de(Cliente c) {
            return new ClienteResumo(c.getId(), c.getNome(), c.getWhatsapp(), c.getCidade(), c.getUf(), c.getOrigem(),
                    PessoaDto.de(c.getVendedor()), c.isAceitaPromocoes(), c.isArquivado());
        }
    }

    public record TransferenciaDto(PessoaDto de, PessoaDto para, PessoaDto por, Instant em) {
        static TransferenciaDto de(CarteiraTransferencia t) {
            return new TransferenciaDto(PessoaDto.de(t.getDe()), PessoaDto.de(t.getPara()), PessoaDto.de(t.getUsuario()), t.getCriadoEm());
        }
    }

    /** Ficha completa. Os orçamentos do cliente vêm na mesma resposta (montados pelo serviço do funil). */
    /** Exportação LGPD (pedido do titular): cadastro, orçamentos, carteira, chat e agenda. */
    public record ExportacaoDto(ClienteDto cliente, List<ConversaService.MensagemDto> mensagens,
                                List<AgendaService.CompromissoDto> compromissos, Instant geradoEm) {}

    public record ClienteDto(Long id, String nome, String whatsapp, String cidade, String uf, String fazendas,
                             List<Cultura> culturas, BigDecimal areaHa, Origem origem, PessoaDto vendedor,
                             boolean aceitaPromocoes, Instant consentimentoEm, String consentimentoCanal,
                             boolean arquivado, Instant criadoEm, long versao, List<TransferenciaDto> carteira,
                             List<OrcamentoDtos.OrcamentoResumo> orcamentos, BigDecimal totalGanho, Instant ultimaCompra) {
        static ClienteDto de(Cliente c, List<TransferenciaDto> carteira, List<Orcamento> orcamentos) {
            List<Orcamento> ganhos = orcamentos.stream().filter(o -> o.getStatus() == StatusOrcamento.GANHO).toList();
            return new ClienteDto(c.getId(), c.getNome(), c.getWhatsapp(), c.getCidade(), c.getUf(), c.getFazendas(),
                    List.copyOf(c.getCulturas()), c.getAreaHa(), c.getOrigem(), PessoaDto.de(c.getVendedor()),
                    c.isAceitaPromocoes(), c.getConsentimentoEm(), c.getConsentimentoCanal(), c.isArquivado(),
                    c.getCriadoEm(), c.getVersao(), carteira,
                    orcamentos.stream().map(OrcamentoDtos.OrcamentoResumo::de).toList(),
                    ganhos.stream().map(Orcamento::getValorFinal).filter(Objects::nonNull).reduce(BigDecimal.ZERO, BigDecimal::add),
                    ganhos.stream().map(Orcamento::getFechadoEm).filter(Objects::nonNull).max(Instant::compareTo).orElse(null));
        }
    }

    public record ClienteForm(
            @NotBlank(message = "informe o nome") @Size(max = 120, message = "no máximo 120 caracteres") String nome,
            @NotBlank(message = "informe o WhatsApp com DDD") @Size(max = 30) String whatsapp,
            @NotBlank(message = "informe a cidade") @Size(max = 80, message = "no máximo 80 caracteres") String cidade,
            @Pattern(regexp = "^$|^[A-Z]{2}$", message = "UF com 2 letras maiúsculas") String uf,
            @Size(max = 300, message = "no máximo 300 caracteres") String fazendas,
            @Size(max = 7) List<@NotNull Cultura> culturas,
            @DecimalMin(value = "0", message = "a área não pode ser negativa") @DecimalMax(value = "999999999", message = "área grande demais") BigDecimal areaHa,
            @NotNull(message = "escolha a origem") Origem origem,
            boolean aceitaPromocoes,
            /** Só o administrador escolhe a carteira na criação; o vendedor que cadastra fica com o cliente. */
            Long vendedorId,
            Long versao) {}

    public record CarteiraForm(Long vendedorId) {}

    public record ArquivadoForm(boolean arquivado) {}
}
