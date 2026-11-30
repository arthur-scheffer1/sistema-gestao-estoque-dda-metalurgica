package com.ddametalurgica.estoque.service;

import com.ddametalurgica.estoque.domain.Usuario;
import com.ddametalurgica.estoque.dto.AuthDtos.LoginRequest;
import com.ddametalurgica.estoque.dto.AuthDtos.LoginResponse;
import com.ddametalurgica.estoque.exception.ApiException;
import com.ddametalurgica.estoque.mapper.DtoMapper;
import com.ddametalurgica.estoque.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

/** RN05 — autenticação por e-mail + senha (BCrypt) e emissão do JWT. */
@Service
@Transactional(readOnly = true)
public class AuthService {

    static final String CREDENCIAIS_INVALIDAS = "Usuário ou senha inválidos.";

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtEncoder jwtEncoder;
    private final Clock clock;
    private final long expiracaoMinutos;

    public AuthService(UsuarioRepository usuarioRepository, PasswordEncoder passwordEncoder, JwtEncoder jwtEncoder,
                       Clock clock, @Value("${app.jwt.expiracao-minutos}") long expiracaoMinutos) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtEncoder = jwtEncoder;
        this.clock = clock;
        this.expiracaoMinutos = expiracaoMinutos;
    }

    public LoginResponse login(LoginRequest req) {
        Usuario usuario = usuarioRepository.findByEmailIgnoreCase(req.email().trim())
                .orElseThrow(() -> ApiException.naoAutenticado(CREDENCIAIS_INVALIDAS));
        // Mesma mensagem para senha errada e usuário inativo (não revela qual dos dois).
        if (!usuario.isAtivo() || !passwordEncoder.matches(req.senha(), usuario.getSenhaHash())) {
            throw ApiException.naoAutenticado(CREDENCIAIS_INVALIDAS);
        }
        Instant agora = clock.instant();
        Instant expiraEm = agora.plus(expiracaoMinutos, ChronoUnit.MINUTES);
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("dda-estoque")
                .subject(String.valueOf(usuario.getId()))
                .issuedAt(agora)
                .expiresAt(expiraEm)
                .claim("email", usuario.getEmail())
                .claim("nome", usuario.getNome())
                .claim("perfil", usuario.getPerfil().name())
                .build();
        String token = jwtEncoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
                .getTokenValue();
        return new LoginResponse(token, expiraEm, DtoMapper.usuario(usuario));
    }

    /** Usuário autenticado (sempre lido do banco: um usuário inativado perde o acesso na hora). */
    public Usuario usuarioAtual() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof Jwt jwt)) {
            throw ApiException.naoAutenticado("Autenticação necessária. Faça login para continuar.");
        }
        Long id;
        try {
            id = Long.valueOf(jwt.getSubject());
        } catch (NumberFormatException e) {
            throw ApiException.naoAutenticado("Sessão inválida. Faça login novamente.");
        }
        return usuarioRepository.findById(id)
                .filter(Usuario::isAtivo)
                .orElseThrow(() -> ApiException.naoAutenticado("Sessão inválida. Faça login novamente."));
    }
}
