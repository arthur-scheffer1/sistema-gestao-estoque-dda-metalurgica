package com.ddametalurgica.estoque.dto;

import jakarta.validation.constraints.NotBlank;

import java.time.Instant;

public final class AuthDtos {

    private AuthDtos() {
    }

    public record LoginRequest(
            @NotBlank(message = "Informe o usuário ou e-mail.") String email,
            @NotBlank(message = "Informe a senha.") String senha) {
    }

    public record LoginResponse(String token, Instant expiraEm, UsuarioDtos.UsuarioResponse usuario) {
    }
}
