package com.ddametalurgica.estoque.service;

import com.ddametalurgica.estoque.domain.Fornecedor;
import com.ddametalurgica.estoque.domain.Item;
import com.ddametalurgica.estoque.domain.Movimentacao;
import com.ddametalurgica.estoque.domain.Perfil;
import com.ddametalurgica.estoque.domain.TipoMovimentacao;
import com.ddametalurgica.estoque.domain.Usuario;
import com.ddametalurgica.estoque.dto.MovimentacaoDtos.MovimentacaoRequest;
import com.ddametalurgica.estoque.dto.MovimentacaoDtos.MovimentacaoResponse;
import com.ddametalurgica.estoque.exception.ApiException;
import com.ddametalurgica.estoque.repository.ItemRepository;
import com.ddametalurgica.estoque.repository.MovimentacaoRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MovimentacaoServiceTest {

    private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");
    private static final LocalDateTime AGORA = LocalDateTime.of(2026, 12, 2, 16, 0);
    private static final String DATA_MINIMA = "2026-12-01T00:00:00";

    @Mock ItemRepository itemRepository;
    @Mock MovimentacaoRepository movimentacaoRepository;
    @Mock AuthService authService;

    MovimentacaoService service;
    Item item;
    Usuario operador;

    @BeforeEach
    void setUp() {
        Clock clock = Clock.fixed(AGORA.atZone(FUSO).toInstant(), FUSO);
        service = new MovimentacaoService(itemRepository, movimentacaoRepository, authService, clock, DATA_MINIMA);

        Fornecedor fornecedor = new Fornecedor();
        fornecedor.setId(1L);
        fornecedor.setNome("Aço Brasil Distribuidora");
        item = new Item();
        item.setId(10L);
        item.setCodigo("ACO-304-2MM");
        item.setNome("Chapa Aço Inox 304 – 2mm");
        item.setFornecedor(fornecedor);
        item.setQuantidade(100);
        item.setEstoqueMinimo(20);

        operador = new Usuario();
        operador.setId(2L);
        operador.setNome("João Silva");
        operador.setPerfil(Perfil.OPERADOR);

        lenient().when(authService.usuarioAtual()).thenReturn(operador);
        lenient().when(itemRepository.findByIdParaAtualizar(10L)).thenReturn(Optional.of(item));
        lenient().when(movimentacaoRepository.save(any(Movimentacao.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    private MovimentacaoRequest req(TipoMovimentacao tipo, Integer quantidade) {
        return new MovimentacaoRequest(10L, tipo, quantidade, AGORA.minusMinutes(5), "OP 845");
    }

    @Test
    @DisplayName("ENTRADA soma ao saldo e registra saldo antes/depois")
    void entrada() {
        MovimentacaoResponse r = service.registrar(req(TipoMovimentacao.ENTRADA, 30));

        assertThat(r.saldoAntes()).isEqualTo(100);
        assertThat(r.saldoDepois()).isEqualTo(130);
        assertThat(item.getQuantidade()).isEqualTo(130);
        assertThat(r.usuarioId()).isEqualTo(2L);
        assertThat(r.usuarioNome()).isEqualTo("João Silva");
    }

    @Test
    @DisplayName("SAÍDA subtrai do saldo (100 → saída 20 → 80)")
    void saida() {
        MovimentacaoResponse r = service.registrar(req(TipoMovimentacao.SAIDA, 20));

        assertThat(r.saldoAntes()).isEqualTo(100);
        assertThat(r.saldoDepois()).isEqualTo(80);
        assertThat(item.getQuantidade()).isEqualTo(80);
    }

    @Test
    @DisplayName("SAÍDA que zera o saldo é permitida")
    void saidaQueZera() {
        MovimentacaoResponse r = service.registrar(req(TipoMovimentacao.SAIDA, 100));

        assertThat(r.saldoDepois()).isZero();
        assertThat(item.getQuantidade()).isZero();
    }

    @Test
    @DisplayName("SAÍDA maior que o saldo → 422 'Saldo insuficiente. Disponível: X' e nada é gravado")
    void saldoInsuficiente() {
        assertThatThrownBy(() -> service.registrar(req(TipoMovimentacao.SAIDA, 101)))
                .isInstanceOf(ApiException.class)
                .hasMessage("Saldo insuficiente. Disponível: 100")
                .satisfies(e -> assertThat(((ApiException) e).getStatus()).isEqualTo(HttpStatus.UNPROCESSABLE_ENTITY));

        assertThat(item.getQuantidade()).isEqualTo(100);
        verify(movimentacaoRepository, never()).save(any());
    }

    @Test
    @DisplayName("quantidade 0 ou negativa → 400")
    void quantidadeNaoPositiva() {
        for (int q : new int[]{0, -5}) {
            assertThatThrownBy(() -> service.registrar(req(TipoMovimentacao.ENTRADA, q)))
                    .isInstanceOf(ApiException.class)
                    .satisfies(e -> assertThat(((ApiException) e).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));
        }
        assertThat(item.getQuantidade()).isEqualTo(100);
        verify(movimentacaoRepository, never()).save(any());
    }

    @Test
    @DisplayName("item inativo não pode ser movimentado → 422")
    void itemInativo() {
        item.setAtivo(false);

        assertThatThrownBy(() -> service.registrar(req(TipoMovimentacao.ENTRADA, 5)))
                .isInstanceOf(ApiException.class)
                .hasMessage("Não é possível movimentar um item inativo.")
                .satisfies(e -> assertThat(((ApiException) e).getStatus()).isEqualTo(HttpStatus.UNPROCESSABLE_ENTITY));
        verify(movimentacaoRepository, never()).save(any());
    }

    @Test
    @DisplayName("data no futuro → 400 (RN06)")
    void dataFutura() {
        MovimentacaoRequest r = new MovimentacaoRequest(10L, TipoMovimentacao.ENTRADA, 5, AGORA.plusHours(3), null);

        assertThatThrownBy(() -> service.registrar(r))
                .isInstanceOf(ApiException.class)
                .satisfies(e -> assertThat(((ApiException) e).getCampos()).containsKey("dataHora"));
        verify(movimentacaoRepository, never()).save(any());
    }

    @Test
    @DisplayName("sem data informada usa a hora atual do servidor")
    void dataPadraoEAgora() {
        when(movimentacaoRepository.save(any(Movimentacao.class))).thenAnswer(inv -> inv.getArgument(0));
        MovimentacaoResponse r = service.registrar(new MovimentacaoRequest(10L, TipoMovimentacao.ENTRADA, 1, null, null));

        assertThat(r.dataHora()).isEqualTo(AGORA);
    }

    // ─── RN06: intervalo de datas ────────────────────────────────

    private MovimentacaoRequest reqEm(LocalDateTime data) {
        return new MovimentacaoRequest(10L, TipoMovimentacao.SAIDA, 10, data, null);
    }

    private void assertRejeitada(LocalDateTime data, String trechoMensagem) {
        assertThatThrownBy(() -> service.registrar(reqEm(data)))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining(trechoMensagem)
                .satisfies(e -> {
                    assertThat(((ApiException) e).getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
                    assertThat(((ApiException) e).getCampos()).containsKey("dataHora");
                });
        // Movimentação recusada não altera o saldo nem grava histórico.
        assertThat(item.getQuantidade()).isEqualTo(100);
        verify(movimentacaoRepository, never()).save(any());
    }

    @Test
    @DisplayName("data atual, retroativa válida e exatamente no limite mínimo são aceitas")
    void datasValidas() {
        assertThat(service.registrar(reqEm(AGORA)).dataHora()).isEqualTo(AGORA);
        assertThat(service.registrar(reqEm(LocalDateTime.of(2026, 12, 1, 9, 30))).dataHora())
                .isEqualTo(LocalDateTime.of(2026, 12, 1, 9, 30));
        assertThat(service.registrar(reqEm(LocalDateTime.of(2026, 12, 1, 0, 0))).dataHora())
                .isEqualTo(LocalDateTime.of(2026, 12, 1, 0, 0));
        assertThat(item.getQuantidade()).isEqualTo(70);
    }

    @Test
    @DisplayName("1 segundo antes do limite mínimo → 400 e saldo preservado")
    void anteriorAoLimite() {
        assertRejeitada(LocalDateTime.of(2026, 11, 30, 23, 59, 59), "não pode ser anterior a 01/12/2026 00:00");
    }

    @Test
    @DisplayName("anos 0001 e 0002 → 400 e saldo preservado")
    void anosInvalidos() {
        assertRejeitada(LocalDateTime.of(1, 1, 1, 10, 0), "não pode ser anterior");
        assertRejeitada(LocalDateTime.of(2, 12, 2, 0, 46), "não pode ser anterior");
    }

    @Test
    @DisplayName("data futura além da tolerância de 1 minuto → 400; dentro da tolerância é aceita")
    void futuroComTolerancia() {
        assertRejeitada(AGORA.plusMinutes(2), "não pode estar no futuro");
        assertRejeitada(LocalDateTime.of(2027, 1, 1, 0, 0), "não pode estar no futuro");
        assertThat(service.registrar(reqEm(AGORA.plusSeconds(30))).saldoDepois()).isEqualTo(90);
    }

    @Test
    @DisplayName("limites expõem a data mínima configurada, o agora do servidor e o fuso de São Paulo")
    void limites() {
        var l = service.limites();
        assertThat(l.dataMinima()).isEqualTo(LocalDateTime.of(2026, 12, 1, 0, 0));
        assertThat(l.dataMaxima()).isEqualTo(AGORA);
        assertThat(l.fuso()).isEqualTo("America/Sao_Paulo");
    }

    @Test
    @DisplayName("data mínima aceita AAAA-MM-DD ou data/hora; valor inválido impede a subida")
    void configuracaoDataMinima() {
        assertThat(MovimentacaoService.lerDataMinima("2026-12-01")).isEqualTo(LocalDateTime.of(2026, 12, 1, 0, 0));
        assertThat(MovimentacaoService.lerDataMinima(" 2026-12-01T08:00 ")).isEqualTo(LocalDateTime.of(2026, 12, 1, 8, 0));
        assertThatThrownBy(() -> MovimentacaoService.lerDataMinima("01/12/2026")).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> MovimentacaoService.lerDataMinima("")).isInstanceOf(IllegalStateException.class);
    }
}
