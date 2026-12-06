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
>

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
        const next = await updateSalonTabletSettings({
          welcome_message: current.welcome_message?.trim() || null,
          auto_return_seconds: current.auto_return_seconds,
          idle_lock_seconds: current.idle_lock_seconds,
        })
        const slice: Draft = {
          welcome_message: next.welcome_message ?? null,
          auto_return_seconds: next.auto_return_seconds,
          idle_lock_seconds: next.idle_lock_seconds,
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
          Mensagens e tempos do tablet no salão. Visual (tema, cores, logo)
          fica em Design.
        </p>
      </div>

      <section className="space-y-4 rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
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
