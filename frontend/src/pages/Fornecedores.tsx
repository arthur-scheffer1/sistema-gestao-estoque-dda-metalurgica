import { useState } from 'react';
import { useApp } from '../context/AppContext';
import type { Fornecedor } from '../types';
import { Btn, Input, SearchBar, Modal, ConfirmDialog, Pagination, EmptyState, PageContainer } from '../components/ui';

const empty: Omit<Fornecedor, 'id'> = { nome: '', cnpj: '', contato: '', email: '', telefone: '', cidade: '', uf: '' };
const PAGE_SIZE = 8;

export function Fornecedores() {
  const { data, addFornecedor, updateFornecedor, deleteFornecedor, showToast, mostrarErro, pode } = useApp();
  const podeEditar = pode('fornecedor:editar');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<null | 'new' | 'edit' | 'detail' | 'delete'>(null);
  const [selected, setSelected] = useState<Fornecedor | null>(null);
  const [form, setForm] = useState<Omit<Fornecedor, 'id'>>(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const filtered = data.fornecedores.filter(f => {
    const q = search.toLowerCase();
    return !q || f.nome.toLowerCase().includes(q) || f.cnpj.includes(q) || f.cidade.toLowerCase().includes(q) || f.contato.toLowerCase().includes(q);
  });

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openNew = () => { setForm(empty); setErrors({}); setModal('new'); };
  const openEdit = (f: Fornecedor) => { setForm({ ...f }); setSelected(f); setErrors({}); setModal('edit'); };
  const openDetail = (f: Fornecedor) => { setSelected(f); setModal('detail'); };
  const openDelete = (f: Fornecedor) => { setSelected(f); setModal('delete'); };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.nome.trim()) e.nome = 'Nome obrigatório';
    if (!form.cnpj.trim()) e.cnpj = 'CNPJ obrigatório';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    try {
      if (modal === 'new') { await addFornecedor(form); showToast('success', 'Fornecedor cadastrado!'); }
      else if (modal === 'edit' && selected) { await updateFornecedor({ ...form, id: selected.id }); showToast('success', 'Fornecedor atualizado!'); }
      setModal(null);
    } catch (e) {
      mostrarErro(e, setErrors);
    }
  };

  // RN04: fornecedor com itens vinculados → o backend recusa (409) e a mensagem aparece no toast.
  const handleDelete = async () => {
    try {
      if (selected) showToast('success', await deleteFornecedor(selected.id));
    } catch (e) {
      mostrarErro(e);
    }
    setModal(null);
  };

  const field = (key: keyof Omit<Fornecedor, 'id'>) => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm(f => ({ ...f, [key]: e.target.value })),
  });

  const FornForm = (
    <div className="grid grid-cols-2 gap-4">
      <div className="col-span-2">
        <Input label="Razão Social / Nome *" {...field('nome')} error={errors.nome} placeholder="Nome do fornecedor" />
      </div>
      <Input label="CNPJ *" {...field('cnpj')} error={errors.cnpj} placeholder="00.000.000/0000-00" />
      <Input label="Contato" {...field('contato')} placeholder="Nome do contato" />
      <Input label="E-mail" type="email" {...field('email')} placeholder="email@fornecedor.com.br" />
      <Input label="Telefone" {...field('telefone')} placeholder="(00) 0000-0000" />
      <Input label="Cidade" {...field('cidade')} placeholder="São Paulo" />
      <Input label="UF" {...field('uf')} placeholder="SP" maxLength={2} />
    </div>
  );

  return (
    <PageContainer>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Fornecedores</h1>
          <p className="text-sm text-gray-500 mt-0.5">{data.fornecedores.length} fornecedores cadastrados</p>
        </div>
        {podeEditar && <Btn onClick={openNew}>+ Novo Fornecedor</Btn>}
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-4 mb-4">
        <SearchBar value={search} onChange={v => { setSearch(v); setPage(1); }} placeholder="Razão social, CNPJ, cidade..." />
      </div>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Fornecedor</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden sm:table-cell">CNPJ</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden md:table-cell">Contato</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden lg:table-cell">E-mail</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden md:table-cell">Cidade/UF</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {paged.length === 0 ? (
                <tr><td colSpan={6}><EmptyState /></td></tr>
              ) : paged.map(f => (
                <tr key={f.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <button onClick={() => openDetail(f)} className="text-left hover:text-accent transition-colors font-medium text-gray-800">
                      {f.nome}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-gray-500 font-mono text-xs hidden sm:table-cell">{f.cnpj}</td>
                  <td className="px-4 py-3 text-gray-600 hidden md:table-cell">{f.contato}</td>
                  <td className="px-4 py-3 text-gray-500 text-xs hidden lg:table-cell">{f.email}</td>
                  <td className="px-4 py-3 text-gray-500 hidden md:table-cell">{f.cidade} – {f.uf}</td>
                  <td className="px-4 py-3">
                    {podeEditar && <div className="flex items-center gap-1 justify-end">
                      <button onClick={() => openEdit(f)} className="text-xs text-gray-500 hover:text-gray-800 px-1.5 py-1 hover:bg-gray-100 rounded">Editar</button>
                      <button onClick={() => openDelete(f)} className="text-xs text-red-500 hover:text-red-700 px-1.5 py-1 hover:bg-red-50 rounded">Excluir</button>
                    </div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t border-gray-100">
          <Pagination page={page} total={filtered.length} pageSize={PAGE_SIZE} onPage={setPage} />
        </div>
      </div>

      {(modal === 'new' || modal === 'edit') && (
        <Modal title={modal === 'new' ? 'Novo Fornecedor' : 'Editar Fornecedor'} onClose={() => setModal(null)} size="lg"
          footer={<><Btn variant="ghost" onClick={() => setModal(null)}>Cancelar</Btn><Btn onClick={handleSave}>Salvar</Btn></>}
        >
          {FornForm}
        </Modal>
      )}

      {modal === 'detail' && selected && (
        <Modal title="Fornecedor" onClose={() => setModal(null)} size="md"
          footer={<><Btn variant="ghost" onClick={() => setModal(null)}>Fechar</Btn>{podeEditar && <Btn variant="secondary" onClick={() => openEdit(selected)}>Editar</Btn>}</>}
        >
          <dl className="grid grid-cols-2 gap-4 text-sm">
            {[
              ['Razão Social', selected.nome],
              ['CNPJ', selected.cnpj],
              ['Contato', selected.contato],
              ['E-mail', selected.email],
              ['Telefone', selected.telefone],
              ['Cidade/UF', `${selected.cidade} – ${selected.uf}`],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs text-gray-400 font-medium uppercase tracking-wide">{k}</dt>
                <dd className="text-gray-800 mt-0.5">{v || '—'}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 pt-4 border-t border-gray-100">
            <p className="text-xs text-gray-500">
              {data.itens.filter(i => i.fornecedorId === selected.id).length} itens vinculados a este fornecedor
            </p>
          </div>
        </Modal>
      )}

      {modal === 'delete' && selected && (
        <ConfirmDialog
          title="Excluir Fornecedor"
          message={`Tem certeza que deseja excluir "${selected.nome}"?`}
          onConfirm={handleDelete}
          onCancel={() => setModal(null)}
          danger
        />
      )}
    </PageContainer>
  );
}
