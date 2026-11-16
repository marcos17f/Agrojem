package br.com.agrojem.api.crm;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Conexão com a Evolution API (WhatsApp). URL em branco = envio desligado. Valores no .env, nunca no repo. */
@ConfigurationProperties("app.evolution")
public record EvolutionProps(String url, String apiKey, String instance) {}
