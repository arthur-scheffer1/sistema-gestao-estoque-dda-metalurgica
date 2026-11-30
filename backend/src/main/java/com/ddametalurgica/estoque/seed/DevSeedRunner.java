package com.ddametalurgica.estoque.seed;

import com.ddametalurgica.estoque.domain.Categoria;
import com.ddametalurgica.estoque.domain.Fornecedor;
import com.ddametalurgica.estoque.domain.Item;
import com.ddametalurgica.estoque.domain.Movimentacao;
import com.ddametalurgica.estoque.domain.Perfil;
import com.ddametalurgica.estoque.domain.StatusUsuario;
import com.ddametalurgica.estoque.domain.TipoItem;
import com.ddametalurgica.estoque.domain.TipoMovimentacao;
import com.ddametalurgica.estoque.domain.Usuario;
import com.ddametalurgica.estoque.repository.FornecedorRepository;
import com.ddametalurgica.estoque.repository.ItemRepository;
import com.ddametalurgica.estoque.repository.MovimentacaoRepository;
import com.ddametalurgica.estoque.repository.UsuarioRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.Map;

/**
 * Seed com EXATAMENTE os dados de prototipo/src/data/mock.ts (5 fornecedores, 12 itens, 5 usuários,
 * 12 movimentações). Só roda com o banco vazio e nos perfis dev/test.
 *
 * As movimentações do mock (09/09 a 15/09/2026) são deslocadas para os últimos 7 dias, mantendo
 * o horário — assim o gráfico do Dashboard não aparece vazio (bug #11 do protótipo).
 * Os saldos antes/depois são os do mock e batem com a quantidade final de cada item.
 */
@Component
@Profile({"dev", "test"})
public class DevSeedRunner implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DevSeedRunner.class);
    private static final LocalDate ULTIMO_DIA_DO_MOCK = LocalDate.of(2026, 9, 15);

    private final FornecedorRepository fornecedorRepository;
    private final ItemRepository itemRepository;
    private final UsuarioRepository usuarioRepository;
    private final MovimentacaoRepository movimentacaoRepository;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;
    private final String senhaAdmin;
    private final String senhaPadrao;

    public DevSeedRunner(FornecedorRepository fornecedorRepository, ItemRepository itemRepository,
                         UsuarioRepository usuarioRepository, MovimentacaoRepository movimentacaoRepository,
                         PasswordEncoder passwordEncoder, Clock clock,
                         @Value("${app.seed.admin-senha:}") String senhaAdmin,
                         @Value("${app.seed.senha-padrao:}") String senhaPadrao) {
        this.fornecedorRepository = fornecedorRepository;
        this.itemRepository = itemRepository;
        this.usuarioRepository = usuarioRepository;
        this.movimentacaoRepository = movimentacaoRepository;
        this.passwordEncoder = passwordEncoder;
        this.clock = clock;
        this.senhaAdmin = senhaAdmin;
        this.senhaPadrao = senhaPadrao;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (usuarioRepository.count() > 0) {
            log.info("Seed ignorado: o banco já possui dados.");
            return;
        }
        exigirSenha("ADMIN_SENHA_INICIAL", senhaAdmin);
        exigirSenha("SEED_SENHA_PADRAO", senhaPadrao);

        Map<String, Fornecedor> f = new HashMap<>();
        f.put("f1", fornecedor("Aço Brasil Distribuidora", "12345678000190", "Carlos Mendes", "vendas@acobrasil.com.br", "(11) 3344-5566", "São Paulo", "SP"));
        f.put("f2", fornecedor("MetalSul Insumos", "23456789000101", "Ana Ferreira", "comercial@metalsul.com.br", "(51) 3344-8899", "Porto Alegre", "RS"));
        f.put("f3", fornecedor("Tubos & Perfis Ltda", "34567890000112", "Ricardo Souza", "pedidos@tuboseperfis.com.br", "(31) 2233-4455", "Belo Horizonte", "MG"));
        f.put("f4", fornecedor("Ferramentas Alfa", "45678901000123", "Patrícia Lima", "vendas@ferramentasalfa.com.br", "(41) 3355-7788", "Curitiba", "PR"));
        f.put("f5", fornecedor("Eletrodos do Brasil", "56789012000134", "Marcos Oliveira", "marcos@eletrodbrasil.com.br", "(11) 4455-6677", "Guarulhos", "SP"));

        Map<String, Item> i = new HashMap<>();
        i.put("i1", item("ACO-304-2MM", "Chapa Aço Inox 304 – 2mm", "Chapa de aço inoxidável AISI 304, espessura 2mm, 1000x2000mm", Categoria.CHAPA, TipoItem.MATERIAL, f.get("f1"), 48, 20));
        i.put("i2", item("ACO-1020-3MM", "Chapa Aço SAE 1020 – 3mm", "Chapa de aço carbono SAE 1020, espessura 3mm, 1250x2500mm", Categoria.CHAPA, TipoItem.MATERIAL, f.get("f1"), 8, 15));
        i.put("i3", item("TUB-ALU-1P", "Tubo Alumínio 1\" Sch40", "Tubo de alumínio 6063, 1 polegada, Sch40, barra 6m", Categoria.TUBULACAO, TipoItem.MATERIAL, f.get("f3"), 25, 10));
        i.put("i4", item("TUB-ACO-2P", "Tubo Aço Preto 2\"", "Tubo de aço sem costura 2 polegadas, barra 6m", Categoria.TUBULACAO, TipoItem.MATERIAL, f.get("f3"), 6, 10));
        i.put("i5", item("ELE-3.25", "Eletrodo Revestido 3,25mm", "Eletrodo E6013, diâmetro 3,25mm, caixa 5kg", Categoria.SOLDAGEM, TipoItem.INSUMO, f.get("f5"), 30, 20));
        i.put("i6", item("ELE-4.0", "Eletrodo Revestido 4,0mm", "Eletrodo E7018, diâmetro 4,0mm, caixa 5kg", Categoria.SOLDAGEM, TipoItem.INSUMO, f.get("f5"), 4, 15));
        i.put("i7", item("DISC-CORTE-7", "Disco de Corte 7\" x 1,6mm", "Disco de corte para aço, 178x1,6x22,23mm", Categoria.ABRASIVOS, TipoItem.INSUMO, f.get("f4"), 2, 20));
        i.put("i8", item("DISC-DESBASTE-7", "Disco de Desbaste 7\" x 6,4mm", "Disco de desbaste para aço, 178x6,4x22,23mm", Categoria.ABRASIVOS, TipoItem.INSUMO, f.get("f4"), 18, 10));
        i.put("i9", item("PAR-M10-30", "Parafuso M10 x 30mm Sext", "Parafuso sextavado M10x30mm, aço inox A2, DIN 933", Categoria.FIXACAO, TipoItem.MATERIAL, f.get("f2"), 450, 200));
        i.put("i10", item("PAR-M12-50", "Parafuso M12 x 50mm Sext", "Parafuso sextavado M12x50mm, aço carbono classe 8.8", Categoria.FIXACAO, TipoItem.MATERIAL, f.get("f2"), 80, 100));
        i.put("i11", item("PERFIL-U-50", "Perfil U 50x25x3mm", "Cantoneira U 50x25x3mm, aço carbono, barra 6m", Categoria.PERFIL, TipoItem.MATERIAL, f.get("f1"), 35, 15));
        i.put("i12", item("OLEO-LUB-20L", "Óleo Lubrificante ISO VG 46", "Óleo lubrificante mineral ISO VG 46, embalagem 20L", Categoria.LUBRIFICACAO, TipoItem.INSUMO, f.get("f4"), 12, 5));

        Map<String, Usuario> u = new HashMap<>();
        u.put("u1", usuario("Admin Sistema", "admin@ddametalurgica.com.br", Perfil.ADMINISTRADOR, StatusUsuario.ATIVO, senhaAdmin));
        u.put("u2", usuario("João Silva", "joao.silva@ddametalurgica.com.br", Perfil.OPERADOR, StatusUsuario.ATIVO, senhaPadrao));
        u.put("u3", usuario("Maria Santos", "maria.santos@ddametalurgica.com.br", Perfil.OPERADOR, StatusUsuario.ATIVO, senhaPadrao));
        u.put("u4", usuario("Pedro Alves", "pedro.alves@ddametalurgica.com.br", Perfil.VISUALIZADOR, StatusUsuario.ATIVO, senhaPadrao));
        u.put("u5", usuario("Carla Rocha", "carla.rocha@ddametalurgica.com.br", Perfil.OPERADOR, StatusUsuario.INATIVO, senhaPadrao));

        // Deslocamento: o último dia do mock (15/09) vira hoje — ou ontem, se algum horário cairia no futuro.
        LocalDateTime agora = LocalDateTime.now(clock);
        long deslocamento = ChronoUnit.DAYS.between(ULTIMO_DIA_DO_MOCK, agora.toLocalDate());
        if (LocalDateTime.of(2026, 9, 15, 10, 45).plusDays(deslocamento).isAfter(agora)) {
            deslocamento -= 1;
        }

        mov(i.get("i1"), TipoMovimentacao.ENTRADA, 20, "2026-09-15T08:30", u.get("u2"), 28, 48, "Recebimento NF 00234", deslocamento);
        mov(i.get("i7"), TipoMovimentacao.SAIDA, 15, "2026-09-15T09:10", u.get("u3"), 17, 2, null, deslocamento);
        mov(i.get("i5"), TipoMovimentacao.SAIDA, 5, "2026-09-15T10:45", u.get("u2"), 35, 30, null, deslocamento);
        mov(i.get("i9"), TipoMovimentacao.ENTRADA, 200, "2026-09-14T14:00", u.get("u2"), 250, 450, "Recebimento NF 00228", deslocamento);
        mov(i.get("i10"), TipoMovimentacao.SAIDA, 30, "2026-09-14T14:30", u.get("u3"), 110, 80, null, deslocamento);
        mov(i.get("i4"), TipoMovimentacao.SAIDA, 4, "2026-09-13T11:00", u.get("u2"), 10, 6, "OP 845", deslocamento);
        mov(i.get("i6"), TipoMovimentacao.SAIDA, 8, "2026-09-12T08:00", u.get("u3"), 12, 4, null, deslocamento);
        mov(i.get("i2"), TipoMovimentacao.SAIDA, 5, "2026-09-12T09:30", u.get("u2"), 13, 8, null, deslocamento);
        mov(i.get("i11"), TipoMovimentacao.ENTRADA, 20, "2026-09-11T16:00", u.get("u2"), 15, 35, "Recebimento NF 00219", deslocamento);
        mov(i.get("i3"), TipoMovimentacao.SAIDA, 3, "2026-09-10T10:00", u.get("u3"), 28, 25, null, deslocamento);
        mov(i.get("i8"), TipoMovimentacao.ENTRADA, 10, "2026-09-10T14:00", u.get("u2"), 8, 18, "Reposição de estoque", deslocamento);
        mov(i.get("i12"), TipoMovimentacao.SAIDA, 2, "2026-09-09T15:00", u.get("u3"), 14, 12, null, deslocamento);

        log.info("Seed concluído: 5 fornecedores, 12 itens, 5 usuários, 12 movimentações.");
    }

    private Fornecedor fornecedor(String nome, String cnpj, String contato, String email, String telefone,
                                  String cidade, String uf) {
        Fornecedor f = new Fornecedor();
        f.setNome(nome);
        f.setCnpj(cnpj);
        f.setContato(contato);
        f.setEmail(email);
        f.setTelefone(telefone);
        f.setCidade(cidade);
        f.setUf(uf);
        return fornecedorRepository.save(f);
    }

    private Item item(String codigo, String nome, String descricao, Categoria categoria, TipoItem tipo,
                      Fornecedor fornecedor, int quantidade, int minimo) {
        Item i = new Item();
        i.setCodigo(codigo);
        i.setNome(nome);
        i.setDescricao(descricao);
        i.setCategoria(categoria);
        i.setTipo(tipo);
        i.setFornecedor(fornecedor);
        i.setQuantidade(quantidade);
        i.setEstoqueMinimo(minimo);
        return itemRepository.save(i);
    }

    private Usuario usuario(String nome, String email, Perfil perfil, StatusUsuario status, String senha) {
        Usuario u = new Usuario();
        u.setNome(nome);
        u.setEmail(email);
        u.setPerfil(perfil);
        u.setStatus(status);
        u.setSenhaHash(passwordEncoder.encode(senha));
        return usuarioRepository.save(u);
    }

    private void mov(Item item, TipoMovimentacao tipo, int quantidade, String dataMock, Usuario usuario,
                     int antes, int depois, String obs, long deslocamento) {
        LocalDateTime data = LocalDateTime.parse(dataMock).plusDays(deslocamento);
        movimentacaoRepository.save(new Movimentacao(item, tipo, quantidade, data, usuario, antes, depois, obs));
    }

    private static void exigirSenha(String variavel, String valor) {
        if (valor == null || valor.length() < 8) {
            throw new IllegalStateException(
                    "Defina " + variavel + " no .env (mínimo 8 caracteres) para gerar o seed de desenvolvimento.");
        }
    }
}
