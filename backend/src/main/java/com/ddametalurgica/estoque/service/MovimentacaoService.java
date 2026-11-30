package com.ddametalurgica.estoque.service;

import com.ddametalurgica.estoque.domain.Item;
import com.ddametalurgica.estoque.domain.Movimentacao;
import com.ddametalurgica.estoque.domain.TipoMovimentacao;
import com.ddametalurgica.estoque.domain.Usuario;
import com.ddametalurgica.estoque.dto.ComumDtos.PaginaResponse;
import com.ddametalurgica.estoque.dto.MovimentacaoDtos.MovimentacaoRequest;
import com.ddametalurgica.estoque.dto.MovimentacaoDtos.MovimentacaoResponse;
import com.ddametalurgica.estoque.exception.ApiException;
import com.ddametalurgica.estoque.mapper.DtoMapper;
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
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** RN01/RN02 — o saldo do item só muda aqui. */
@Service
@Transactional(readOnly = true)
public class MovimentacaoService {

    static final Sort ORDEM_PADRAO = Sort.by(Sort.Order.desc("dataHora"), Sort.Order.desc("id"));

    private final ItemRepository itemRepository;
    private final MovimentacaoRepository movimentacaoRepository;
    private final AuthService authService;
    private final Clock clock;

    public MovimentacaoService(ItemRepository itemRepository, MovimentacaoRepository movimentacaoRepository,
                               AuthService authService, Clock clock) {
        this.itemRepository = itemRepository;
        this.movimentacaoRepository = movimentacaoRepository;
        this.authService = authService;
        this.clock = clock;
    }

    public PaginaResponse<MovimentacaoResponse> listar(String busca, TipoMovimentacao tipo, Long itemId, Long usuarioId,
                                                       LocalDate dataInicio, LocalDate dataFim, Pageable pageable) {
        return PaginaResponse.de(
                movimentacaoRepository.findAll(filtro(busca, tipo, itemId, usuarioId, dataInicio, dataFim), pageable),
                DtoMapper::movimentacao);
    }

    public List<Movimentacao> listarTodas(TipoMovimentacao tipo, LocalDate dataInicio, LocalDate dataFim) {
        return movimentacaoRepository.findAll(filtro(null, tipo, null, null, dataInicio, dataFim), ORDEM_PADRAO);
    }

    @Transactional
    public MovimentacaoResponse registrar(MovimentacaoRequest req) {
        LocalDateTime agora = LocalDateTime.now(clock);
        LocalDateTime dataHora = req.dataHora() == null ? agora : req.dataHora().truncatedTo(ChronoUnit.SECONDS);
        // RN06: tolerância de 1 minuto para diferença de relógio entre navegador e servidor.
        if (dataHora.isAfter(agora.plusMinutes(1))) {
            throw ApiException.campo("dataHora", "A data da movimentação não pode estar no futuro.");
        }
        Usuario usuario = authService.usuarioAtual();
        Item item = itemRepository.findByIdParaAtualizar(req.itemId())
                .orElseThrow(() -> ApiException.campo("itemId", "Item não encontrado."));
        Movimentacao mov = aplicar(item, req.tipo(), req.quantidade(), dataHora, req.observacao(), usuario);
        return DtoMapper.movimentacao(mov);
    }

    /**
     * Aplica a movimentação ao item (que já deve estar bloqueado ou recém-criado na transação atual):
     * calcula saldoAntes/saldoDepois, impede saldo negativo e grava o histórico.
     */
    @Transactional
    public Movimentacao aplicar(Item item, TipoMovimentacao tipo, Integer quantidade, LocalDateTime dataHora,
                                String observacao, Usuario usuario) {
        if (tipo == null) {
            throw ApiException.campo("tipo", "Tipo obrigatório");
        }
        if (quantidade == null || quantidade <= 0) {
            throw ApiException.campo("quantidade", "A quantidade deve ser maior que zero.");
        }
        if (!item.isAtivo()) {
            throw ApiException.regra("Não é possível movimentar um item inativo.");
        }
        int saldoAntes = item.getQuantidade();
        long saldoDepois = tipo == TipoMovimentacao.ENTRADA ? (long) saldoAntes + quantidade : (long) saldoAntes - quantidade;
        if (saldoDepois < 0) {
            throw ApiException.regra("quantidade", "Saldo insuficiente. Disponível: " + saldoAntes);
        }
        if (saldoDepois > Integer.MAX_VALUE) {
            throw ApiException.campo("quantidade", "Quantidade inválida");
        }
        item.setQuantidade((int) saldoDepois);
        String obs = observacao == null || observacao.isBlank() ? null : observacao.trim();
        return movimentacaoRepository.save(
                new Movimentacao(item, tipo, quantidade, dataHora, usuario, saldoAntes, (int) saldoDepois, obs));
    }

    static Specification<Movimentacao> filtro(String busca, TipoMovimentacao tipo, Long itemId, Long usuarioId,
                                              LocalDate dataInicio, LocalDate dataFim) {
        return (root, query, cb) -> {
            List<Predicate> p = new ArrayList<>();
            if (busca != null && !busca.isBlank()) {
                Join<Object, Object> item = root.join("item", JoinType.INNER);
                String like = "%" + busca.trim().toLowerCase(Locale.ROOT) + "%";
                p.add(cb.or(cb.like(cb.lower(item.get("nome")), like), cb.like(cb.lower(item.get("codigo")), like)));
            }
            if (tipo != null) {
                p.add(cb.equal(root.get("tipo"), tipo));
            }
            if (itemId != null) {
                p.add(cb.equal(root.get("item").get("id"), itemId));
            }
            if (usuarioId != null) {
                p.add(cb.equal(root.get("usuario").get("id"), usuarioId));
            }
            if (dataInicio != null) {
                p.add(cb.greaterThanOrEqualTo(root.get("dataHora"), dataInicio.atStartOfDay()));
            }
            if (dataFim != null) {
                p.add(cb.lessThan(root.get("dataHora"), dataFim.plusDays(1).atStartOfDay()));
            }
            return cb.and(p.toArray(Predicate[]::new));
        };
    }
}
