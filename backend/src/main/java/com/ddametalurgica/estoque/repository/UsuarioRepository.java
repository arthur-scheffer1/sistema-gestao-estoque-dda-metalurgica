package com.ddametalurgica.estoque.repository;

import com.ddametalurgica.estoque.domain.Perfil;
import com.ddametalurgica.estoque.domain.StatusUsuario;
import com.ddametalurgica.estoque.domain.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;
import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Long>, JpaSpecificationExecutor<Usuario> {

    Optional<Usuario> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);

    long countByPerfilAndStatus(Perfil perfil, StatusUsuario status);

    List<Usuario> findAllByOrderByNomeAsc();
}
