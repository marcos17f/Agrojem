package br.com.agrojem.api.auth;

import br.com.agrojem.api.comum.AppProps;
import br.com.agrojem.api.usuario.Usuario;
import br.com.agrojem.api.usuario.UsuarioRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Primeiro acesso: se não há nenhum usuário, cria o ADMIN com ADMIN_EMAIL/ADMIN_SENHA (senha nunca fica no código nem no seed). */
@Component
class AdminInicial implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(AdminInicial.class);
    private final UsuarioRepository usuarios;
    private final PasswordEncoder senhas;
    private final AppProps props;

    AdminInicial(UsuarioRepository usuarios, PasswordEncoder senhas, AppProps props) {
        this.usuarios = usuarios;
        this.senhas = senhas;
        this.props = props;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (usuarios.count() > 0) return;
        String email = props.adminInicial().email();
        String senha = props.adminInicial().senha();
        if (email == null || email.isBlank() || senha == null || senha.length() < 10) {
            log.warn("Nenhum usuário cadastrado. Defina ADMIN_EMAIL e ADMIN_SENHA (10+ caracteres) para criar o administrador.");
            return;
        }
        Usuario u = new Usuario();
        u.setNome("Administrador");
        u.setEmail(email.trim().toLowerCase());
        u.setSenhaHash(senhas.encode(senha));
        u.setPerfil(Usuario.Perfil.ADMIN);
        usuarios.save(u);
        log.info("Administrador inicial criado (id {}).", u.getId()); // sem e-mail no log (LGPD)
    }
}
