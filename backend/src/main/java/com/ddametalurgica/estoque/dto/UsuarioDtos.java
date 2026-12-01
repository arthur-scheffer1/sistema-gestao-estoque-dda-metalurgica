package com.ddametalurgica.estoque.dto;

import com.ddametalurgica.estoque.domain.Perfil;
import com.ddametalurgica.estoque.domain.StatusUsuario;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class UsuarioDtos {

    private UsuarioDtos() {
    }

    /**
     * Senha: obrigatória no cadastro e opcional na edição (em branco = mantém a atual). RN05.
     * A obrigatoriedade é verificada no UsuarioService.
     */
    public record UsuarioRequest(
            @NotBlank(message = "Nome obrigatório") @Size(max = 120, message = "Máximo de 120 caracteres") String nome,
            @NotBlank(message = "E-mail obrigatório") @Email(message = "E-mail inválido")
            @Size(max = 150, message = "Máximo de 150 caracteres") String email,
            @NotNull(message = "Perfil obrigatório") Perfil perfil,
            StatusUsuario status,
            @Size(max = 72, message = "Máximo de 72 caracteres") String senha) {
    }

    /** PATCH: ativa ou inativa o usuário sem reenviar o cadastro inteiro. */
    public record StatusRequest(@NotNull(message = "Status obrigatório") StatusUsuario status) {
    }

    public record UsuarioResponse(Long id, String nome, String email, Perfil perfil, StatusUsuario status) {
    }
}
