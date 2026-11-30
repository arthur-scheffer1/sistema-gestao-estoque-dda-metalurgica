import { type ReactNode, useEffect } from "react"
import { useApp } from "../context/AppContext"

// ─── Status Badge ────────────────────────────────────────────────
type SituacaoType = "Normal" | "Baixo" | "Crítico"

export function SituacaoBadge({ situacao }: { situacao: SituacaoType }) {
  const map = {
    Normal: "bg-green-50 text-green-700 ring-green-300",
    Baixo: "bg-orange-50 text-orange-700 ring-orange-300",
    Crítico: "bg-red-50 text-red-700 ring-red-300",
  }
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold uppercase tracking-wide ring-1 ${map[situacao]}`}
    >
      {situacao}
    </span>
  )
}

export function TipoBadge({ tipo }: { tipo: "Entrada" | "Saída" }) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold ring-1 ${
        tipo === "Entrada"
          ? "bg-green-50 text-green-700 ring-green-200"
          : "bg-red-50 text-red-700 ring-red-200"
      }`}
    >
      {tipo === "Entrada" ? "↑" : "↓"} {tipo}
    </span>
  )
}

export function PerfilBadge({ perfil }: { perfil: string }) {
  const map: Record<string, string> = {
    Administrador: "bg-orange-50 text-orange-700 ring-orange-300",
    Operador: "bg-gray-200 text-gray-700 ring-gray-400",
    Visualizador: "bg-gray-100 text-gray-600 ring-gray-300",
  }
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold uppercase tracking-wide ring-1 ${map[perfil] ?? "bg-gray-100 text-gray-600 ring-gray-300"}`}
    >
      {perfil}
    </span>
  )
}

export function StatusBadge({ status }: { status: "Ativo" | "Inativo" }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-semibold uppercase tracking-wide ring-1 ${
        status === "Ativo"
          ? "bg-green-50 text-green-700 ring-green-300"
          : "bg-gray-100 text-gray-600 ring-gray-300"
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ring-2 ring-white ${
          status === "Ativo" ? "bg-green-500" : "bg-red-500"
        }`}
      />
      {status}
    </span>
  )
}

export function IndustrialMark({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`flex items-center justify-center bg-accent text-white shadow-sm ${
        compact ? "w-9 h-9 rounded" : "w-16 h-16 rounded-md"
      }`}
    >
      <svg
        aria-hidden="true"
        className={compact ? "w-6 h-6" : "w-10 h-10"}
        viewBox="0 0 48 48"
        fill="none"
      >
        <path
          d="M24 5l4 3 5-1 2 5 5 2-1 5 3 5-3 4 1 6-5 2-2 5-5-1-4 3-4-3-5 1-2-5-5-2 1-6-3-4 3-5-1-5 5-2 2-5 5 1 4-3z"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <circle cx="24" cy="24" r="9" stroke="currentColor" strokeWidth="2.5" />
        <path
          d="M18.5 28V20h5.2c4 0 6.3 1.3 6.3 4s-2.3 4-6.3 4h-5.2z"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  )
}

// ─── Modal ───────────────────────────────────────────────────────
interface ModalProps {
  title: string
  children: ReactNode
  onClose: () => void
  size?: "sm" | "md" | "lg"
  footer?: ReactNode
}

export function Modal({
  title,
  children,
  onClose,
  size = "md",
  footer,
}: ModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [onClose])

  const sizeMap = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl" }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div
        className={`industrial-panel bg-white rounded-md shadow-2xl w-full ${sizeMap[size]} flex flex-col max-h-[90vh]`}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-base font-semibold text-gray-900">{title}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors text-xl leading-none"
          >
            ×
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && (
          <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Confirm Dialog ──────────────────────────────────────────────
interface ConfirmProps {
  title: string
  message: string
  onConfirm: () => void
  onCancel: () => void
  danger?: boolean
}

export function ConfirmDialog({
  title,
  message,
  onConfirm,
  onCancel,
  danger = false,
}: ConfirmProps) {
  return (
    <Modal
      title={title}
      onClose={onCancel}
      size="sm"
      footer={
        <>
          <Btn variant="ghost" onClick={onCancel}>
            Cancelar
          </Btn>
          <Btn variant={danger ? "danger" : "primary"} onClick={onConfirm}>
            Confirmar
          </Btn>
        </>
      }
    >
      <p className="text-sm text-gray-600">{message}</p>
    </Modal>
  )
}

// ─── Button ──────────────────────────────────────────────────────
interface BtnProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger"
  size?: "sm" | "md"
}

export function Btn({
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}: BtnProps) {
  const variants = {
    primary:
      "bg-accent text-white hover:bg-accent-hover active:bg-accent-active focus:ring-orange-300",
    secondary:
      "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 focus:ring-gray-200",
    ghost: "bg-transparent text-gray-600 hover:bg-gray-100 focus:ring-gray-200",
    danger: "bg-red-600 text-white hover:bg-red-700 focus:ring-red-300",
  }
  const sizes = { sm: "px-3 py-1.5 text-xs", md: "px-4 py-2 text-sm" }
  return (
    <button
      className={`inline-flex items-center gap-1.5 font-semibold rounded uppercase tracking-wide transition-colors focus:outline-none focus:ring-2 disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

// ─── Input / Select / Textarea ────────────────────────────────────
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
}

export function Input({ label, error, className = "", ...props }: InputProps) {
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label className="text-xs font-medium text-gray-700">{label}</label>
      )}
      <input
        className={`w-full px-3 py-2 text-sm border rounded bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-200 focus:border-accent transition ${
          error ? "border-red-400" : "border-gray-300"
        } ${className}`}
        {...props}
      />
      {error && <span className="text-xs text-red-500">{error}</span>}
    </div>
  )
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  error?: string
}

export function Select({
  label,
  error,
  className = "",
  children,
  ...props
}: SelectProps) {
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label className="text-xs font-medium text-gray-700">{label}</label>
      )}
      <select
        className={`w-full px-3 py-2 text-sm border rounded bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-200 focus:border-accent transition ${
          error ? "border-red-400" : "border-gray-300"
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <span className="text-xs text-red-500">{error}</span>}
    </div>
  )
}

interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
}

export function Textarea({ label, className = "", ...props }: TextareaProps) {
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label className="text-xs font-medium text-gray-700">{label}</label>
      )}
      <textarea
        rows={3}
        className={`w-full px-3 py-2 text-sm border border-gray-300 rounded bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-200 focus:border-accent transition resize-none ${className}`}
        {...props}
      />
    </div>
  )
}

// ─── Search Bar ──────────────────────────────────────────────────
export function SearchBar({
  value,
  onChange,
  placeholder = "Pesquisar...",
}: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
}) {
  return (
    <div className="relative">
      <svg
        className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
        />
      </svg>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-200 focus:border-accent transition"
      />
    </div>
  )
}

// ─── Toast Container ─────────────────────────────────────────────
export function ToastContainer() {
  const { toasts } = useApp()
  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-center gap-3 px-4 py-3 rounded shadow-lg border-l-4 border-white/40 text-sm font-medium text-white transition-all ${
            t.type === "success" ? "bg-green-700" : "bg-red-700"
          }`}
        >
          <span>{t.type === "success" ? "✓" : "✕"}</span>
          {t.message}
        </div>
      ))}
    </div>
  )
}

// ─── Pagination ──────────────────────────────────────────────────
interface PaginationProps {
  page: number
  total: number
  pageSize: number
  onPage: (p: number) => void
}

export function Pagination({ page, total, pageSize, onPage }: PaginationProps) {
  const totalPages = Math.ceil(total / pageSize)
  if (totalPages <= 1) return null
  return (
    <div className="flex items-center justify-between px-1 mt-4">
      <span className="text-xs text-gray-500">
        {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} de{" "}
        {total} registros
      </span>
      <div className="flex items-center gap-1">
        <button
          onClick={() => onPage(page - 1)}
          disabled={page === 1}
          className="px-2 py-1 text-xs rounded border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          ‹
        </button>
        {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
          const p = i + 1
          return (
            <button
              key={p}
              onClick={() => onPage(p)}
              className={`px-2.5 py-1 text-xs rounded border ${
                p === page
                  ? "bg-accent text-white border-accent"
                  : "border-gray-300 text-gray-600 hover:bg-gray-50"
              }`}
            >
              {p}
            </button>
          )
        })}
        <button
          onClick={() => onPage(page + 1)}
          disabled={page === totalPages}
          className="px-2 py-1 text-xs rounded border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          ›
        </button>
      </div>
    </div>
  )
}

// ─── Empty State ─────────────────────────────────────────────────
export function EmptyState({
  message = "Nenhum resultado encontrado.",
}: {
  message?: string
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-gray-400">
      <div className="text-4xl mb-3">◻</div>
      <p className="text-sm">{message}</p>
    </div>
  )
}

// ─── Page Container ──────────────────────────────────────────────
export function PageContainer({ children }: { children: ReactNode }) {
  return <div className="p-4 sm:p-6 max-w-7xl mx-auto">{children}</div>
}
