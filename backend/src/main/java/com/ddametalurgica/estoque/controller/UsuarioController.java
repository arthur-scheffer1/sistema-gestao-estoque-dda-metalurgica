package com.ddametalurgica.estoque.controller;

import com.ddametalurgica.estoque.config.Papeis;
import com.ddametalurgica.estoque.dto.ComumDtos.ExclusaoResponse;
import com.ddametalurgica.estoque.dto.ComumDtos.OpcaoResponse;
import com.ddametalurgica.estoque.dto.ComumDtos.PaginaResponse;
import com.ddametalurgica.estoque.dto.UsuarioDtos.UsuarioRequest;
import com.ddametalurgica.estoque.dto.UsuarioDtos.UsuarioResponse;
import com.ddametalurgica.estoque.service.UsuarioService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/usuarios")
@Tag(name = "Usuários")
public class UsuarioController {

    private final UsuarioService usuarioService;

    public UsuarioController(UsuarioService usuarioService) {
        this.usuarioService = usuarioService;
    }

    @GetMapping
    @PreAuthorize(Papeis.ADMIN)
    public PaginaResponse<UsuarioResponse> listar(@RequestParam(required = false) String busca,
                                                  @PageableDefault(sort = "id") Pageable pageable) {
        return usuarioService.listar(busca, pageable);
    }

    @GetMapping("/opcoes")
    @PreAuthorize(Papeis.TODOS)
    public List<OpcaoResponse> opcoes() {
        return usuarioService.opcoes();
    }

    @PostMapping
    @PreAuthorize(Papeis.ADMIN)
    @ResponseStatus(HttpStatus.CREATED)
    public UsuarioResponse criar(@Valid @RequestBody UsuarioRequest req) {
        return usuarioService.criar(req);
    }

    @PutMapping("/{id}")
    @PreAuthorize(Papeis.ADMIN)
    public UsuarioResponse atualizar(@PathVariable Long id, @Valid @RequestBody UsuarioRequest req) {
        return usuarioService.atualizar(id, req);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize(Papeis.ADMIN)
    public ExclusaoResponse excluir(@PathVariable Long id) {
        return usuarioService.excluir(id);
    }
}
