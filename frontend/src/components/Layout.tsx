import { useState } from "react"
import { useApp } from "../context/AppContext"
import type { Page } from "../types"
import { IndustrialMark } from "./ui"

type IconName = "dashboard" | "box" | "transfer" | "alert" | "supplier" | "users" | "report" | "menu" | "logout"

const paths: Record<IconName, React.ReactNode> = {
  dashboard: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </>
  ),
  box: (
    <>
      <path d="M21 8l-9-5-9 5 9 5 9-5z" />
      <path d="M3 8v8l9 5 9-5V8M12 13v8" />
    </>
  ),
  transfer: (
    <>
      <path d="M7 7h11l-3-3M17 17H6l3 3" />
      <path d="M18 7l-3 3M6 17l3-3" />
    </>
  ),
  alert: (
    <>
      <path d="M10.3 3.7L2.6 17a2 2 0 001.7 3h15.4a2 2 0 001.7-3L13.7 3.7a2 2 0 00-3.4 0z" />
      <path d="M12 9v4M12 17h.01" />
    </>
  ),
  supplier: (
    <>
      <path d="M3 21V7l9-4 9 4v14" />
      <path d="M3 11h18M8 21v-5h8v5" />
    </>
  ),
  users: (
    <>
      <path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM22 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
    </>
  ),
  report: (
    <>
      <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
    </>
  ),
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  logout: (
    <>
      <path d="M10 17l5-5-5-5M15 12H3M21 19V5a2 2 0 00-2-2h-6" />
    </>
  ),
}

function Icon({
  name,
  className = "w-5 h-5",
}: {
  name: IconName
  className?: string
}) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
    >
      {paths[name]}
    </svg>
  )
}

const navItems: { label: string; page: Page; icon: IconName }[] = [
  { label: "Dashboard", page: "dashboard", icon: "dashboard" },
  { label: "Estoque", page: "estoque", icon: "box" },
  { label: "Movimentações", page: "movimentacoes", icon: "transfer" },
  { label: "Alertas", page: "alertas", icon: "alert" },
  { label: "Fornecedores", page: "fornecedores", icon: "supplier" },
  { label: "Usuários", page: "usuarios", icon: "users" },
  { label: "Relatórios", page: "relatorios", icon: "report" },
]

const pageLabels: Partial<Record<Page, string>> = {
  dashboard: "Dashboard",
  estoque: "Estoque",
  "item-form": "Novo Item",
  "item-detail": "Detalhes do Item",
  movimentacoes: "Movimentações",
  "nova-movimentacao": "Nova Movimentação",
  historico: "Histórico de Movimentações",
  alertas: "Alertas de Estoque",
  fornecedores: "Fornecedores",
  "fornecedor-form": "Fornecedor",
  usuarios: "Usuários",
  "usuario-form": "Usuário",
  relatorios: "Relatórios",
}

function getParentNav(page: Page): Page | null {
  const map: Partial<Record<Page, Page>> = {
    "item-form": "estoque",
    "item-detail": "estoque",
    "nova-movimentacao": "movimentacoes",
    historico: "movimentacoes",
    "fornecedor-form": "fornecedores",
    "usuario-form": "usuarios",
  }
  return map[page] ?? null
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { nav, navigate, resumoAlertas, usuario, logout, pode } = useApp()
  const iniciais = (usuario?.nome ?? "")
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()
  const itensMenu = navItems.filter(
    (item) => item.page !== "usuarios" || pode("usuario:gerenciar"),
  )
  const [sidebarOpen, setSidebarOpen] = useState(false)
  // RN03: Crítico + Em atenção, contados no backend (independe da paginação).
  const alertCount = resumoAlertas.total
  const parent = getParentNav(nav.page)
  const activeBase = parent ?? nav.page

  return (
    <div className="flex h-screen overflow-hidden bg-industrial-steel">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-30 flex flex-col w-64 bg-industrial-dark text-white border-r border-industrial-line transition-transform duration-200 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex items-center gap-3 px-5 h-20 border-b border-industrial-line">
          <IndustrialMark compact />
          <div>
            <div className="text-sm font-bold tracking-wide leading-tight">
              DDA METALÚRGICA
            </div>
            <div className="text-xs text-gray-400 leading-tight mt-1">
              CONTROLE DE ESTOQUE
            </div>
          </div>
        </div>

        <div className="px-5 pt-5 pb-2 text-[10px] font-semibold tracking-[0.16em] text-gray-500 uppercase">
          Operações
        </div>
        <nav className="flex-1 py-1 overflow-y-auto">
          {itensMenu.map((item) => {
            const isActive = activeBase === item.page
            return (
              <button
                key={item.page}
                onClick={() => {
                  navigate(item.page)
                  setSidebarOpen(false)
                }}
                className={`w-full flex items-center gap-3 px-5 py-3 text-sm font-medium transition-colors relative ${
                  isActive
                    ? "bg-accent/15 text-white"
                    : "text-gray-400 hover:bg-industrial-surface hover:text-white"
                }`}
              >
                {isActive && (
                  <span className="absolute left-0 inset-y-0 w-1 bg-accent" />
                )}
                <Icon
                  name={item.icon}
                  className={`w-5 h-5 ${isActive ? "text-accent" : ""}`}
                />
                <span>{item.label}</span>
                {item.page === "alertas" && alertCount > 0 && (
                  <span className="ml-auto flex items-center justify-center bg-accent text-white text-[10px] font-bold min-w-5 h-5 px-1 rounded-full">
                    {alertCount}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="m-3 mt-0 bg-industrial-surface border border-industrial-line rounded">
          <div className="flex items-center gap-3 p-3 border-b border-industrial-line">
            <div className="w-8 h-8 bg-accent rounded flex items-center justify-center text-xs font-bold">
              {iniciais}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold truncate">
                {usuario?.nome}
              </div>
              <div className="text-[10px] text-gray-400 uppercase tracking-wide">
                {usuario?.perfil}
              </div>
            </div>
          </div>
          <button
            onClick={() => logout()}
            className="w-full flex items-center gap-2 px-3 py-2.5 text-left text-xs text-gray-400 hover:text-white transition-colors"
          >
            <Icon name="logout" className="w-4 h-4" />
            Sair do sistema
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="flex items-center gap-4 px-4 sm:px-6 h-16 bg-white border-b border-gray-300 shrink-0">
          <button
            className="lg:hidden text-gray-600 hover:text-accent"
            onClick={() => setSidebarOpen(true)}
            aria-label="Abrir menu"
          >
            <Icon name="menu" />
          </button>

          <nav className="flex items-center gap-2 text-sm">
            <span className="w-2 h-2 bg-accent rounded-sm" />
            {parent && (
              <>
                <button
                  onClick={() => navigate(parent)}
                  className="text-accent hover:text-accent-hover font-medium"
                >
                  {pageLabels[parent]}
                </button>
                <span className="text-gray-400">/</span>
              </>
            )}
            <span className="text-gray-800 font-semibold">
              {pageLabels[nav.page]}
            </span>
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <div className="font-mono text-[10px] text-gray-500 hidden sm:block uppercase tracking-wide">
              {new Date().toLocaleDateString("pt-BR", {
                timeZone: "America/Sao_Paulo",
                weekday: "short",
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </div>
            {alertCount > 0 && (
              <button
                onClick={() => navigate("alertas")}
                className="flex items-center gap-2 bg-red-50 text-red-700 border border-red-300 text-xs font-semibold px-3 py-1.5 rounded hover:bg-red-100 transition-colors"
              >
                <span className="w-1.5 h-1.5 bg-red-600 rounded-full" />
                {alertCount} {alertCount === 1 ? "alerta" : "alertas"}
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  )
}
