import { useState } from "react"
import { useApp } from "../context/AppContext"
import { Btn, Input, IndustrialMark } from "../components/ui"

export function Login() {
  const { navigate } = useApp()
  const [email, setEmail] = useState("admin@ddametalurgica.com.br")
  const [senha, setSenha] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    if (!email.trim() || !senha.trim()) {
      setError("Preencha usuário e senha.")
      return
    }
    setLoading(true)
    setTimeout(() => {
      setLoading(false)
      if (senha === "1234" || senha.length > 0) {
        navigate("dashboard")
      } else {
        setError("Usuário ou senha inválidos.")
      }
    }, 600)
  }

  return (
    <div className="industrial-grid min-h-screen flex items-center justify-center p-4">
      <div className="relative w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <IndustrialMark />
          </div>
          <h1 className="text-xl font-bold tracking-wide text-white uppercase">
            DDA Metalúrgica
          </h1>
          <p className="text-gray-400 text-xs uppercase tracking-[0.16em] mt-2">
            Sistema de Gestão de Estoque
          </p>
        </div>

        <div className="industrial-panel bg-white rounded-md border border-gray-200 shadow-2xl p-8">
          <div className="mb-6">
            <p className="text-[10px] font-bold text-accent uppercase tracking-[0.16em]">
              Acesso seguro
            </p>
            <h2 className="text-lg font-bold text-gray-900 mt-1">
              Identificação do operador
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Input
              label="Usuário ou E-mail"
              type="text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com.br"
              autoComplete="username"
            />
            <Input
              label="Senha"
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
            />

            {error && (
              <div className="bg-red-50 border border-red-200 rounded px-3 py-2 text-sm text-red-600">
                {error}
              </div>
            )}

            <Btn
              type="submit"
              className="w-full justify-center mt-1"
              disabled={loading}
            >
              {loading ? "Autenticando..." : "Entrar no sistema"}
            </Btn>
          </form>

          <p className="text-xs text-gray-400 mt-5 text-center">
            Use qualquer senha para acessar o protótipo
          </p>
        </div>

        <p className="text-center font-mono text-[10px] text-gray-500 mt-6">
          v1.0.0 — DDA Metalúrgica | Sistema de Gestão
        </p>
      </div>
    </div>
  )
}
