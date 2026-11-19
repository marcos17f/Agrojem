package br.com.agrojem.api.comum;

import java.util.Map;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Keep-alive leve sem tocar no banco de dados.
 * Permite manter a API acordada no Render (plano grátis) sem gastar horas de computação do Neon Free.
 */
@RestController
public class PingController {
    @GetMapping("/v1/ping")
    public ResponseEntity<Map<String, Boolean>> ping() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(Map.of("ok", true));
    }
}
