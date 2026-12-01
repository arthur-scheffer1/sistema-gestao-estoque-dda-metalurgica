package com.ddametalurgica.estoque.service;

import com.ddametalurgica.estoque.domain.EnumRotulado;
import com.ddametalurgica.estoque.domain.Perfil;
import com.ddametalurgica.estoque.domain.StatusUsuario;
import com.ddametalurgica.estoque.domain.Usuario;
import com.ddametalurgica.estoque.dto.ComumDtos.ExclusaoResponse;
import com.ddametalurgica.estoque.dto.ComumDtos.OpcaoResponse;
import com.ddametalurgica.estoque.dto.ComumDtos.PaginaResponse;
import com.ddametalurgica.estoque.dto.UsuarioDtos.UsuarioRequest;
import com.ddametalurgica.estoque.dto.UsuarioDtos.UsuarioResponse;
import com.ddametalurgica.estoque.exception.ApiException;
import com.ddametalurgica.estoque.mapper.DtoMapper;
import com.ddametalurgica.estoque.repository.MovimentacaoRepository;
import com.ddametalurgica.estoque.repository.UsuarioRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

/** RN05 — cadastro de usuários e proteções do administrador. */
@Service
@Transactional(readOnly = true)
public class UsuarioService {

    static final int SENHA_MINIMA = 8;

    private final UsuarioRepository usuarioRepository;
    private final MovimentacaoRepository movimentacaoRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthService authService;

    public UsuarioService(UsuarioRepository usuarioRepository, MovimentacaoRepository movimentacaoRepository,
                          PasswordEncoder passwordEncoder, AuthService authService) {
        this.usuarioRepository = usuarioRepository;
        this.movimentacaoRepository = movimentacaoRepository;
        this.passwordEncoder = passwordEncoder;
        this.authService = authService;
    }

    public PaginaResponse<UsuarioResponse> listar(String busca, Pageable pageable) {
        return PaginaResponse.de(usuarioRepository.findAll(filtro(busca), pageable), DtoMapper::usuario);
    }

    /** Lista leve para o filtro "usuário" do histórico (inclui inativos, que aparecem no histórico). */
    public List<OpcaoResponse> opcoes() {
        return usuarioRepository.findAllByOrderByNomeAsc().stream()
                .map(u -> new OpcaoResponse(u.getId(), u.getNome())).toList();
    }

    public UsuarioResponse atual() {
        return DtoMapper.usuario(authService.usuarioAtual());
    }

    @Transactional
    public UsuarioResponse criar(UsuarioRequest req) {
        String email = normalizarEmail(req.email());
        if (usuarioRepository.existsByEmailIgnoreCase(email)) {
            throw ApiException.campo("email", "E-mail já cadastrado.");
        }
        if (req.senha() == null || req.senha().isBlank()) {
            throw ApiException.campo("senha", "Senha obrigatória.");
        }
        validarSenha(req.senha());
        Usuario u = new Usuario();
        u.setNome(req.nome().trim());
        u.setEmail(email);
        u.setPerfil(req.perfil());
        u.setStatus(req.status() == null ? StatusUsuario.ATIVO : req.status());
        u.setSenhaHash(passwordEncoder.encode(req.senha()));
        return DtoMapper.usuario(usuarioRepository.save(u));
    }

    @Transactional
    public UsuarioResponse atualizar(Long id, UsuarioRequest req) {
        Usuario alvo = encontrar(id);
        Usuario atual = authService.usuarioAtual();
        String email = normalizarEmail(req.email());
        if (usuarioRepository.existsByEmailIgnoreCaseAndIdNot(email, id)) {
            throw ApiException.campo("email", "E-mail já cadastrado.");
        }
        StatusUsuario novoStatus = req.status() == null ? alvo.getStatus() : req.status();
        Perfil novoPerfil = req.perfil();

        if (Objects.equals(alvo.getId(), atual.getId())) {
            if (novoStatus == StatusUsuario.INATIVO) {
                throw ApiException.regra("Você não pode inativar o próprio usuário.");
            }
            if (novoPerfil != Perfil.ADMINISTRADOR && alvo.getPerfil() == Perfil.ADMINISTRADOR) {
                throw ApiException.regra("Você não pode remover o seu próprio perfil de administrador.");
            }
        }
        boolean deixaDeSerAdminAtivo = alvo.isAdministradorAtivo()
                && (novoPerfil != Perfil.ADMINISTRADOR || novoStatus != StatusUsuario.ATIVO);
        if (deixaDeSerAdminAtivo) {
            garantirOutroAdministradorAtivo();
        }

        alvo.setNome(req.nome().trim());
        alvo.setEmail(email);
        alvo.setPerfil(novoPerfil);
        alvo.setStatus(novoStatus);
        if (req.senha() != null && !req.senha().isBlank()) {
            validarSenha(req.senha());
            alvo.setSenhaHash(passwordEncoder.encode(req.senha()));
        }
        return DtoMapper.usuario(alvo);
    }

    /** RN05: ativa/inativa o usuário. Não pode inativar a si mesmo nem o último administrador ativo. */
    @Transactional
    public UsuarioResponse alterarStatus(Long id, StatusUsuario status) {
        Usuario alvo = encontrar(id);
        if (status == StatusUsuario.INATIVO) {
            if (Objects.equals(alvo.getId(), authService.usuarioAtual().getId())) {
                throw ApiException.regra("Você não pode inativar o próprio usuário.");
            }
            if (alvo.isAdministradorAtivo()) {
                garantirOutroAdministradorAtivo();
            }
        }
        alvo.setStatus(status);
        return DtoMapper.usuario(alvo);
    }

    /** RN04/RN05: com movimentações → inativa; sem → exclui. Nunca a si mesmo nem o último admin. */
    @Transactional
    public ExclusaoResponse excluir(Long id) {
        Usuario alvo = encontrar(id);
        Usuario atual = authService.usuarioAtual();
        if (Objects.equals(alvo.getId(), atual.getId())) {
            throw ApiException.regra("Você não pode excluir o próprio usuário.");
        }
        if (alvo.isAdministradorAtivo()) {
            garantirOutroAdministradorAtivo();
        }
        if (movimentacaoRepository.existsByUsuarioId(id)) {
            alvo.setStatus(StatusUsuario.INATIVO);
            return ExclusaoResponse.inativado(
                    "Usuário inativado. Ele possui movimentações registradas no histórico.");
        }
        usuarioRepository.delete(alvo);
        return ExclusaoResponse.excluido("Usuário excluído.");
    }

    private void garantirOutroAdministradorAtivo() {
        if (usuarioRepository.countByPerfilAndStatus(Perfil.ADMINISTRADOR, StatusUsuario.ATIVO) <= 1) {
            throw ApiException.regra("O sistema precisa ter pelo menos um administrador ativo.");
        }
    }

    private Usuario encontrar(Long id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> ApiException.naoEncontrado("Usuário não encontrado."));
    }

    private static void validarSenha(String senha) {
        if (senha.length() < SENHA_MINIMA) {
            throw ApiException.campo("senha", "A senha deve ter pelo menos " + SENHA_MINIMA + " caracteres.");
        }
    }

    private static String normalizarEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private static Specification<Usuario> filtro(String busca) {
        return (root, query, cb) -> {
            if (busca == null || busca.isBlank()) {
                return cb.conjunction();
            }
            String termo = busca.trim().toLowerCase(Locale.ROOT);
            String like = "%" + termo + "%";
            List<Predicate> ou = new ArrayList<>(List.of(
                    cb.like(cb.lower(root.get("nome")), like),
                    cb.like(cb.lower(root.get("email")), like)));
            String normalizado = EnumRotulado.normalizar(termo);
            List<Perfil> perfis = Arrays.stream(Perfil.values()).filter(p -> p.name().contains(normalizado)).toList();
            if (!perfis.isEmpty()) {
                ou.add(root.get("perfil").in(perfis));
            }
            return cb.or(ou.toArray(Predicate[]::new));
        };
    }
}
