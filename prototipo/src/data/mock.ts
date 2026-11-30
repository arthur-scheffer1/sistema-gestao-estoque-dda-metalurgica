import type { Item, Fornecedor, Movimentacao, Usuario } from '../types';

export const initialFornecedores: Fornecedor[] = [
  { id: 'f1', nome: 'Aço Brasil Distribuidora', cnpj: '12.345.678/0001-90', contato: 'Carlos Mendes', email: 'vendas@acobrasil.com.br', telefone: '(11) 3344-5566', cidade: 'São Paulo', uf: 'SP' },
  { id: 'f2', nome: 'MetalSul Insumos', cnpj: '23.456.789/0001-01', contato: 'Ana Ferreira', email: 'comercial@metalsul.com.br', telefone: '(51) 3344-8899', cidade: 'Porto Alegre', uf: 'RS' },
  { id: 'f3', nome: 'Tubos & Perfis Ltda', cnpj: '34.567.890/0001-12', contato: 'Ricardo Souza', email: 'pedidos@tuboseperfis.com.br', telefone: '(31) 2233-4455', cidade: 'Belo Horizonte', uf: 'MG' },
  { id: 'f4', nome: 'Ferramentas Alfa', cnpj: '45.678.901/0001-23', contato: 'Patrícia Lima', email: 'vendas@ferramentasalfa.com.br', telefone: '(41) 3355-7788', cidade: 'Curitiba', uf: 'PR' },
  { id: 'f5', nome: 'Eletrodos do Brasil', cnpj: '56.789.012/0001-34', contato: 'Marcos Oliveira', email: 'marcos@eletrodbrasil.com.br', telefone: '(11) 4455-6677', cidade: 'Guarulhos', uf: 'SP' },
];

export const initialItens: Item[] = [
  { id: 'i1', codigo: 'ACO-304-2MM', nome: 'Chapa Aço Inox 304 – 2mm', descricao: 'Chapa de aço inoxidável AISI 304, espessura 2mm, 1000x2000mm', categoria: 'Chapa', tipo: 'Material', fornecedorId: 'f1', quantidade: 48, estoqueMinimo: 20 },
  { id: 'i2', codigo: 'ACO-1020-3MM', nome: 'Chapa Aço SAE 1020 – 3mm', descricao: 'Chapa de aço carbono SAE 1020, espessura 3mm, 1250x2500mm', categoria: 'Chapa', tipo: 'Material', fornecedorId: 'f1', quantidade: 8, estoqueMinimo: 15 },
  { id: 'i3', codigo: 'TUB-ALU-1P', nome: 'Tubo Alumínio 1" Sch40', descricao: 'Tubo de alumínio 6063, 1 polegada, Sch40, barra 6m', categoria: 'Tubulação', tipo: 'Material', fornecedorId: 'f3', quantidade: 25, estoqueMinimo: 10 },
  { id: 'i4', codigo: 'TUB-ACO-2P', nome: 'Tubo Aço Preto 2"', descricao: 'Tubo de aço sem costura 2 polegadas, barra 6m', categoria: 'Tubulação', tipo: 'Material', fornecedorId: 'f3', quantidade: 6, estoqueMinimo: 10 },
  { id: 'i5', codigo: 'ELE-3.25', nome: 'Eletrodo Revestido 3,25mm', descricao: 'Eletrodo E6013, diâmetro 3,25mm, caixa 5kg', categoria: 'Soldagem', tipo: 'Insumo', fornecedorId: 'f5', quantidade: 30, estoqueMinimo: 20 },
  { id: 'i6', codigo: 'ELE-4.0', nome: 'Eletrodo Revestido 4,0mm', descricao: 'Eletrodo E7018, diâmetro 4,0mm, caixa 5kg', categoria: 'Soldagem', tipo: 'Insumo', fornecedorId: 'f5', quantidade: 4, estoqueMinimo: 15 },
  { id: 'i7', codigo: 'DISC-CORTE-7', nome: 'Disco de Corte 7" x 1,6mm', descricao: 'Disco de corte para aço, 178x1,6x22,23mm', categoria: 'Abrasivos', tipo: 'Insumo', fornecedorId: 'f4', quantidade: 2, estoqueMinimo: 20 },
  { id: 'i8', codigo: 'DISC-DESBASTE-7', nome: 'Disco de Desbaste 7" x 6,4mm', descricao: 'Disco de desbaste para aço, 178x6,4x22,23mm', categoria: 'Abrasivos', tipo: 'Insumo', fornecedorId: 'f4', quantidade: 18, estoqueMinimo: 10 },
  { id: 'i9', codigo: 'PAR-M10-30', nome: 'Parafuso M10 x 30mm Sext', descricao: 'Parafuso sextavado M10x30mm, aço inox A2, DIN 933', categoria: 'Fixação', tipo: 'Material', fornecedorId: 'f2', quantidade: 450, estoqueMinimo: 200 },
  { id: 'i10', codigo: 'PAR-M12-50', nome: 'Parafuso M12 x 50mm Sext', descricao: 'Parafuso sextavado M12x50mm, aço carbono classe 8.8', categoria: 'Fixação', tipo: 'Material', fornecedorId: 'f2', quantidade: 80, estoqueMinimo: 100 },
  { id: 'i11', codigo: 'PERFIL-U-50', nome: 'Perfil U 50x25x3mm', descricao: 'Cantoneira U 50x25x3mm, aço carbono, barra 6m', categoria: 'Perfil', tipo: 'Material', fornecedorId: 'f1', quantidade: 35, estoqueMinimo: 15 },
  { id: 'i12', codigo: 'OLEO-LUB-20L', nome: 'Óleo Lubrificante ISO VG 46', descricao: 'Óleo lubrificante mineral ISO VG 46, embalagem 20L', categoria: 'Lubrificação', tipo: 'Insumo', fornecedorId: 'f4', quantidade: 12, estoqueMinimo: 5 },
];

export const initialUsuarios: Usuario[] = [
  { id: 'u1', nome: 'Admin Sistema', email: 'admin@ddametalurgica.com.br', perfil: 'Administrador', status: 'Ativo' },
  { id: 'u2', nome: 'João Silva', email: 'joao.silva@ddametalurgica.com.br', perfil: 'Operador', status: 'Ativo' },
  { id: 'u3', nome: 'Maria Santos', email: 'maria.santos@ddametalurgica.com.br', perfil: 'Operador', status: 'Ativo' },
  { id: 'u4', nome: 'Pedro Alves', email: 'pedro.alves@ddametalurgica.com.br', perfil: 'Visualizador', status: 'Ativo' },
  { id: 'u5', nome: 'Carla Rocha', email: 'carla.rocha@ddametalurgica.com.br', perfil: 'Operador', status: 'Inativo' },
];

export const initialMovimentacoes: Movimentacao[] = [
  { id: 'm1', itemId: 'i1', tipo: 'Entrada', quantidade: 20, data: '2026-09-15T08:30:00', usuarioId: 'u2', saldoAntes: 28, saldoDepois: 48, observacao: 'Recebimento NF 00234' },
  { id: 'm2', itemId: 'i7', tipo: 'Saída', quantidade: 15, data: '2026-09-15T09:10:00', usuarioId: 'u3', saldoAntes: 17, saldoDepois: 2 },
  { id: 'm3', itemId: 'i5', tipo: 'Saída', quantidade: 5, data: '2026-09-15T10:45:00', usuarioId: 'u2', saldoAntes: 35, saldoDepois: 30 },
  { id: 'm4', itemId: 'i9', tipo: 'Entrada', quantidade: 200, data: '2026-09-14T14:00:00', usuarioId: 'u2', saldoAntes: 250, saldoDepois: 450, observacao: 'Recebimento NF 00228' },
  { id: 'm5', itemId: 'i10', tipo: 'Saída', quantidade: 30, data: '2026-09-14T14:30:00', usuarioId: 'u3', saldoAntes: 110, saldoDepois: 80 },
  { id: 'm6', itemId: 'i4', tipo: 'Saída', quantidade: 4, data: '2026-09-13T11:00:00', usuarioId: 'u2', saldoAntes: 10, saldoDepois: 6, observacao: 'OP 845' },
  { id: 'm7', itemId: 'i6', tipo: 'Saída', quantidade: 8, data: '2026-09-12T08:00:00', usuarioId: 'u3', saldoAntes: 12, saldoDepois: 4 },
  { id: 'm8', itemId: 'i2', tipo: 'Saída', quantidade: 5, data: '2026-09-12T09:30:00', usuarioId: 'u2', saldoAntes: 13, saldoDepois: 8 },
  { id: 'm9', itemId: 'i11', tipo: 'Entrada', quantidade: 20, data: '2026-09-11T16:00:00', usuarioId: 'u2', saldoAntes: 15, saldoDepois: 35, observacao: 'Recebimento NF 00219' },
  { id: 'm10', itemId: 'i3', tipo: 'Saída', quantidade: 3, data: '2026-09-10T10:00:00', usuarioId: 'u3', saldoAntes: 28, saldoDepois: 25 },
  { id: 'm11', itemId: 'i8', tipo: 'Entrada', quantidade: 10, data: '2026-09-10T14:00:00', usuarioId: 'u2', saldoAntes: 8, saldoDepois: 18, observacao: 'Reposição de estoque' },
  { id: 'm12', itemId: 'i12', tipo: 'Saída', quantidade: 2, data: '2026-09-09T15:00:00', usuarioId: 'u3', saldoAntes: 14, saldoDepois: 12 },
];

export function getItemSituacao(item: Item): 'Normal' | 'Baixo' | 'Crítico' {
  if (item.quantidade <= 0) return 'Crítico';
  if (item.quantidade <= item.estoqueMinimo) return 'Crítico';
  if (item.quantidade <= item.estoqueMinimo * 1.5) return 'Baixo';
  return 'Normal';
}
