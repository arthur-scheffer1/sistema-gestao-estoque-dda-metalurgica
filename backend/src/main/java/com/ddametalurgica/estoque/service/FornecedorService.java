package com.ddametalurgica.estoque.service;

import com.ddametalurgica.estoque.domain.Fornecedor;
import com.ddametalurgica.estoque.dto.ComumDtos.ExclusaoResponse;
import com.ddametalurgica.estoque.dto.ComumDtos.OpcaoResponse;
import com.ddametalurgica.estoque.dto.ComumDtos.PaginaResponse;
import com.ddametalurgica.estoque.dto.FornecedorDtos.FornecedorRequest;
import com.ddametalurgica.estoque.dto.FornecedorDtos.FornecedorResponse;
import com.ddametalurgica.estoque.exception.ApiException;
import com.ddametalurgica.estoque.mapper.DtoMapper;
import com.ddametalurgica.estoque.repository.FornecedorRepository;
import com.ddametalurgica.estoque.repository.ItemRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
@Transactional(readOnly = true)
public class FornecedorService {

    private final FornecedorRepository fornecedorRepository;
    private final ItemRepository itemRepository;

    public FornecedorService(FornecedorRepository fornecedorRepository, ItemRepository itemRepository) {
        this.fornecedorRepository = fornecedorRepository;
        this.itemRepository = itemRepository;
    }

    public PaginaResponse<FornecedorResponse> listar(String busca, Pageable pageable) {
        return PaginaResponse.de(fornecedorRepository.findAll(filtro(busca), pageable), this::paraResposta);
    }

    public List<OpcaoResponse> opcoes() {
        return fornecedorRepository.findAllByOrderByNomeAsc().stream()
                .map(f -> new OpcaoResponse(f.getId(), f.getNome())).toList();
    }

    public FornecedorResponse buscar(Long id) {
        return paraResposta(encontrar(id));
    }

    @Transactional
    public FornecedorResponse criar(FornecedorRequest req) {
        String cnpj = normalizarCnpj(req.cnpj());
        if (fornecedorRepository.existsByCnpj(cnpj)) {
            throw ApiException.campo("cnpj", "CNPJ já cadastrado.");
        }
        Fornecedor f = new Fornecedor();
        preencher(f, req, cnpj);
        return paraResposta(fornecedorRepository.save(f));
    }

    @Transactional
    public FornecedorResponse atualizar(Long id, FornecedorRequest req) {
        Fornecedor f = encontrar(id);
        String cnpj = normalizarCnpj(req.cnpj());
        if (fornecedorRepository.existsByCnpjAndIdNot(cnpj, id)) {
            throw ApiException.campo("cnpj", "CNPJ já cadastrado.");
        }
        preencher(f, req, cnpj);
        return paraResposta(f);
    }

    /** RN04: fornecedor com itens (ativos ou inativos) não pode ser excluído. */
    @Transactional
    public ExclusaoResponse excluir(Long id) {
        Fornecedor f = encontrar(id);
        long vinculados = itemRepository.countByFornecedorId(id);
        if (vinculados > 0) {
            throw ApiException.conflito(
                    "Não é possível excluir: fornecedor possui " + vinculados + " item(ns) vinculado(s).");
        }
        fornecedorRepository.delete(f);
        return ExclusaoResponse.excluido("Fornecedor excluído.");
    }

    private Fornecedor encontrar(Long id) {
        return fornecedorRepository.findById(id)
                .orElseThrow(() -> ApiException.naoEncontrado("Fornecedor não encontrado."));
    }

    private FornecedorResponse paraResposta(Fornecedor f) {
        return DtoMapper.fornecedor(f, itemRepository.countByFornecedorId(f.getId()));
    }

    private static void preencher(Fornecedor f, FornecedorRequest req, String cnpj) {
        f.setNome(req.nome().trim());
        f.setCnpj(cnpj);
        f.setContato(opcional(req.contato()));
        f.setEmail(opcional(req.email()) == null ? null : req.email().trim().toLowerCase(Locale.ROOT));
        f.setTelefone(opcional(req.telefone()));
        f.setCidade(opcional(req.cidade()));
        f.setUf(opcional(req.uf()) == null ? null : req.uf().trim().toUpperCase(Locale.ROOT));
    }

    /** RN07: CNPJ armazenado só com dígitos (14). */
    static String normalizarCnpj(String cnpj) {
        String digitos = cnpj == null ? "" : cnpj.replaceAll("\\D", "");
        if (digitos.length() != 14) {
            throw ApiException.campo("cnpj", "CNPJ deve ter 14 dígitos.");
        }
        return digitos;
    }

    private static String opcional(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    private static Specification<Fornecedor> filtro(String busca) {
        return (root, query, cb) -> {
            if (busca == null || busca.isBlank()) {
                return cb.conjunction();
            }
            String termo = busca.trim().toLowerCase(Locale.ROOT);
            String like = "%" + termo + "%";
            List<Predicate> ou = new ArrayList<>(List.of(
                    cb.like(cb.lower(root.get("nome")), like),
                    cb.like(cb.lower(root.get("cidade")), like),
                    cb.like(cb.lower(root.get("contato")), like)));
            String digitos = termo.replaceAll("\\D", "");
            if (!digitos.isEmpty()) {
                ou.add(cb.like(root.get("cnpj"), "%" + digitos + "%"));
            }
            return cb.or(ou.toArray(Predicate[]::new));
        };
    }
}
