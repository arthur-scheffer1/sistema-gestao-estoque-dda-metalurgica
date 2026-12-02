package com.ddametalurgica.estoque.service;

import com.ddametalurgica.estoque.domain.Categoria;
import com.ddametalurgica.estoque.domain.EnumRotulado;
import com.ddametalurgica.estoque.domain.Fornecedor;
import com.ddametalurgica.estoque.domain.Item;
import com.ddametalurgica.estoque.domain.Situacao;
import com.ddametalurgica.estoque.domain.TipoMovimentacao;
import com.ddametalurgica.estoque.dto.ComumDtos.ExclusaoResponse;
import com.ddametalurgica.estoque.dto.ComumDtos.PaginaResponse;
import com.ddametalurgica.estoque.dto.ItemDtos.ItemOpcao;
import com.ddametalurgica.estoque.dto.ItemDtos.ItemRequest;
import com.ddametalurgica.estoque.dto.ItemDtos.ItemResponse;
import com.ddametalurgica.estoque.exception.ApiException;
import com.ddametalurgica.estoque.mapper.DtoMapper;
import com.ddametalurgica.estoque.repository.FornecedorRepository;
import com.ddametalurgica.estoque.repository.ItemRepository;
import com.ddametalurgica.estoque.repository.MovimentacaoRepository;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

@Service
@Transactional(readOnly = true)
public class ItemService {

    /** Mais grave primeiro: menor razão quantidade/mínimo (RN09). */
    public static final Comparator<Item> POR_GRAVIDADE = Comparator
            .comparingDouble((Item i) -> i.getEstoqueMinimo() == 0 ? 0 : (double) i.getQuantidade() / i.getEstoqueMinimo())
            .thenComparing(Item::getCodigo);

    private final ItemRepository itemRepository;
    private final FornecedorRepository fornecedorRepository;
    private final MovimentacaoRepository movimentacaoRepository;
    private final MovimentacaoService movimentacaoService;
    private final AuthService authService;
    private final Clock clock;

    public ItemService(ItemRepository itemRepository, FornecedorRepository fornecedorRepository,
                       MovimentacaoRepository movimentacaoRepository, MovimentacaoService movimentacaoService,
                       AuthService authService, Clock clock) {
        this.itemRepository = itemRepository;
        this.fornecedorRepository = fornecedorRepository;
        this.movimentacaoRepository = movimentacaoRepository;
        this.movimentacaoService = movimentacaoService;
        this.authService = authService;
        this.clock = clock;
    }

    public PaginaResponse<ItemResponse> listar(String busca, Categoria categoria, Long fornecedorId, Situacao situacao,
                                               Pageable pageable) {
        return PaginaResponse.de(itemRepository.findAll(filtro(busca, categoria, fornecedorId, situacao), pageable),
                DtoMapper::item);
    }

    /** Itens ativos (com fornecedor carregado) para alertas, dashboard e relatórios. */
    public List<Item> listarAtivos(Categoria categoria, Long fornecedorId) {
        return itemRepository.findAll(filtro(null, categoria, fornecedorId, null), Sort.by("id"));
    }

    /**
     * RN03: itens ativos em alerta (Crítico ou Baixo/"Em atenção"), filtrados no banco e
     * ordenados do mais grave para o menos grave. {@code situacao} restringe a uma das duas.
     */
    public List<Item> listarAlertas(Categoria categoria, Long fornecedorId, Situacao situacao) {
        return itemRepository.findAll(filtroAlertas(categoria, fornecedorId, situacao), Sort.by("id")).stream()
                .sorted(POR_GRAVIDADE).toList();
    }

    /** Contagem agregada (COUNT no banco), independente de paginação. */
    public long contar(Categoria categoria, Long fornecedorId, Situacao situacao) {
        return itemRepository.count(filtro(null, categoria, fornecedorId, situacao));
    }

    public long contarAlertas(Categoria categoria, Long fornecedorId) {
        return itemRepository.count(filtroAlertas(categoria, fornecedorId, null));
    }

    static Specification<Item> filtroAlertas(Categoria categoria, Long fornecedorId, Situacao situacao) {
        Specification<Item> base = filtro(null, categoria, fornecedorId, situacao);
        return base.and((root, query, cb) ->
                Situacao.predicadoAlerta(cb, root.get("quantidade"), root.get("estoqueMinimo")));
    }

    public ItemResponse buscar(Long id) {
        return DtoMapper.item(itemRepository.findComFornecedorById(id)
                .orElseThrow(() -> ApiException.naoEncontrado("Item não encontrado.")));
    }

    public List<ItemOpcao> opcoes() {
        return itemRepository.findByAtivoTrueOrderByCodigoAsc().stream().map(DtoMapper::itemOpcao).toList();
    }

    @Transactional
    public ItemResponse criar(ItemRequest req) {
        String codigo = normalizarCodigo(req.codigo());
        if (itemRepository.existsByCodigo(codigo)) {
            throw ApiException.campo("codigo", "Já existe um item com este código.");
        }
        Item item = new Item();
        preencher(item, req, codigo);
        item.setQuantidade(0);
        itemRepository.save(item);

        // RN01: saldo inicial vira uma ENTRADA registrada no usuário que cadastrou.
        int inicial = req.quantidadeInicial() == null ? 0 : req.quantidadeInicial();
        if (inicial > 0) {
            movimentacaoService.aplicar(item, TipoMovimentacao.ENTRADA, inicial, LocalDateTime.now(clock),
                    "Saldo inicial", authService.usuarioAtual());
        }
        return DtoMapper.item(item);
    }

    /** RN01: a quantidade NÃO é alterada aqui (quantidadeInicial é ignorado no PUT). */
    @Transactional
    public ItemResponse atualizar(Long id, ItemRequest req) {
        Item item = itemRepository.findComFornecedorById(id)
                .filter(Item::isAtivo)
                .orElseThrow(() -> ApiException.naoEncontrado("Item não encontrado."));
        String codigo = normalizarCodigo(req.codigo());
        if (itemRepository.existsByCodigoAndIdNot(codigo, id)) {
            throw ApiException.campo("codigo", "Já existe um item com este código.");
        }
        preencher(item, req, codigo);
        return DtoMapper.item(item);
    }

    /** Altera apenas o estoque mínimo; a situação/alerta é recalculada automaticamente (RN03). */
    @Transactional
    public ItemResponse alterarEstoqueMinimo(Long id, int estoqueMinimo) {
        Item item = itemRepository.findComFornecedorById(id)
                .filter(Item::isAtivo)
                .orElseThrow(() -> ApiException.naoEncontrado("Item não encontrado."));
        item.setEstoqueMinimo(estoqueMinimo);
        return DtoMapper.item(item);
    }

    /** RN04: sem movimentações → exclui; com movimentações → inativa (preserva o histórico). */
    @Transactional
    public ExclusaoResponse excluir(Long id) {
        Item item = itemRepository.findById(id)
                .filter(Item::isAtivo)
                .orElseThrow(() -> ApiException.naoEncontrado("Item não encontrado."));
        if (movimentacaoRepository.existsByItemId(id)) {
            item.setAtivo(false);
            return ExclusaoResponse.inativado(
                    "Item inativado. Ele possui movimentações e continua aparecendo no histórico.");
        }
        itemRepository.delete(item);
        return ExclusaoResponse.excluido("Item excluído.");
    }

    private void preencher(Item item, ItemRequest req, String codigo) {
        Fornecedor fornecedor = fornecedorRepository.findById(req.fornecedorId())
                .orElseThrow(() -> ApiException.campo("fornecedorId", "Fornecedor não encontrado."));
        item.setCodigo(codigo);
        item.setNome(req.nome().trim());
        item.setDescricao(req.descricao() == null || req.descricao().isBlank() ? null : req.descricao().trim());
        item.setCategoria(req.categoria());
        item.setTipo(req.tipo());
        item.setFornecedor(fornecedor);
        item.setEstoqueMinimo(req.estoqueMinimo());
    }

    private static String normalizarCodigo(String codigo) {
        return codigo.trim().toUpperCase(Locale.ROOT);
    }

    /** RN08: filtros do Estoque, sempre só itens ativos. */
    public static Specification<Item> filtro(String busca, Categoria categoria, Long fornecedorId, Situacao situacao) {
        return (root, query, cb) -> {
            List<Predicate> p = new ArrayList<>();
            p.add(cb.isTrue(root.get("ativo")));
            if (busca != null && !busca.isBlank()) {
                String termo = busca.trim().toLowerCase(Locale.ROOT);
                String like = "%" + termo + "%";
                Join<Object, Object> fornecedor = root.join("fornecedor", JoinType.LEFT);
                List<Predicate> ou = new ArrayList<>(List.of(
                        cb.like(cb.lower(root.get("codigo")), like),
                        cb.like(cb.lower(root.get("nome")), like),
                        cb.like(cb.lower(fornecedor.get("nome")), like)));
                String termoNormalizado = EnumRotulado.normalizar(termo);
                List<Categoria> categorias = Arrays.stream(Categoria.values())
                        .filter(c -> c.name().contains(termoNormalizado))
                        .toList();
                if (!categorias.isEmpty()) {
                    ou.add(root.get("categoria").in(categorias));
                }
                p.add(cb.or(ou.toArray(Predicate[]::new)));
            }
            if (categoria != null) {
                p.add(cb.equal(root.get("categoria"), categoria));
            }
            if (fornecedorId != null) {
                p.add(cb.equal(root.get("fornecedor").get("id"), fornecedorId));
            }
            if (situacao != null) {
                p.add(situacao.predicado(cb, root.get("quantidade"), root.get("estoqueMinimo")));
            }
            return cb.and(p.toArray(Predicate[]::new));
        };
    }
}
