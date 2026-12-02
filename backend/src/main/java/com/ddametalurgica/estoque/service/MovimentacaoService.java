package com.ddametalurgica.estoque.service;

import com.ddametalurgica.estoque.domain.Item;
import com.ddametalurgica.estoque.domain.Movimentacao;
import com.ddametalurgica.estoque.domain.TipoMovimentacao;
import com.ddametalurgica.estoque.domain.Usuario;
import com.ddametalurgica.estoque.dto.ComumDtos.PaginaResponse;
import com.ddametalurgica.estoque.dto.MovimentacaoDtos.LimitesResponse;
import com.ddametalurgica.estoque.dto.MovimentacaoDtos.MovimentacaoRequest;
import com.ddametalurgica.estoque.dto.MovimentacaoDtos.MovimentacaoResponse;
import com.ddametalurgica.estoque.dto.MovimentacaoDtos.TotaisResponse;
import com.ddametalurgica.estoque.exception.ApiException;
import com.ddametalurgica.estoque.mapper.DtoMapper;
import com.ddametalurgica.estoque.repository.ItemRepository;
import com.ddametalurgica.estoque.repository.MovimentacaoRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** RN01/RN02 — o saldo do item só muda aqui. */
@Service
@Transactional(readOnly = true)
public class MovimentacaoService {

    static final Sort ORDEM_PADRAO = Sort.by(Sort.Order.desc("dataHora"), Sort.Order.desc("id"));
    static final int TOLERANCIA_FUTURO_MINUTOS = 1;

    private final ItemRepository itemRepository;
    private final MovimentacaoRepository movimentacaoRepository;
    private final AuthService authService;
    private final Clock clock;
    /** RN06: início da operação do sistema (app.movimentacoes.data-minima), no horário de São Paulo. */
    private final LocalDateTime dataMinima;

    @PersistenceContext
    private EntityManager entityManager;

    public MovimentacaoService(ItemRepository itemRepository, MovimentacaoRepository movimentacaoRepository,
                               AuthService authService, Clock clock,
                               @Value("${app.movimentacoes.data-minima}") String dataMinima) {
        this.itemRepository = itemRepository;
        this.movimentacaoRepository = movimentacaoRepository;
        this.authService = authService;
        this.clock = clock;
        this.dataMinima = lerDataMinima(dataMinima);
    }

    /** Aceita "AAAA-MM-DD" (meia-noite) ou "AAAA-MM-DDTHH:mm[:ss]". Configuração inválida impede a subida. */
    static LocalDateTime lerDataMinima(String valor) {
        if (valor == null || valor.isBlank()) {
            throw new IllegalStateException("Defina app.movimentacoes.data-minima (ex.: 2026-12-01T00:00:00).");
        }
        String v = valor.trim();
        try {
            return v.length() == 10 ? LocalDate.parse(v).atStartOfDay() : LocalDateTime.parse(v);
        } catch (DateTimeParseException e) {
            throw new IllegalStateException("app.movimentacoes.data-minima inválida: " + valor, e);
        }
    }

    /** Limites usados pelo formulário. dataMaxima é o "agora" do servidor no fuso de São Paulo. */
    public LimitesResponse limites() {
        return new LimitesResponse(dataMinima, LocalDateTime.now(clock).truncatedTo(ChronoUnit.SECONDS),
                clock.getZone().getId());
    }

    /**
     * RN06: a data deve estar entre o início da operação e o momento atual. A tolerância de 1 minuto
     * (regra já existente) cobre pequenas diferenças de relógio entre navegador e servidor.
     */
    void validarData(LocalDateTime data) {
        if (data == null) {
            throw ApiException.campo("dataHora", "Informe uma data e hora válidas.");
        }
        if (data.isBefore(dataMinima)) {
            throw ApiException.campo("dataHora", "A data da movimentação não pode ser anterior a "
                    + data(dataMinima) + " (início da operação do sistema).");
        }
        if (data.isAfter(LocalDateTime.now(clock).plusMinutes(TOLERANCIA_FUTURO_MINUTOS))) {
            throw ApiException.campo("dataHora", "A data da movimentação não pode estar no futuro.");
        }
    }

    private static String data(LocalDateTime d) {
        return d.format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm"));
    }

    /** Totais (COUNT/SUM no banco) para os mesmos filtros da listagem paginada. */
    public TotaisResponse totais(String busca, TipoMovimentacao tipo, Long itemId, Long usuarioId,
                                 LocalDate dataInicio, LocalDate dataFim) {
        CriteriaBuilder cb = entityManager.getCriteriaBuilder();
        CriteriaQuery<Object[]> q = cb.createQuery(Object[].class);
        Root<Movimentacao> root = q.from(Movimentacao.class);
        Predicate where = filtro(busca, tipo, itemId, usuarioId, dataInicio, dataFim).toPredicate(root, q, cb);
        q.multiselect(root.get("tipo"), cb.count(root), cb.sum(root.<Integer>get("quantidade")));
        if (where != null) {
            q.where(where);
        }
        q.groupBy(root.get("tipo"));
        long total = 0;
        long entradas = 0;
        long saidas = 0;
        for (Object[] linha : entityManager.createQuery(q).getResultList()) {
            total += ((Number) linha[1]).longValue();
            long soma = linha[2] == null ? 0 : ((Number) linha[2]).longValue();
            if (linha[0] == TipoMovimentacao.ENTRADA) {
                entradas += soma;
            } else {
                saidas += soma;
            }
        }
        return new TotaisResponse(total, entradas, saidas);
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
        validarData(dataHora);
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
        if (dataHora == null) {
            throw ApiException.campo("dataHora", "Informe uma data e hora válidas.");
        }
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
