package com.ddametalurgica.estoque.controller;

import com.ddametalurgica.estoque.config.Papeis;
import com.ddametalurgica.estoque.dto.AuthDtos.LoginRequest;
import com.ddametalurgica.estoque.dto.AuthDtos.LoginResponse;
import com.ddametalurgica.estoque.dto.UsuarioDtos.UsuarioResponse;
import com.ddametalurgica.estoque.service.AuthService;
import com.ddametalurgica.estoque.service.UsuarioService;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Autenticação")
public class AuthController {

    private final AuthService authService;
    private final UsuarioService usuarioService;

    public AuthController(AuthService authService, UsuarioService usuarioService) {
        this.authService = authService;
        this.usuarioService = usuarioService;
    }

    @Operation(summary = "Autentica com e-mail e senha e devolve o token JWT (público)")
    @PostMapping("/login")
    @SecurityRequirements
    public LoginResponse login(@Valid @RequestBody LoginRequest req) {
        return authService.login(req);
    }

    @Operation(summary = "Dados do usuário autenticado")
    @GetMapping("/me")
    @PreAuthorize(Papeis.TODOS)
    public UsuarioResponse me() {
        return usuarioService.atual();
    }
}
