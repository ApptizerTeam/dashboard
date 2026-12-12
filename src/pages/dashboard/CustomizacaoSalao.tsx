import { useEffect, useRef, useState } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useSalonEdit } from '@/contexts/SalonEditContext'
import { getApiErrorMessage } from '@/lib/api-error'
import { toast } from '@/lib/toast'
import {
  getSalonTabletSettings,
  updateSalonTabletSettings,
  type SalonTabletSettings,
} from '@/services/salonTabletSettings'

type Draft = Pick<
  SalonTabletSettings,
  'welcome_message' | 'auto_return_seconds' | 'idle_lock_seconds'
> & {
  owner_pin_configured: boolean
  owner_pin: string
  clear_owner_pin: boolean
}

export default function CustomizacaoSalao() {
  const { setDirty, registerSaveHandler } = useSalonEdit()
  const [loading, setLoading] = useState(true)
  const [saved, setSaved] = useState<Draft | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const draftRef = useRef(draft)
  draftRef.current = draft

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setLoading(true)
      try {
        const settings = await getSalonTabletSettings()
        if (cancelled) return
        const slice: Draft = {
          welcome_message: settings.welcome_message ?? null,
          auto_return_seconds: settings.auto_return_seconds ?? 20,
          idle_lock_seconds: settings.idle_lock_seconds ?? 0,
          owner_pin_configured: Boolean(settings.owner_pin_configured),
          owner_pin: '',
          clear_owner_pin: false,
        }
        setSaved(slice)
        setDraft(slice)
      } catch (error) {
        if (!cancelled) {
          toast.error(
            getApiErrorMessage(error, 'Não foi possível carregar a customização.')
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!saved || !draft) {
      setDirty(false)
      return
    }
    setDirty(JSON.stringify(saved) !== JSON.stringify(draft))
  }, [saved, draft, setDirty])

  useEffect(() => {
    registerSaveHandler(async () => {
      const current = draftRef.current
      if (!current) return
      try {
        const pin = current.owner_pin.trim()
        const patch: Parameters<typeof updateSalonTabletSettings>[0] = {
          welcome_message: current.welcome_message?.trim() || null,
          auto_return_seconds: current.auto_return_seconds,
          idle_lock_seconds: current.idle_lock_seconds,
        }
        if (current.clear_owner_pin) {
          patch.owner_pin = null
        } else if (/^\d{4,12}$/.test(pin)) {
          patch.owner_pin = pin
        } else if (pin) {
          throw new Error('A senha do dono deve ter entre 4 e 12 dígitos.')
        }
        const next = await updateSalonTabletSettings(patch)
        const slice: Draft = {
          welcome_message: next.welcome_message ?? null,
          auto_return_seconds: next.auto_return_seconds,
          idle_lock_seconds: next.idle_lock_seconds,
          owner_pin_configured: Boolean(next.owner_pin_configured),
          owner_pin: '',
          clear_owner_pin: false,
        }
        setSaved(slice)
        setDraft(slice)
        toast.success('Customização salva.')
      } catch (error) {
        toast.error(getApiErrorMessage(error, 'Não foi possível salvar.'))
        throw error
      }
    })
    return () => registerSaveHandler(null)
  }, [registerSaveHandler])

  useEffect(() => {
    return () => setDirty(false)
  }, [setDirty])

  if (loading || !draft) {
    return (
      <div className="rounded-lg border border-zinc-200 bg-white px-6 py-16 text-center text-sm text-zinc-400">
        Carregando…
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-zinc-900">
          Customização
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          Mensagens, senha do dono e tempos do tablet no salão. Visual (tema,
          cores, logo) fica em Design.
        </p>
      </div>

      <section className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
        <div className="space-y-2">
          <Label htmlFor="owner_pin">Senha do dono (trocar mesa no tablet)</Label>
          <Input
            id="owner_pin"
            type="password"
            inputMode="numeric"
            autoComplete="new-password"
            value={draft.owner_pin}
            maxLength={12}
            placeholder={
              draft.owner_pin_configured
                ? '•••• (deixe em branco para manter)'
                : 'Ex.: 1234'
            }
            disabled={draft.clear_owner_pin}
            onChange={(e) =>
              setDraft((prev) =>
                prev
                  ? {
                      ...prev,
                      owner_pin: e.target.value.replace(/\D/g, '').slice(0, 12),
                      clear_owner_pin: false,
                    }
                  : prev
              )
            }
          />
          <p className="text-xs text-zinc-400">
            Só o dono com essa senha altera o número da mesa no tablet. Use 4 a
            12 dígitos.
            {draft.owner_pin_configured
              ? ' Status atual: senha já configurada.'
              : ' Status atual: ainda sem senha.'}
          </p>
          {draft.owner_pin_configured ? (
            <label className="flex items-center gap-2 text-sm text-zinc-600">
              <input
                type="checkbox"
                checked={draft.clear_owner_pin}
                onChange={(e) =>
                  setDraft((prev) =>
                    prev
                      ? {
                          ...prev,
                          clear_owner_pin: e.target.checked,
                          owner_pin: e.target.checked ? '' : prev.owner_pin,
                        }
                      : prev
                  )
                }
              />
              Remover senha do dono
            </label>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="welcome_message">Mensagem de boas-vindas</Label>
          <Input
            id="welcome_message"
            value={draft.welcome_message ?? ''}
            maxLength={280}
            placeholder="Ex.: Bem-vindo! Peça pelo tablet e chame o garçom quando precisar."
            onChange={(e) =>
              setDraft((prev) =>
                prev
                  ? {
                      ...prev,
                      welcome_message: e.target.value,
                    }
                  : prev
              )
            }
          />
          <p className="text-xs text-zinc-400">
            Aparece no início da sessão no tablet. Deixe em branco para ocultar.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="auto_return_seconds">
              Voltar ao cardápio após pedido (segundos)
            </Label>
            <Input
              id="auto_return_seconds"
              type="number"
              min={0}
              max={300}
              value={draft.auto_return_seconds}
              onChange={(e) =>
                setDraft((prev) =>
                  prev
                    ? {
                        ...prev,
                        auto_return_seconds: Math.max(
                          0,
                          Math.min(300, Number(e.target.value) || 0)
                        ),
                      }
                    : prev
                )
              }
            />
            <p className="text-xs text-zinc-400">
              0 desliga o retorno automático na tela de pedido enviado.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="idle_lock_seconds">
              Bloquear por inatividade (segundos)
            </Label>
            <Input
              id="idle_lock_seconds"
              type="number"
              min={0}
              max={3600}
              value={draft.idle_lock_seconds}
              onChange={(e) =>
                setDraft((prev) =>
                  prev
                    ? {
                        ...prev,
                        idle_lock_seconds: Math.max(
                          0,
                          Math.min(3600, Number(e.target.value) || 0)
                        ),
                      }
                    : prev
                )
              }
            />
            <p className="text-xs text-zinc-400">
              0 desliga. Exige desbloqueio do garçom (mesmo fluxo do travar após
              fechar conta).
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
