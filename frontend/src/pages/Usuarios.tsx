import { useState } from "react"
import { useApp } from "../context/AppContext"
import type { Usuario } from "../types"
import {
  Btn,
  Input,
  Select,
  PerfilBadge,
  StatusBadge,
  SearchBar,
  Modal,
  ConfirmDialog,
  Pagination,
  EmptyState,
  PageContainer,
} from "../components/ui"

type UsuarioForm = Omit<Usuario, "id"> & { senha: string }

const empty: UsuarioForm = {
  senha: "",
  nome: "",
  email: "",
  perfil: "Operador",
  status: "Ativo",
}
const PAGE_SIZE = 8

export function Usuarios() {
  const { data, addUsuario, updateUsuario, deleteUsuario, showToast, mostrarErro } = useApp()
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState<null | "new" | "edit" | "delete">(null)
  const [selected, setSelected] = useState<Usuario | null>(null)
  const [form, setForm] = useState<UsuarioForm>(empty)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const filtered = data.usuarios.filter((u) => {
    const q = search.toLowerCase()
    return (
      !q ||
      u.nome.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.perfil.toLowerCase().includes(q)
    )
  })

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const openNew = () => {
    setForm(empty)
    setErrors({})
    setModal("new")
  }
  const openEdit = (u: Usuario) => {
    setForm({ ...u, senha: "" })
    setSelected(u)
    setErrors({})
    setModal("edit")
  }
  const openDelete = (u: Usuario) => {
    setSelected(u)
    setModal("delete")
  }

  const validate = () => {
    const e: Record<string, string> = {}
    if (!form.nome.trim()) e.nome = "Nome obrigatório"
    if (!form.email.trim()) e.email = "E-mail obrigatório"
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = "E-mail inválido"
    if (modal === "new" && !form.senha) e.senha = "Senha obrigatória"
    else if (form.senha && form.senha.length < 8) e.senha = "A senha deve ter pelo menos 8 caracteres"
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSave = async () => {
    if (!validate()) return
    try {
      if (modal === "new") {
        await addUsuario(form)
        showToast("success", "Usuário cadastrado!")
      } else if (modal === "edit" && selected) {
        await updateUsuario({ ...form, id: selected.id })
        showToast("success", "Usuário atualizado!")
      }
      setModal(null)
    } catch (e) {
      mostrarErro(e, setErrors)
    }
  }

  // RN04/RN05: com histórico → inativa; não pode excluir a si mesmo nem o último admin (backend decide).
  const handleDelete = async () => {
    try {
      if (selected) showToast("success", await deleteUsuario(selected.id))
    } catch (e) {
      mostrarErro(e)
    }
    setModal(null)
  }

  const initials = (nome: string) =>
    nome
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase()
  const avatarColors = [
    "bg-accent",
    "bg-industrial-line",
    "bg-gray-600",
    "bg-orange-700",
    "bg-gray-700",
  ]
  const avatarColor = (id: string) =>
    avatarColors[id.charCodeAt(id.length - 1) % avatarColors.length]

  const UserForm = (
    <div className="grid grid-cols-2 gap-4">
      <div className="col-span-2">
        <Input
          label="Nome completo *"
          value={form.nome}
          onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))}
          error={errors.nome}
        />
      </div>
      <div className="col-span-2">
        <Input
          label="E-mail / Usuário *"
          type="email"
          value={form.email}
          onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          error={errors.email}
        />
      </div>
      <div className="col-span-2">
        <Input
          label={modal === "new" ? "Senha *" : "Nova senha (deixe em branco para manter a atual)"}
          type="password"
          autoComplete="new-password"
          value={form.senha}
          onChange={(e) => setForm((f) => ({ ...f, senha: e.target.value }))}
          error={errors.senha}
          placeholder="Mínimo de 8 caracteres"
        />
      </div>
      <Select
        label="Perfil de acesso"
        value={form.perfil}
        onChange={(e) =>
          setForm((f) => ({
            ...f,
            perfil: e.target.value as Usuario["perfil"],
          }))
        }
      >
        <option value="Administrador">Administrador</option>
        <option value="Operador">Operador</option>
        <option value="Visualizador">Visualizador</option>
      </Select>
      <Select
        label="Status"
        value={form.status}
        onChange={(e) =>
          setForm((f) => ({
            ...f,
            status: e.target.value as Usuario["status"],
          }))
        }
      >
        <option value="Ativo">Ativo</option>
        <option value="Inativo">Inativo</option>
      </Select>
      <div className="col-span-2 bg-gray-50 border-l-4 border-accent rounded p-3 text-xs text-gray-500 space-y-1">
        <p className="font-medium text-gray-700">Permissões por perfil:</p>
        <p>
          <strong>Administrador</strong> — acesso total ao sistema
        </p>
        <p>
          <strong>Operador</strong> — registra movimentações e consulta estoque
        </p>
        <p>
          <strong>Visualizador</strong> — apenas consultas, sem alterações
        </p>
      </div>
    </div>
  )

  return (
    <PageContainer>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Usuários</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {data.usuarios.filter((u) => u.status === "Ativo").length} usuários
            ativos
          </p>
        </div>
        <Btn onClick={openNew}>+ Novo Usuário</Btn>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-4 mb-4">
        <SearchBar
          value={search}
          onChange={(v) => {
            setSearch(v)
            setPage(1)
          }}
          placeholder="Nome, e-mail ou perfil..."
        />
      </div>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Usuário
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide hidden sm:table-cell">
                  E-mail
                </th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Perfil
                </th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Status
                </th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <EmptyState />
                  </td>
                </tr>
              ) : (
                paged.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-8 h-8 ${avatarColor(u.id)} rounded flex items-center justify-center text-white text-xs font-bold shrink-0`}
                        >
                          {initials(u.nome)}
                        </div>
                        <p className="font-medium text-gray-800">{u.nome}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs font-mono hidden sm:table-cell">
                      {u.email}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <PerfilBadge perfil={u.perfil} />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <StatusBadge status={u.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 justify-end">
                        <button
                          onClick={() => openEdit(u)}
                          className="text-xs font-semibold text-accent hover:text-accent-hover px-1.5 py-1 hover:bg-orange-50 rounded"
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => openDelete(u)}
                          className="text-xs font-semibold text-red-600 hover:text-red-800 px-1.5 py-1 hover:bg-red-50 rounded"
                        >
                          Excluir
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t border-gray-100">
          <Pagination
            page={page}
            total={filtered.length}
            pageSize={PAGE_SIZE}
            onPage={setPage}
          />
        </div>
      </div>

      {(modal === "new" || modal === "edit") && (
        <Modal
          title={modal === "new" ? "Novo Usuário" : "Editar Usuário"}
          onClose={() => setModal(null)}
          size="md"
          footer={
            <>
              <Btn variant="ghost" onClick={() => setModal(null)}>
                Cancelar
              </Btn>
              <Btn onClick={handleSave}>Salvar</Btn>
            </>
          }
        >
          {UserForm}
        </Modal>
      )}

      {modal === "delete" && selected && (
        <ConfirmDialog
          title="Excluir Usuário"
          message={`Tem certeza que deseja excluir o usuário "${selected.nome}"?`}
          onConfirm={handleDelete}
          onCancel={() => setModal(null)}
          danger
        />
      )}
    </PageContainer>
  )
}
