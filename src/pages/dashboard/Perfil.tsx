import { useEffect, useRef, useState } from 'react'
import { ImagePlus } from 'lucide-react'
import { toast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'
import { ImageError, prepareImageUpload } from '@/lib/image'
import {
  changeMyPassword,
  getMyProfile,
  updateMyProfile,
  uploadMyAvatar,
  type MyProfile,
} from '@/services/profile'

function formatPhone(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 11)
  if (digits.length === 0) return ''
  if (digits.length < 3) return `(${digits}`
  if (digits.length < 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
  if (digits.length < 11) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
}

async function assertPhotoSize(file: File) {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new ImageError('Não foi possível ler esta imagem.')
  })
  const ok = bitmap.width >= 300 && bitmap.height >= 190
  bitmap.close()
  if (!ok) {
    throw new ImageError('A foto precisa ter pelo menos 300 px de largura e 190 px de altura.')
  }
}

export default function Perfil() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [profile, setProfile] = useState<MyProfile | null>(null)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const data = await getMyProfile()
        if (cancelled) return
        setProfile(data)
        setName(data.full_name)
        setPhone(formatPhone(data.phone ?? ''))
        setAvatarUrl(data.avatar_url)
      } catch (error) {
        toast.error(getApiErrorMessage(error, 'Não foi possível carregar o perfil.'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [])

  async function handlePhoto(file: File | undefined) {
    if (!file) return
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      toast.error('Use uma imagem PNG ou JPG.')
      return
    }
    setUploading(true)
    try {
      await assertPhotoSize(file)
      const image = await prepareImageUpload(file)
      const next = await uploadMyAvatar(image)
      setProfile(next)
      setAvatarUrl(next.avatar_url)
      toast.success('Foto atualizada.')
    } catch (error) {
      toast.error(
        error instanceof ImageError
          ? error.message
          : getApiErrorMessage(error, 'Não foi possível enviar a foto.')
      )
    } finally {
      setUploading(false)
    }
  }

  async function handleSave() {
    setSaving(true)
    try {
      const next = await updateMyProfile({ full_name: name, phone })
      setProfile(next)
      setName(next.full_name)
      setPhone(formatPhone(next.phone ?? ''))
      window.dispatchEvent(
        new CustomEvent('profile-updated', { detail: { name: next.full_name } })
      )
      toast.success('Perfil salvo.')
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível salvar o perfil.'))
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="rounded-lg border border-zinc-200 bg-white px-6 py-16 text-center text-sm text-zinc-500">
        Carregando perfil...
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Perfil</h1>
        <p className="mt-2 text-sm font-medium text-indigo-600">Editar Perfil</p>
      </div>

      <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold tracking-wide text-zinc-500">DADOS PESSOAIS</p>
        <div className="mt-4 grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <label
            className="flex min-h-64 cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-zinc-300 bg-zinc-50 px-4 py-6 text-center"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault()
              void handlePhoto(event.dataTransfer.files[0])
            }}
          >
            <p className="text-sm font-semibold text-zinc-800">Foto de Perfil</p>
            <p className="mt-1 text-xs text-zinc-500">
              Formato PNG ou JPG
              <br />
              Resolução mínima 300 px × 190 px
            </p>
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt="Foto de perfil"
                className="mt-4 h-24 w-24 rounded-full object-cover"
              />
            ) : (
              <span className="mt-4 flex h-12 w-12 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-400">
                <ImagePlus size={18} />
              </span>
            )}
            <button
              type="button"
              disabled={uploading}
              className="mt-4 cursor-pointer rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm text-zinc-700 hover:bg-zinc-50 disabled:opacity-60"
            >
              {uploading ? 'Enviando...' : 'Escolher foto'}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg"
              className="hidden"
              onChange={(event) => {
                void handlePhoto(event.target.files?.[0])
                event.target.value = ''
              }}
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nome" required>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="h-10 w-full rounded-md border border-zinc-300 px-3 text-sm outline-none focus:border-indigo-500"
              />
            </Field>
            <Field label="Telefone" required>
              <div className="flex h-10 overflow-hidden rounded-md border border-zinc-300 focus-within:border-indigo-500">
                <span className="flex items-center gap-1 border-r border-zinc-200 bg-zinc-50 px-2 text-sm text-zinc-600">
                  <span aria-hidden>🇧🇷</span>
                  +55
                </span>
                <input
                  value={phone}
                  onChange={(event) => setPhone(formatPhone(event.target.value))}
                  inputMode="numeric"
                  placeholder="(00) 00000-0000"
                  className="min-w-0 flex-1 px-3 text-sm outline-none"
                />
              </div>
            </Field>
            <Field label="E-mail" required>
              <input
                value={profile?.email ?? ''}
                disabled
                className="h-10 w-full rounded-md border border-zinc-200 bg-zinc-100 px-3 text-sm text-zinc-500"
              />
            </Field>
            <Field label="Senha" required>
              <input
                value="············"
                disabled
                className="h-10 w-full rounded-md border border-zinc-200 bg-zinc-100 px-3 text-sm tracking-widest text-zinc-500"
              />
              <button
                type="button"
                onClick={() => setPasswordOpen(true)}
                className="mt-2 cursor-pointer text-sm font-medium text-indigo-600 hover:underline"
              >
                Alterar Senha
              </button>
            </Field>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            disabled={saving || name.trim().length < 2 || phone.replace(/\D/g, '').length < 10}
            onClick={() => {
              void handleSave()
            }}
            className="cursor-pointer rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500"
          >
            {saving ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </section>

      {passwordOpen && (
        <PasswordModal
          onClose={() => setPasswordOpen(false)}
        />
      )}
    </div>
  )
}

function Field({
  label,
  required,
  children,
}: {
  label: string
  required?: boolean
  children: React.ReactNode
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium text-zinc-700">
        {required && <span className="mr-0.5 text-rose-500">*</span>}
        {label}
      </span>
      {children}
    </label>
  )
}

function PasswordModal({ onClose }: { onClose: () => void }) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit() {
    if (newPassword !== confirmPassword) {
      toast.error('A confirmação não coincide com a nova senha.')
      return
    }
    setSaving(true)
    try {
      await changeMyPassword({
        current_password: currentPassword,
        new_password: newPassword,
      })
      toast.success('Senha alterada.')
      onClose()
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível alterar a senha.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-md rounded-lg bg-white p-5 shadow-xl">
        <h2 className="text-base font-semibold text-zinc-900">Alterar senha</h2>
        <div className="mt-4 space-y-3">
          <Field label="Senha atual" required>
            <input
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              className="h-10 w-full rounded-md border border-zinc-300 px-3 text-sm outline-none focus:border-indigo-500"
            />
          </Field>
          <Field label="Nova senha" required>
            <input
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              className="h-10 w-full rounded-md border border-zinc-300 px-3 text-sm outline-none focus:border-indigo-500"
            />
          </Field>
          <Field label="Confirmar nova senha" required>
            <input
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="h-10 w-full rounded-md border border-zinc-300 px-3 text-sm outline-none focus:border-indigo-500"
            />
          </Field>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-md px-3 py-2 text-sm text-zinc-600 hover:bg-zinc-100"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={saving || !currentPassword || newPassword.length < 6}
            onClick={() => {
              void submit()
            }}
            className="cursor-pointer rounded-md bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? 'Salvando...' : 'Alterar senha'}
          </button>
        </div>
      </div>
    </div>
  )
}
