import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { getHomePath } from '@/lib/homePath'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from '@/lib/toast'

export default function Login() {
  const { login, token, user } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (token) navigate(getHomePath(user), { replace: true })
  }, [token, user, navigate])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setIsLoading(true)
    try {
      const nextUser = await login({ email, password })
      navigate(getHomePath(nextUser), { replace: true })
    } catch {
      toast.error('E-mail ou senha inválidos.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F15924] px-4 py-10">
      <div className="w-full max-w-[420px] rounded-2xl border border-[#F3E4D4] bg-white px-8 py-10 shadow-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <img src="/brand/logo.png?v=2" alt="Apptizer" className="h-24 w-auto" />
          <p className="mt-3 text-sm font-medium text-[#252525]">E ponto.</p>
          <p className="mt-1 text-xs text-zinc-500">Tecnologia para food service.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-zinc-700">
              E-mail
            </Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              placeholder="voce@restaurante.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 border-zinc-200 bg-white text-zinc-900 placeholder:text-zinc-400 focus-visible:border-[#E94B3C] focus-visible:ring-[#E94B3C]/20"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-zinc-700">
              Senha
            </Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 border-zinc-200 bg-white pr-10 text-zinc-900 placeholder:text-zinc-400 focus-visible:border-[#E94B3C] focus-visible:ring-[#E94B3C]/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                tabIndex={-1}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 transition-colors hover:text-zinc-600"
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            disabled={isLoading}
            className="h-11 w-full bg-[#E94B3C] text-white hover:bg-[#D03F32] focus-visible:ring-[#E94B3C]"
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                Entrando...
              </span>
            ) : (
              'Entrar'
            )}
          </Button>
        </form>
      </div>

      <p className="mt-6 text-xs text-[#FFF6EC]">
        © {new Date().getFullYear()} Apptizer. Todos os direitos reservados.
      </p>
    </div>
  )
}
