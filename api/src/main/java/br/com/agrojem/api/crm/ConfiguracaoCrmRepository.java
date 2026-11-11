package br.com.agrojem.api.crm;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ConfiguracaoCrmRepository extends JpaRepository<ConfiguracaoCrm, Short> {
    default ConfiguracaoCrm atual() {
        return findById((short) 1).orElseThrow(() -> new IllegalStateException("configuracao_crm sem a linha 1 (migração V4)"));
    }
}
