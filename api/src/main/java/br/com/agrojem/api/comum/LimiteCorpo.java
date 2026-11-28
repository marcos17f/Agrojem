package br.com.agrojem.api.comum;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ReadListener;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletInputStream;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Rotas públicas que recebem JSON (pedido do site, clique no WhatsApp, login e webhook da Evolution) têm limite real
 * de bytes lidos (inclusive em Transfer-Encoding: chunked): ninguém derruba a API mandando um corpo gigante.
 */
@Component
public class LimiteCorpo extends OncePerRequestFilter {
    static final long MAXIMO = 64 * 1024;
    static final long MAXIMO_WEBHOOK = 256 * 1024;

    /** Lançada quando um corpo chunked ultrapassa o limite durante a leitura do stream (tratada como 413 no TratadorDeErros). */
    public static class CorpoGrandeDemaisException extends IOException {
        public CorpoGrandeDemaisException() {
            super("Envio grande demais.");
        }
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest req) {
        String uri = req.getRequestURI();
        return !"POST".equals(req.getMethod())
                || !(uri.startsWith("/v1/orcamentos") || uri.startsWith("/v1/eventos/")
                        || uri.equals("/v1/auth/login") || uri.equals("/v1/publico/whatsapp/webhook"));
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain) throws ServletException, IOException {
        boolean webhook = "/v1/publico/whatsapp/webhook".equals(req.getRequestURI());
        long limite = webhook ? MAXIMO_WEBHOOK : MAXIMO;
        long tamanho = req.getContentLengthLong();
        // webhook da Evolution pode chegar via chunked transfer (tamanho == -1); nas demais rotas exige Content-Length
        if ((!webhook && tamanho < 0) || tamanho > limite) {
            responderRecusado(res, tamanho < 0 ? HttpServletResponse.SC_LENGTH_REQUIRED : HttpServletResponse.SC_REQUEST_ENTITY_TOO_LARGE);
            return;
        }
        try {
            chain.doFilter(new RequisicaoLimitada(req, limite), res);
        } catch (CorpoGrandeDemaisException e) {
            if (!res.isCommitted()) responderRecusado(res, HttpServletResponse.SC_REQUEST_ENTITY_TOO_LARGE);
        }
    }

    private static void responderRecusado(HttpServletResponse res, int status) throws IOException {
        res.setStatus(status);
        res.setContentType("application/problem+json;charset=UTF-8");
        res.getWriter().write("{\"type\":\"about:blank\",\"title\":\"Requisição recusada\",\"status\":" + status
                + ",\"detail\":\"Envio grande demais.\"}");
    }

    private static final class RequisicaoLimitada extends HttpServletRequestWrapper {
        private final long limite;
        private ServletInputStream stream;
        private BufferedReader reader;

        RequisicaoLimitada(HttpServletRequest req, long limite) {
            super(req);
            this.limite = limite;
        }

        @Override
        public ServletInputStream getInputStream() throws IOException {
            if (stream == null) stream = new StreamLimitado(super.getInputStream(), limite);
            return stream;
        }

        @Override
        public BufferedReader getReader() throws IOException {
            if (reader == null) {
                String enc = getCharacterEncoding();
                reader = new BufferedReader(new InputStreamReader(getInputStream(), enc != null ? enc : StandardCharsets.UTF_8.name()));
            }
            return reader;
        }
    }

    private static final class StreamLimitado extends ServletInputStream {
        private final ServletInputStream origem;
        private final long limite;
        private long lidos;

        StreamLimitado(ServletInputStream origem, long limite) {
            this.origem = origem;
            this.limite = limite;
        }

        @Override
        public int read() throws IOException {
            int b = origem.read();
            if (b != -1 && ++lidos > limite) throw new CorpoGrandeDemaisException();
            return b;
        }

        @Override
        public int read(byte[] b, int off, int len) throws IOException {
            int n = origem.read(b, off, len);
            if (n > 0) {
                lidos += n;
                if (lidos > limite) throw new CorpoGrandeDemaisException();
            }
            return n;
        }

        @Override
        public boolean isFinished() { return origem.isFinished(); }

        @Override
        public boolean isReady() { return origem.isReady(); }

        @Override
        public void setReadListener(ReadListener listener) { origem.setReadListener(listener); }
    }
}
