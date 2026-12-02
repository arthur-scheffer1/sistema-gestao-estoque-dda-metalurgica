import { useState } from 'react';
import { useApp } from '../context/AppContext';
import type { Fornecedor } from '../types';
import { Btn, Input, SearchBar, Modal, ConfirmDialog, Pagination, EmptyState, PageContainer } from '../components/ui';
import {
  CNPJ_MAX, CONTATO_MAX, MSG, TELEFONE_MAX, cnpjValido, erroContato, formatarTelefone, mascaraCnpj, mascaraTelefone,
  normalizarContato, telefoneValido, whatsappUrl,
} from '../utils/fornecedor';

const empty: Omit<Fornecedor, 'id'> = { nome: '', cnpj: '', contato: '', email: '', telefone: '', cidade: '', uf: '' };
const PAGE_SIZE = 8;

function WhatsAppIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91A9.85 9.85 0 0 0 12.04 2Zm0 18.15h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.23 8.23 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24a8.2 8.2 0 0 1 8.24 8.25c0 4.54-3.7 8.23-8.24 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.38.11-.51.11-.11.25-.29.37-.43.13-.15.17-.25.25-.42.08-.17.04-.31-.02-.43-.06-.13-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48a.92.92 0 0 0-.66.31c-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.28Z" />
    </svg>
  );
}

export function Fornecedores() {
  const { data, addFornecedor, updateFornecedor, deleteFornecedor, showToast, mostrarErro, pode } = useApp();
  const podeEditar = pode('fornecedor:editar');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState<null | 'new' | 'edit' | 'detail' | 'delete'>(null);
  const [selected, setSelected] = useState<Fornecedor | null>(null);
  const [form, setForm] = useState<Omit<Fornecedor, 'id'>>(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [salvando, setSalvando] = useState(false);

  const filtered = data.fornecedores.filter(f => {
    const q = search.toLowerCase();
    return !q || f.nome.toLowerCase().includes(q) || f.cnpj.toLowerCase().includes(q) || f.cidade.toLowerCase().includes(q) || f.contato.toLowerCase().includes(q);
  });

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openNew = () => { setForm(empty); setSelected(null); setErrors({}); setModal('new'); };
  // Registros antigos fora do padrão são exibidos como estão (não são reformatados nem invalidados).
  const openEdit = (f: Fornecedor) => {
    setForm({ ...f, telefone: formatarTelefone(f.telefone) });
    setSelected(f); setErrors({}); setModal('edit');
  };
  const openDetail = (f: Fornecedor) => { setSelected(f); setModal('detail'); };
  const openDelete = (f: Fornecedor) => { setSelected(f); setModal('delete'); };

  // Na edição, valores antigos que não foram alterados são mantidos (o backend aplica a mesma regra).
  const naoAlterado = (campo: 'cnpj' | 'telefone' | 'contato') =>
    modal === 'edit' && !!selected && form[campo] === (campo === 'telefone' ? formatarTelefone(selected.telefone) : selected[campo]);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.nome.trim()) e.nome = 'Nome obrigatório';
    if (!form.cnpj.trim()) e.cnpj = 'CNPJ obrigatório';
    else if (!cnpjValido(form.cnpj) && !naoAlterado('cnpj')) e.cnpj = MSG.cnpj;
    if (form.telefone.trim() && !telefoneValido(form.telefone) && !naoAlterado('telefone')) e.telefone = MSG.telefone;
    const erroCont = naoAlterado('contato') ? undefined : erroContato(form.contato);
    if (erroCont) e.contato = erroCont;
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async () => {
    if (!validate() || salvando) return;
    const corpo = {
      ...form,
      cnpj: form.cnpj.trim(),
      contato: naoAlterado('contato') ? form.contato : normalizarContato(form.contato),
      telefone: naoAlterado('telefone') ? selected!.telefone : form.telefone.trim(),
    };
    setSalvando(true);
    try {
      if (modal === 'new') { await addFornecedor(corpo); showToast('success', 'Fornecedor cadastrado!'); }
      else if (modal === 'edit' && selected) { await updateFornecedor({ ...corpo, id: selected.id }); showToast('success', 'Fornecedor atualizado!'); }
      setModal(null);
    } catch (e) {
      mostrarErro(e, setErrors);
    } finally {
      setSalvando(false);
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

  const mascarar = (key: keyof Omit<Fornecedor, 'id'>, v: string) =>
    key === 'cnpj' ? mascaraCnpj(v) : key === 'telefone' ? mascaraTelefone(v) : v;

  const field = (key: keyof Omit<Fornecedor, 'id'>) => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const v = e.target.value;
      setForm(f => ({ ...f, [key]: mascarar(key, v) }));
      if (errors[key]) setErrors(er => ({ ...er, [key]: '' }));
    },
  });

  const FornForm = (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div className="sm:col-span-2">
        <Input label="Razão Social / Nome *" maxLength={150} {...field('nome')} error={errors.nome} placeholder="Nome do fornecedor" />
      </div>
      <Input label="CNPJ *" maxLength={CNPJ_MAX} autoComplete="off" {...field('cnpj')} error={errors.cnpj} placeholder="00.000.000/0000-00" />
      <Input label="Contato (responsável)" maxLength={CONTATO_MAX} {...field('contato')} error={errors.contato} placeholder="Nome da pessoa de contato" />
      <Input label="E-mail" type="email" maxLength={150} {...field('email')} error={errors.email} placeholder="email@fornecedor.com.br" />
      <Input label="Telefone" type="tel" inputMode="tel" maxLength={TELEFONE_MAX} {...field('telefone')} error={errors.telefone} placeholder="(00) 00000-0000" />
      <Input label="Cidade" maxLength={100} {...field('cidade')} error={errors.cidade} placeholder="São Paulo" />
      <Input label="UF" {...field('uf')} error={errors.uf} placeholder="SP" maxLength={2} />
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
              ) : paged.map(f => {
                const wa = whatsappUrl(f.telefone);
                return (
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
                      <div className="flex items-center gap-1 justify-end">
                        {wa && (
                          <a href={wa} target="_blank" rel="noopener noreferrer"
                            title={`Abrir conversa no WhatsApp com ${formatarTelefone(f.telefone)} (nova aba)`}
                            aria-label={`Conversar no WhatsApp com ${f.nome}`}
                            className="inline-flex items-center gap-1 text-xs text-green-700 hover:text-green-800 px-1.5 py-1 hover:bg-green-50 rounded">
                            <WhatsAppIcon className="w-4 h-4 text-green-600" />
                            <span className="hidden xl:inline">WhatsApp</span>
                          </a>
                        )}
                        {podeEditar && (
                          <>
                            <button onClick={() => openEdit(f)} className="text-xs text-gray-500 hover:text-gray-800 px-1.5 py-1 hover:bg-gray-100 rounded">Editar</button>
                            <button onClick={() => openDelete(f)} className="text-xs text-red-500 hover:text-red-700 px-1.5 py-1 hover:bg-red-50 rounded">Excluir</button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t border-gray-100">
          <Pagination page={page} total={filtered.length} pageSize={PAGE_SIZE} onPage={setPage} />
        </div>
      </div>

      {(modal === 'new' || modal === 'edit') && (
        <Modal title={modal === 'new' ? 'Novo Fornecedor' : 'Editar Fornecedor'} onClose={() => setModal(null)} size="lg"
          footer={<><Btn variant="ghost" onClick={() => setModal(null)}>Cancelar</Btn><Btn onClick={handleSave} disabled={salvando}>Salvar</Btn></>}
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
              ['Telefone', formatarTelefone(selected.telefone)],
              ['Cidade/UF', `${selected.cidade} – ${selected.uf}`],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs text-gray-400 font-medium uppercase tracking-wide">{k}</dt>
                <dd className="text-gray-800 mt-0.5">{v || '—'}</dd>
              </div>
            ))}
          </dl>
          {whatsappUrl(selected.telefone) && (
            <a href={whatsappUrl(selected.telefone)!} target="_blank" rel="noopener noreferrer"
              title="Abrir conversa no WhatsApp (nova aba)"
              className="mt-4 inline-flex items-center gap-2 text-sm text-green-700 border border-green-200 bg-green-50 hover:bg-green-100 rounded px-3 py-1.5">
              <WhatsAppIcon className="w-4 h-4 text-green-600" /> Conversar no WhatsApp
            </a>
          )}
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
