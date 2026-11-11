package br.com.agrojem.api.comum;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Rotas públicas que recebem JSON (pedido do site, clique no WhatsApp) aceitam no máximo 64 KB, com tamanho declarado:
 * ninguém prende memória da API mandando um corpo gigante. O upload de fotos (painel, com login) tem o próprio limite.
 */
@Component
public class LimiteCorpo extends OncePerRequestFilter {
    static final long MAXIMO = 64 * 1024;

    @Override
    protected boolean shouldNotFilter(HttpServletRequest req) {
        String uri = req.getRequestURI();
        return !"POST".equals(req.getMethod()) || !(uri.startsWith("/v1/orcamentos") || uri.startsWith("/v1/eventos/"));
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain) throws ServletException, IOException {
        long tamanho = req.getContentLengthLong();
        if (tamanho < 0 || tamanho > MAXIMO) {
            res.setStatus(tamanho < 0 ? HttpServletResponse.SC_LENGTH_REQUIRED : HttpServletResponse.SC_REQUEST_ENTITY_TOO_LARGE);
            res.setContentType("application/problem+json;charset=UTF-8");
            res.getWriter().write("{\"type\":\"about:blank\",\"title\":\"Requisição recusada\",\"status\":" + res.getStatus()
                    + ",\"detail\":\"Envio grande demais.\"}");
            return;
        }
        chain.doFilter(req, res);
    }
}
