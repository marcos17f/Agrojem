package br.com.agrojem.api.promocao;

import br.com.agrojem.api.comum.CampoInvalidoException;
import br.com.agrojem.api.comum.ConteudoAlterado;
import br.com.agrojem.api.comum.NaoEncontradoException;
import br.com.agrojem.api.comum.RegraException;
import br.com.agrojem.api.comum.Slugs;
import br.com.agrojem.api.produto.Produto;
import br.com.agrojem.api.produto.ProdutoRepository;
import br.com.agrojem.api.promocao.PromocaoDtos.PromocaoDto;
import br.com.agrojem.api.promocao.PromocaoDtos.PromocaoForm;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class PromocaoService {
    /** Datas de promoção seguem o fuso da loja (Piauí, UTC-3). */
    static final ZoneId FUSO = ZoneId.of("America/Fortaleza");
    private static final Logger log = LoggerFactory.getLogger(PromocaoService.class);

    private final PromocaoRepository promocoes;
    private final ProdutoRepository produtos;
    private final ApplicationEventPublisher eventos;

    public PromocaoService(PromocaoRepository promocoes, ProdutoRepository produtos, ApplicationEventPublisher eventos) {
        this.promocoes = promocoes;
        this.produtos = produtos;
        this.eventos = eventos;
    }

    static LocalDate hoje() {
        return LocalDate.now(FUSO);
    }

    @Transactional(readOnly = true)
    public List<PromocaoDto> vigentes() {
        LocalDate hoje = hoje();
        return promocoes.vigentes(hoje).stream().map(p -> PromocaoDto.de(p, hoje)).toList();
    }

    @Transactional(readOnly = true)
    public List<PromocaoDto> todas() {
        LocalDate hoje = hoje();
        return promocoes.findAllByOrderByInicioDescIdDesc().stream().map(p -> PromocaoDto.de(p, hoje)).toList();
    }

    @Transactional(readOnly = true)
    public PromocaoDto porId(long id) {
        return PromocaoDto.de(buscar(id), hoje());
    }

    public PromocaoDto criar(PromocaoForm form) {
        Promocao p = new Promocao();
        p.setSlug(slugLivre(form.slug(), form.titulo()));
        preencher(p, form);
        return salvar(p);
    }

    public PromocaoDto editar(long id, PromocaoForm form) {
        Promocao p = buscar(id);
        RegraException.conferirVersao(form.versao(), p.getVersao());
        if (form.slug() != null && !form.slug().isBlank() && !form.slug().equals(p.getSlug())) p.setSlug(slugLivre(form.slug(), form.titulo()));
        preencher(p, form);
        return salvar(p);
    }

    public PromocaoDto alterarAtiva(long id, boolean ativa) {
        Promocao p = buscar(id);
        p.setAtiva(ativa);
        return salvar(p);
    }

    /** Job diário (07:10 no horário da loja — com a API acordada no plano grátis): desativa vencidas e revalida o site. */
    @Scheduled(cron = "0 10 7 * * *", zone = "America/Fortaleza")
    public void virarODia() {
        int desativadas = promocoes.desativarVencidas(hoje(), Instant.now());
        log.info("Virada do dia: {} promoção(ões) vencida(s) desativada(s).", desativadas);
        eventos.publishEvent(ConteudoAlterado.de("promocoes", "produtos"));
    }

    private PromocaoDto salvar(Promocao p) {
        Promocao salva = promocoes.saveAndFlush(p); // versão atualizada volta para o painel
        eventos.publishEvent(ConteudoAlterado.de("promocoes", "produtos"));
        return PromocaoDto.de(salva, hoje());
    }

    private void preencher(Promocao p, PromocaoForm f) {
        if (f.fim().isBefore(f.inicio())) throw new RegraException(HttpStatus.BAD_REQUEST, "O fim da promoção não pode ser antes do início.");
        List<Produto> vinculados = produtos.findAllBySlugIn(f.produtos());
        if (vinculados.size() != f.produtos().stream().distinct().count()) throw new RegraException(HttpStatus.BAD_REQUEST, "Algum produto escolhido não existe mais.");
        p.setTitulo(f.titulo().trim());
        p.setDescricao(f.descricao().trim());
        p.setBanner(f.banner() == null || f.banner().isBlank() ? null : f.banner());
        p.setCondicao(f.condicao().trim());
        p.setInicio(f.inicio());
        p.setFim(f.fim());
        p.setAtiva(f.ativa());
        p.getProdutos().clear();
        p.getProdutos().addAll(vinculados.stream().sorted(Comparator.comparingInt(Produto::getOrdem).thenComparing(Produto::getId)).toList());
    }

    private String slugLivre(String informado, String titulo) {
        if (informado != null && !informado.isBlank()) {
            if (promocoes.existsBySlug(informado)) throw new RegraException(HttpStatus.CONFLICT, "Já existe uma promoção com o endereço \"" + informado + "\".");
            return informado;
        }
        String base = Slugs.de(titulo, 110);
        if (base.isEmpty()) throw new CampoInvalidoException("slug", "informe um endereço válido");
        String slug = base;
        for (int i = 2; promocoes.existsBySlug(slug); i++) slug = base + "-" + i;
        return slug;
    }

    private Promocao buscar(long id) {
        return promocoes.findById(id).orElseThrow(() -> new NaoEncontradoException("Promoção não encontrada."));
    }
}
