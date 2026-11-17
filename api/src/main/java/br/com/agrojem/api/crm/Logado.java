package br.com.agrojem.api.crm;

import br.com.agrojem.api.usuario.Usuario;
import br.com.agrojem.api.usuario.Usuario.Perfil;
import br.com.agrojem.api.usuario.UsuarioRepository;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

/** Quem está fazendo a requisição (o "sub" do JWT é o id do usuário; perfil e ativo já foram conferidos no filtro). */
@Component
public class Logado {
    private final UsuarioRepository usuarios;

    Logado(UsuarioRepository usuarios) {
        this.usuarios = usuarios;
    }

    public Usuario usuario() {
        String id = SecurityContextHolder.getContext().getAuthentication().getName();
        return usuarios.findById(Long.valueOf(id)).orElseThrow();
    }

    public static boolean admin(Usuario u) {
        return u.getPerfil() == Perfil.ADMIN || u.getPerfil() == Perfil.GERENTE;
    }
}
