export type Page =
  | 'login' | 'dashboard'
  | 'estoque' | 'item-form' | 'item-detail'
  | 'fornecedores' | 'fornecedor-form'
  | 'movimentacoes' | 'nova-movimentacao' | 'historico'
  | 'alertas'
  | 'usuarios' | 'usuario-form'
  | 'relatorios';

export interface Item {
  id: string;
  codigo: string;
  nome: string;
  descricao: string;
  categoria: string;
  tipo: 'Material' | 'Produto' | 'Insumo';
  fornecedorId: string;
  quantidade: number;
  estoqueMinimo: number;
}

export interface Fornecedor {
  id: string;
  nome: string;
  cnpj: string;
  contato: string;
  email: string;
  telefone: string;
  cidade: string;
  uf: string;
}

export interface Movimentacao {
  id: string;
  itemId: string;
  tipo: 'Entrada' | 'Saída';
  quantidade: number;
  data: string;
  usuarioId: string;
  saldoAntes: number;
  saldoDepois: number;
  observacao?: string;
  // Vêm da API: preservam nome/código mesmo de itens inativados (RN04).
  itemNome: string;
  itemCodigo: string;
  usuarioNome: string;
}

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  perfil: 'Administrador' | 'Operador' | 'Visualizador';
  status: 'Ativo' | 'Inativo';
}

export interface AppState {
  itens: Item[];
  fornecedores: Fornecedor[];
  movimentacoes: Movimentacao[];
  usuarios: Usuario[];
}
