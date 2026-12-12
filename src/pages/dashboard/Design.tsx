import { useEffect, useRef, useState } from 'react'
import {
  ChevronRight,
  Flag,
  HelpCircle,
  Image as ImageIcon,
  Info,
  LayoutGrid,
  Monitor,
  Palette,
  Plus,
  QrCode,
  RefreshCw,
  RotateCcw,
  Smartphone,
  Sparkles,
  Tablet,
  X,
} from 'lucide-react'
import { toast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SettingToggle } from '@/components/ui/setting-toggle'
import { Tooltip } from '@/components/ui/tooltip'
import {
  ACCEPTED_IMAGE_TYPES,
  ImageError,
  prepareImageUpload,
} from '@/lib/image'
import { useSalonEdit } from '@/contexts/SalonEditContext'
import {
  deleteSalonDesignBanner,
  deleteSalonDesignLogo,
  deleteSalonDesignPhoto,
  getSalonDesignSettings,
  updateSalonDesignSettings,
  uploadSalonDesignBanner,
  uploadSalonDesignLogo,
  uploadSalonDesignPhoto,
  type DesignThemeId,
  type SalonDesignSettings,
} from '@/services/salonDesign'

type TopTab = 'aparencia' | 'sobre'
type AparenciaSection =
  | 'temas'
  | 'cores'
  | 'logotipo'
  | 'layout'
  | 'banner'

const APARENCIA_NAV: Array<{
  id: AparenciaSection
  label: string
  icon: React.ReactNode
}> = [
  { id: 'temas', label: 'Temas', icon: <Sparkles size={16} /> },
  { id: 'cores', label: 'Cores', icon: <Palette size={16} /> },
  { id: 'logotipo', label: 'Logotipo', icon: <ImageIcon size={16} /> },
  { id: 'layout', label: 'Layout', icon: <LayoutGrid size={16} /> },
  { id: 'banner', label: 'Banner', icon: <Flag size={16} /> },
]

export interface DesignThemePalette {
  id: DesignThemeId
  name: string
  /** Barra superior. */
  header: string
  /** Barra lateral e rail de categorias. */
  sidebar: string
  /** Item ativo da barra lateral. */
  sidebarActive: string
  /** Botões ADICIONAR e destaques. */
  accent: string
  /** Fundo da área de conteúdo. */
  surface: string
  /** Cards de produto. */
  card: string
  /** Texto sobre a área de conteúdo. */
  text: string
  dark: boolean
}

/** Mesma ordem das imagens de referência. Paletas espelhadas do app do tablet. */
export const DESIGN_THEMES: DesignThemePalette[] = [
  { id: 'dark', name: 'Dark', header: '#17191F', sidebar: '#20232B', sidebarActive: '#98600F', accent: '#98600F', surface: '#101216', card: '#252A33', text: '#FFFFFF', dark: true },
  { id: 'light', name: 'Light', header: '#FFFFFF', sidebar: '#F8F7F5', sidebarActive: '#C74758', accent: '#C74758', surface: '#F2F3F5', card: '#FFFFFF', text: '#1C1C1C', dark: false },
  { id: 'wood', name: 'Wood', header: '#3A261E', sidebar: '#51372A', sidebarActive: '#9C5327', accent: '#9C5327', surface: '#E8D9C8', card: '#FFF8EF', text: '#2B1D16', dark: false },
  { id: 'healthy', name: 'Healthy', header: '#203F32', sidebar: '#2D5140', sidebarActive: '#477A45', accent: '#477A45', surface: '#EFF4EC', card: '#FFFFFF', text: '#1D2B22', dark: false },
  { id: 'bread', name: 'Bread', header: '#E9D9C5', sidebar: '#F3E7D8', sidebarActive: '#8C5637', accent: '#8C5637', surface: '#F8F2EA', card: '#FFFCF8', text: '#2C211A', dark: false },
  { id: 'calm-sea', name: 'Calm Sea', header: '#153A4A', sidebar: '#1D5062', sidebarActive: '#236D87', accent: '#236D87', surface: '#EAF3F6', card: '#FFFFFF', text: '#172E38', dark: false },
  { id: 'dark-brick', name: 'Dark Brick', header: '#201A1A', sidebar: '#302323', sidebarActive: '#BA4A38', accent: '#BA4A38', surface: '#171414', card: '#292020', text: '#FFFFFF', dark: true },
  { id: 'red-food', name: 'Red Food', header: '#8F2028', sidebar: '#A52A32', sidebarActive: '#A36A00', accent: '#A36A00', surface: '#FFF4F2', card: '#FFFFFF', text: '#2A1819', dark: false },
  { id: 'gray-concrete', name: 'Gray Concrete', header: '#292E33', sidebar: '#3A4148', sidebarActive: '#52683B', accent: '#52683B', surface: '#ECEFF1', card: '#FFFFFF', text: '#1F2428', dark: false },
  { id: 'purple-night', name: 'Purple Night', header: '#211733', sidebar: '#302044', sidebarActive: '#8056B5', accent: '#8056B5', surface: '#171321', card: '#292137', text: '#FFFFFF', dark: true },
  { id: 'summer', name: 'Summer', header: '#F4C75A', sidebar: '#FFF0C2', sidebarActive: '#B84B2B', accent: '#B84B2B', surface: '#FFF8EB', card: '#FFFFFF', text: '#2B2118', dark: false },
]
function cloneSettings(settings: SalonDesignSettings): SalonDesignSettings {
  return structuredClone(settings)
}

function settingsEqual(a: SalonDesignSettings, b: SalonDesignSettings): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

async function readImageDimensions(
  file: File
): Promise<{ width: number; height: number }> {
  const bitmap = await createImageBitmap(file)
  const size = { width: bitmap.width, height: bitmap.height }
  bitmap.close()
  return size
}

export default function Design() {
  const { setDirty, registerSaveHandler, saving, save } = useSalonEdit()
  const [topTab, setTopTab] = useState<TopTab>('aparencia')
  const [section, setSection] = useState<AparenciaSection>('temas')
  const [loading, setLoading] = useState(true)
  const [saved, setSaved] = useState<SalonDesignSettings | null>(null)
  const [draft, setDraft] = useState<SalonDesignSettings | null>(null)
  const [themeModalOpen, setThemeModalOpen] = useState(false)
  const [colorPickerOpen, setColorPickerOpen] = useState(false)
  const [uploading, setUploading] = useState(false)
  const draftRef = useRef<SalonDesignSettings | null>(null)

  useEffect(() => {
    draftRef.current = draft
  }, [draft])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setLoading(true)
      try {
        const settings = await getSalonDesignSettings()
        if (cancelled) return
        setSaved(cloneSettings(settings))
        setDraft(cloneSettings(settings))
      } catch (error) {
        if (!cancelled) {
          toast.error(getApiErrorMessage(error, 'Erro ao carregar o design.'))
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
    setDirty(!settingsEqual(saved, draft))
  }, [saved, draft, setDirty])

  useEffect(() => {
    registerSaveHandler(async () => {
      const current = draftRef.current
      if (!current) return
      try {
        const next = await updateSalonDesignSettings({
          theme_id: current.theme_id,
          qr_theme: current.qr_theme,
          order_reader_theme: current.order_reader_theme,
          primary_color: current.primary_color,
          logo_margin_tablet: current.logo_margin_tablet,
          layout_columns: current.layout_columns,
          list_image_animation_enabled: current.list_image_animation_enabled,
          menu_layout: current.menu_layout,
          about_name: current.about_name,
          about_biography: current.about_biography,
        })
        const merged = {
          ...next,
          logo_url: current.logo_url,
          banner_url: current.banner_url,
          featured_photos: current.featured_photos,
          other_photos: current.other_photos,
        }
        setSaved(cloneSettings(merged))
        setDraft(cloneSettings(merged))
        toast.success('Design salvo.')
      } catch (error) {
        toast.error(getApiErrorMessage(error, 'Erro ao salvar o design.'))
        throw error
      }
    })
    return () => {
      registerSaveHandler(null)
      setDirty(false)
    }
  }, [registerSaveHandler, setDirty])

  function patchDraft(partial: Partial<SalonDesignSettings>) {
    setDraft((current) => (current ? { ...current, ...partial } : current))
  }

  function handleCancel() {
    if (!saved) return
    setDraft(cloneSettings(saved))
    setColorPickerOpen(false)
  }

  async function handleSave() {
    await save().catch(() => undefined)
  }

  async function withUpload(fn: () => Promise<SalonDesignSettings>) {
    setUploading(true)
    try {
      const next = await fn()
      setSaved(cloneSettings(next))
      setDraft(cloneSettings(next))
      toast.success('Imagem atualizada.')
    } catch (error) {
      if (error instanceof ImageError) {
        toast.error(error.message)
      } else {
        toast.error(getApiErrorMessage(error, 'Erro ao enviar imagem.'))
      }
    } finally {
      setUploading(false)
    }
  }

  if (loading || !draft) {
    return (
      <div className="rounded-lg border border-zinc-200 bg-white px-6 py-16 text-center text-sm text-zinc-500 shadow-sm">
        Carregando design...
      </div>
    )
  }

  const activeTheme =
    DESIGN_THEMES.find((theme) => theme.id === draft.theme_id) ??
    DESIGN_THEMES[0]!

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-semibold tracking-tight text-zinc-900">
        Design
      </h2>

      <nav className="flex gap-6 border-b border-zinc-200">
        {(
          [
            { id: 'aparencia', label: 'Aparência' },
            { id: 'sobre', label: 'Sobre a Empresa' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setTopTab(tab.id)}
            className={cn(
              'cursor-pointer border-b-2 pb-2.5 text-sm transition-colors',
              topTab === tab.id
                ? 'border-indigo-600 font-medium text-indigo-600'
                : 'border-transparent text-zinc-500 hover:text-zinc-800'
            )}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {topTab === 'aparencia' ? (
        <div className="grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)]">
          <aside className="rounded-lg border border-zinc-200 bg-zinc-50/80 p-2">
            {APARENCIA_NAV.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={cn(
                  'flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2.5 text-left text-sm transition-colors',
                  section === item.id
                    ? 'bg-indigo-100 font-medium text-indigo-700'
                    : 'text-zinc-600 hover:bg-white hover:text-zinc-900'
                )}
              >
                <span
                  className={cn(
                    section === item.id ? 'text-indigo-600' : 'text-zinc-400'
                  )}
                >
                  {item.icon}
                </span>
                <span className="flex-1">{item.label}</span>
                <ChevronRight size={14} className="text-zinc-400" />
              </button>
            ))}
          </aside>

          <section className="overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm">
            <div className="min-h-[360px] p-6">
              {section === 'temas' && (
                <TemasSection
                  draft={draft}
                  activeTheme={activeTheme}
                  onPatch={patchDraft}
                  onOpenThemes={() => setThemeModalOpen(true)}
                />
              )}
              {section === 'cores' && (
                <CoresSection
                  color={draft.primary_color}
                  defaultColor={activeTheme.accent}
                  themeName={activeTheme.name}
                  open={colorPickerOpen}
                  onToggleOpen={() => setColorPickerOpen((v) => !v)}
                  onChange={(color) => patchDraft({ primary_color: color })}
                />
              )}
              {section === 'logotipo' && (
                <LogotipoSection
                  draft={draft}
                  uploading={uploading}
                  onMarginChange={(value) =>
                    patchDraft({ logo_margin_tablet: value })
                  }
                  onUpload={(file) =>
                    void withUpload(async () => {
                      const size = await readImageDimensions(file)
                      if (size.width < 600 || size.height < 600) {
                        throw new ImageError(
                          'Resolução mínima: 600 pixels de largura (proporção 1:1).'
                        )
                      }
                      const ratio = size.width / size.height
                      if (ratio < 0.9 || ratio > 1.1) {
                        throw new ImageError(
                          'Proporção indicada: 1:1 (quadrado).'
                        )
                      }
                      const image = await prepareImageUpload(file)
                      return uploadSalonDesignLogo(image)
                    })
                  }
                  onRemove={() =>
                    void withUpload(() => deleteSalonDesignLogo())
                  }
                />
              )}
              {section === 'layout' && (
                <LayoutSection draft={draft} onPatch={patchDraft} />
              )}
              {section === 'banner' && (
                <BannerSection
                  draft={draft}
                  uploading={uploading}
                  onUpload={(file) =>
                    void withUpload(async () => {
                      const size = await readImageDimensions(file)
                      if (size.width < 1280) {
                        throw new ImageError(
                          'Resolução mínima: 1280 pixels de largura.'
                        )
                      }
                      const image = await prepareImageUpload(file)
                      return uploadSalonDesignBanner(image)
                    })
                  }
                  onRemove={() =>
                    void withUpload(() => deleteSalonDesignBanner())
                  }
                />
              )}
            </div>

            <FooterActions
              saving={saving}
              onCancel={handleCancel}
              onSave={() => {
                void handleSave()
              }}
            />
          </section>
        </div>
      ) : (
        <section className="overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm">
          <div className="space-y-6 p-6">
            <h3 className="text-base font-semibold text-zinc-900">
              Sobre a empresa
            </h3>

            <div className="space-y-1.5">
              <Label htmlFor="about-name">Nome</Label>
              <Input
                id="about-name"
                value={draft.about_name ?? ''}
                onChange={(event) =>
                  patchDraft({ about_name: event.target.value })
                }
                placeholder="Nome do estabelecimento"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="about-bio">Biografia da Casa</Label>
              <textarea
                id="about-bio"
                value={draft.about_biography ?? ''}
                onChange={(event) =>
                  patchDraft({ about_biography: event.target.value })
                }
                rows={6}
                className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-800 outline-none ring-indigo-500 focus:ring-2"
                placeholder="Conte a história da casa..."
              />
            </div>

            <div className="space-y-5">
              <PhotoGallery
                title="Fotos Destaque"
                tooltip="Sugerimos que a imagem tenha o tamanho 990x730"
                photos={draft.featured_photos}
                uploading={uploading}
                onAdd={(file) =>
                  void withUpload(async () => {
                    const image = await prepareImageUpload(file)
                    return uploadSalonDesignPhoto('featured', image)
                  })
                }
                onRemove={(id) =>
                  void withUpload(() => deleteSalonDesignPhoto(id))
                }
              />

              <PhotoGallery
                title="Outras Fotos"
                tooltip="Sugerimos que a imagem tenha o tamanho 990x730"
                photos={draft.other_photos}
                uploading={uploading}
                onAdd={(file) =>
                  void withUpload(async () => {
                    const image = await prepareImageUpload(file)
                    return uploadSalonDesignPhoto('other', image)
                  })
                }
                onRemove={(id) =>
                  void withUpload(() => deleteSalonDesignPhoto(id))
                }
              />
            </div>
          </div>

          <FooterActions
            saving={saving}
            onCancel={handleCancel}
            onSave={() => {
              void handleSave()
            }}
            saveLabel="SALVAR"
            saveClassName="bg-blue-600 hover:bg-blue-700"
          />
        </section>
      )}

      {themeModalOpen && (
        <ThemePickerModal
          selectedId={draft.theme_id}
          onClose={() => setThemeModalOpen(false)}
          onSelect={(themeId) => {
            const chosen = DESIGN_THEMES.find((t) => t.id === themeId)
            patchDraft({
              theme_id: themeId,
              ...(chosen ? { primary_color: chosen.accent } : {}),
            })
            setThemeModalOpen(false)
          }}
        />
      )}
    </div>
  )
}

function FooterActions({
  saving,
  onCancel,
  onSave,
  saveLabel = 'Salvar',
  saveClassName = 'bg-indigo-600 hover:bg-indigo-700',
}: {
  saving: boolean
  onCancel: () => void
  onSave: () => void
  saveLabel?: string
  saveClassName?: string
}) {
  return (
    <div className="flex items-center justify-between border-t border-zinc-200 bg-zinc-50/60 px-6 py-4">
      <Button
        type="button"
        variant="outline"
        onClick={onCancel}
        className="h-10 cursor-pointer border-zinc-300 bg-white px-5 text-zinc-800"
      >
        Cancelar
      </Button>
      <Button
        type="button"
        disabled={saving}
        onClick={onSave}
        className={cn(
          'h-10 cursor-pointer px-6 text-white disabled:opacity-60',
          saveClassName
        )}
      >
        {saving ? 'Salvando...' : saveLabel}
      </Button>
    </div>
  )
}

function DeviceIcons({
  desktop = true,
  tablet = true,
  mobile = true,
}: {
  desktop?: boolean
  tablet?: boolean
  mobile?: boolean
}) {
  return (
    <span className="ml-2 inline-flex items-center gap-1 text-zinc-400">
      {desktop && <Monitor size={14} />}
      {tablet && <Tablet size={14} />}
      {mobile && <Smartphone size={14} />}
    </span>
  )
}

function TemasSection({
  draft,
  activeTheme,
  onPatch,
  onOpenThemes,
}: {
  draft: SalonDesignSettings
  activeTheme: (typeof DESIGN_THEMES)[number]
  onPatch: (partial: Partial<SalonDesignSettings>) => void
  onOpenThemes: () => void
}) {
  return (
    <div className="divide-y divide-zinc-100">
      <div className="flex flex-col gap-4 pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center">
            <h3 className="font-semibold text-zinc-900">Tema da loja</h3>
            <DeviceIcons />
          </div>
          <p className="mt-1 text-sm text-zinc-500">
            Escolha o tema que mais combina com a sua loja.
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={onOpenThemes}
            className="mt-4 h-9 cursor-pointer border-zinc-300"
          >
            <RefreshCw size={14} />
            Trocar Tema
          </Button>
        </div>
        <ThemePreviewCard theme={activeTheme} compact />
      </div>

      <RadioRow
        title="Tema do QR Code"
        icon={<QrCode size={14} className="text-zinc-400" />}
        description="Escolha entre claro, escuro ou seguir o modo do sistema."
        options={[
          { value: 'light', label: 'Claro' },
          { value: 'dark', label: 'Escuro' },
          { value: 'system', label: 'Sistema' },
        ]}
        value={draft.qr_theme}
        onChange={(value) =>
          onPatch({ qr_theme: value as SalonDesignSettings['qr_theme'] })
        }
      />

      <RadioRow
        title="Página de leitura de comanda"
        icon={<Monitor size={14} className="text-zinc-400" />}
        description="Defina o tema da página de leitura de comandas."
        options={[
          { value: 'light', label: 'Claro' },
          { value: 'dark', label: 'Escuro' },
        ]}
        value={draft.order_reader_theme}
        onChange={(value) =>
          onPatch({
            order_reader_theme:
              value as SalonDesignSettings['order_reader_theme'],
          })
        }
      />
    </div>
  )
}

function RadioRow({
  title,
  icon,
  description,
  options,
  value,
  onChange,
}: {
  title: string
  icon?: React.ReactNode
  description: string
  options: Array<{ value: string; label: string }>
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className="flex flex-col gap-3 py-6 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div className="flex items-center gap-2">
          {icon}
          <h3 className="font-semibold text-zinc-900">{title}</h3>
        </div>
        <p className="mt-1 text-sm text-zinc-500">{description}</p>
      </div>
      <div className="flex flex-wrap gap-4">
        {options.map((option) => (
          <label
            key={option.value}
            className="inline-flex cursor-pointer items-center gap-2 text-sm text-zinc-700"
          >
            <input
              type="radio"
              className="accent-indigo-600"
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </div>
  )
}

function CoresSection({
  color,
  defaultColor,
  themeName,
  open,
  onToggleOpen,
  onChange,
}: {
  color: string
  defaultColor: string
  themeName: string
  open: boolean
  onToggleOpen: () => void
  onChange: (color: string) => void
}) {
  const [hex, setHex] = useState(color)
  const isCustom = color.toLowerCase() !== defaultColor.toLowerCase()

  useEffect(() => {
    setHex(color)
  }, [color])

  function commitHex(value: string) {
    const next = value.startsWith('#') ? value : `#${value}`
    if (/^#[0-9A-Fa-f]{6}$/.test(next)) {
      onChange(next.toLowerCase())
      setHex(next.toLowerCase())
    } else {
      setHex(color)
      toast.error('Cor inválida. Use #RRGGBB.')
    }
  }

  return (
    <div className="relative">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center">
            <h3 className="font-semibold text-zinc-900">Cor principal</h3>
            <DeviceIcons />
          </div>
          <p className="mt-1 max-w-xl text-sm text-zinc-500">
            Personalize o atendimento no salão com a cor do estabelecimento.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className="h-8 w-8 rounded-md border border-zinc-200 shadow-sm"
            style={{ backgroundColor: color }}
          />
          <button
            type="button"
            onClick={onToggleOpen}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700 transition-colors hover:bg-indigo-100"
          >
            <Palette className="h-4 w-4" />
            Alterar cor
          </button>
          {isCustom && (
            <button
              type="button"
              onClick={() => onChange(defaultColor.toLowerCase())}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-zinc-100 px-3 py-1.5 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-200 hover:text-zinc-900"
              title={`Restaurar cor padrão do tema ${themeName} (${defaultColor})`}
            >
              <RotateCcw className="h-4 w-4" />
              Restaurar padrão
            </button>
          )}
        </div>
      </div>

      {open && (
        <div className="absolute right-0 top-14 z-20 w-[280px] rounded-lg border border-zinc-200 bg-white p-3 shadow-xl">
          <div className="mb-3 flex items-center gap-2 rounded-md border border-zinc-200 px-2 py-1.5">
            <span
              className="h-6 w-6 rounded"
              style={{ backgroundColor: color }}
            />
            <span className="font-mono text-sm text-zinc-700">{color}</span>
          </div>
          <input
            type="color"
            value={color}
            onChange={(event) => onChange(event.target.value)}
            className="h-36 w-full cursor-pointer rounded-md border border-zinc-200 bg-white p-1"
          />
          <div className="mt-3 flex items-center gap-2">
            <Input
              value={hex}
              onChange={(event) => setHex(event.target.value)}
              onBlur={() => commitHex(hex)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') commitHex(hex)
              }}
              className="font-mono uppercase"
            />
            <span className="text-xs font-medium text-zinc-400">HEX</span>
          </div>
          {isCustom && (
            <button
              type="button"
              onClick={() => onChange(defaultColor.toLowerCase())}
              className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              <span
                className="h-3.5 w-3.5 rounded-sm border border-black/10"
                style={{ backgroundColor: defaultColor }}
              />
              Restaurar padrão do tema ({themeName})
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function LogotipoSection({
  draft,
  uploading,
  onMarginChange,
  onUpload,
  onRemove,
}: {
  draft: SalonDesignSettings
  uploading: boolean
  onMarginChange: (value: number) => void
  onUpload: (file: File) => void
  onRemove: () => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center">
            <h3 className="font-semibold text-zinc-900">Logotipo</h3>
            <DeviceIcons />
          </div>
          <ul className="mt-2 space-y-1 text-sm text-zinc-500">
            <li>Formato: PNG ou JPEG</li>
            <li>Proporção indicada: 1:1</li>
            <li>Resolução mínima: 600 pixels de largura</li>
          </ul>
        </div>
        <div className="flex flex-col items-end gap-2">
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="flex h-24 w-24 cursor-pointer items-center justify-center overflow-hidden rounded-md border border-dashed border-zinc-300 bg-zinc-50 hover:bg-zinc-100 disabled:opacity-60"
          >
            {draft.logo_url ? (
              <img
                src={draft.logo_url}
                alt="Logotipo"
                className="h-full w-full object-contain"
              />
            ) : (
              <ImageIcon size={22} className="text-zinc-400" />
            )}
          </button>
          {draft.logo_url && (
            <button
              type="button"
              onClick={onRemove}
              className="cursor-pointer text-xs text-red-600 hover:underline"
            >
              Remover
            </button>
          )}
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED_IMAGE_TYPES}
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) onUpload(file)
            }}
          />
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-zinc-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center">
            <h3 className="font-semibold text-zinc-900">Margem</h3>
            <DeviceIcons desktop mobile={false} />
          </div>
          <p className="mt-1 text-sm text-zinc-500">
            Defina a margem do logo para Tablet.
          </p>
        </div>
        <Input
          type="number"
          min={0}
          max={64}
          value={draft.logo_margin_tablet}
          onChange={(event) => {
            const value = Number(event.target.value)
            if (Number.isFinite(value)) {
              onMarginChange(Math.max(0, Math.min(64, Math.round(value))))
            }
          }}
          className="w-24"
        />
      </div>
    </div>
  )
}

function LayoutSection({
  draft,
  onPatch,
}: {
  draft: SalonDesignSettings
  onPatch: (partial: Partial<SalonDesignSettings>) => void
}) {
  return (
    <div className="divide-y divide-zinc-100">
      <div className="flex flex-col gap-4 pb-6 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex items-center">
            <h3 className="font-semibold text-zinc-900">Quantidade de colunas</h3>
            <DeviceIcons />
          </div>
          <p className="mt-1 max-w-md text-sm text-zinc-500">
            No Totem Vertical, o layout exibe sempre uma coluna a mais do que o
            selecionado.
          </p>
        </div>
        <div className="flex gap-3">
          {([1, 2] as const).map((columns) => (
            <label
              key={columns}
              className={cn(
                'flex w-36 cursor-pointer flex-col items-center gap-2 rounded-lg border p-3',
                draft.layout_columns === columns
                  ? 'border-indigo-500 bg-indigo-50'
                  : 'border-zinc-200 hover:border-zinc-300'
              )}
            >
              <ColumnsPreview columns={columns} />
              <span className="inline-flex items-center gap-2 text-sm text-zinc-700">
                <input
                  type="radio"
                  className="accent-indigo-600"
                  checked={draft.layout_columns === columns}
                  onChange={() => onPatch({ layout_columns: columns })}
                />
                {columns === 1 ? 'Uma coluna' : 'Duas colunas'}
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 py-6">
        <div>
          <div className="flex items-center">
            <h3 className="font-semibold text-zinc-900">
              Animação nas imagens da lista
            </h3>
            <DeviceIcons />
          </div>
          <p className="mt-1 text-sm text-zinc-500">
            Habilita animação para destacar seus produtos.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-zinc-500">
            {draft.list_image_animation_enabled ? 'Ativo' : 'Inativo'}
          </span>
          <SettingToggle
            checked={draft.list_image_animation_enabled}
            onChange={(value) =>
              onPatch({ list_image_animation_enabled: value })
            }
          />
        </div>
      </div>

      <RadioRow
        title="Layout do cardápio"
        description="No tablet, os menus do Cardápio (Bebidas, Sobremesas etc.) sempre aparecem na lateral. Esta opção fica reservada para o cardápio via QR."
        options={[
          { value: 'single', label: 'Cardápio único' },
          { value: 'multiple', label: 'Múltiplos cardápios' },
        ]}
        value={draft.menu_layout}
        onChange={(value) =>
          onPatch({ menu_layout: value as SalonDesignSettings['menu_layout'] })
        }
      />
    </div>
  )
}

function ColumnsPreview({ columns }: { columns: 1 | 2 }) {
  return (
    <div className="grid h-20 w-full gap-1 rounded bg-zinc-100 p-2" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
      {Array.from({ length: columns * 2 }).map((_, index) => (
        <div key={index} className="rounded bg-zinc-300/80" />
      ))}
    </div>
  )
}

function BannerSection({
  draft,
  uploading,
  onUpload,
  onRemove,
}: {
  draft: SalonDesignSettings
  uploading: boolean
  onUpload: (file: File) => void
  onRemove: () => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-zinc-900">Banner do QR Code</h3>
          <Info size={14} className="text-zinc-400" />
        </div>
        <p className="mt-1 text-sm text-zinc-500">
          Adicione um banner para destacar seus produtos no cardápio.
        </p>
        <ul className="mt-2 space-y-1 text-sm text-zinc-500">
          <li>Formato: PNG ou JPEG</li>
          <li>Resolução mínima: 1280 pixels de largura</li>
        </ul>
      </div>

      <div className="flex flex-col items-end gap-2">
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="flex h-24 w-40 cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-md border border-dashed border-zinc-300 bg-zinc-50 text-sm text-zinc-500 hover:bg-zinc-100 disabled:opacity-60"
        >
          {draft.banner_url ? (
            <img
              src={draft.banner_url}
              alt="Banner"
              className="h-full w-full object-cover"
            />
          ) : (
            <>
              <Plus size={18} />
              Adicionar
            </>
          )}
        </button>
        {draft.banner_url && (
          <button
            type="button"
            onClick={onRemove}
            className="cursor-pointer text-xs text-red-600 hover:underline"
          >
            Remover
          </button>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_IMAGE_TYPES}
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) onUpload(file)
          }}
        />
      </div>
    </div>
  )
}

function PhotoGallery({
  title,
  tooltip,
  photos,
  uploading,
  onAdd,
  onRemove,
}: {
  title: string
  tooltip: string
  photos: SalonDesignSettings['featured_photos']
  uploading: boolean
  onAdd: (file: File) => void
  onRemove: (id: string) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
      <div className="flex shrink-0 items-center gap-1.5 pt-1 sm:w-40">
        <Label className="text-sm font-medium text-zinc-800">
          {title}:
        </Label>
        <Tooltip content={tooltip}>
          <button
            type="button"
            aria-label={tooltip}
            className="inline-flex cursor-help text-zinc-400 hover:text-zinc-600"
          >
            <HelpCircle size={14} />
          </button>
        </Tooltip>
      </div>
      <div className="flex min-w-0 flex-1 flex-wrap gap-3">
        {photos.map((photo) => (
          <div key={photo.id} className="relative h-24 w-24">
            <img
              src={photo.url}
              alt=""
              className="h-24 w-24 rounded-md border border-zinc-200 object-cover"
            />
            <button
              type="button"
              aria-label="Remover foto"
              onClick={() => onRemove(photo.id)}
              className="absolute -right-1.5 -top-1.5 inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-zinc-800 text-white"
            >
              <X size={12} />
            </button>
          </div>
        ))}
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed border-zinc-300 bg-slate-50 text-[10px] font-medium uppercase tracking-wide text-slate-500 hover:bg-slate-100 disabled:opacity-60"
        >
          <Plus size={16} className="rounded-full border border-slate-300 p-0.5" />
          Adicionar foto
        </button>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_IMAGE_TYPES}
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) onAdd(file)
          }}
        />
      </div>
    </div>
  )
}

function ThemePreviewCard({
  theme,
  compact = false,
}: {
  theme: DesignThemePalette
  compact?: boolean
}) {
  const cardLine = theme.dark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.12)'
  return (
    <div
      className={cn(
        'flex flex-col overflow-hidden rounded-md border border-zinc-200 shadow-sm',
        compact ? 'h-28 w-44' : 'h-56 w-full'
      )}
      style={{ backgroundColor: theme.surface, color: theme.text }}
    >
      <div
        className="flex h-5 shrink-0 items-center gap-1 px-2"
        style={{ backgroundColor: theme.header }}
      >
        <span className="h-1.5 w-6 rounded-sm bg-white/70" />
        <span className="ml-auto h-2 w-8 rounded-sm bg-white/40" />
      </div>
      <div className="flex min-h-0 flex-1">
        <div
          className="flex w-9 shrink-0 flex-col gap-1 p-1"
          style={{ backgroundColor: theme.sidebar }}
        >
          <span
            className="h-3 rounded-sm"
            style={{ backgroundColor: theme.sidebarActive }}
          />
          <span className="h-3 rounded-sm bg-white/30" />
          <span className="h-3 rounded-sm bg-white/30" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1 p-1.5">
          <span
            className="h-1.5 w-12 rounded-sm"
            style={{ backgroundColor: theme.text, opacity: 0.8 }}
          />
          <div className="grid grid-cols-2 gap-1">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="flex flex-col gap-1 rounded p-1"
                style={{ backgroundColor: theme.card }}
              >
                <span
                  className="h-3 rounded-sm"
                  style={{ backgroundColor: cardLine }}
                />
                <span
                  className="h-2 w-7 rounded-sm"
                  style={{ backgroundColor: theme.accent }}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
      <p className="truncate px-2 pb-1 text-[10px] font-semibold">{theme.name}</p>
    </div>
  )
}
function ThemePickerModal({
  selectedId,
  onClose,
  onSelect,
}: {
  selectedId: DesignThemeId
  onClose: () => void
  onSelect: (id: DesignThemeId) => void
}) {
  const [index, setIndex] = useState(
    Math.max(
      0,
      DESIGN_THEMES.findIndex((theme) => theme.id === selectedId)
    )
  )
  const theme = DESIGN_THEMES[index]!

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
      if (event.key === 'ArrowRight') {
        setIndex((current) => (current + 1) % DESIGN_THEMES.length)
      }
      if (event.key === 'ArrowLeft') {
        setIndex(
          (current) =>
            (current - 1 + DESIGN_THEMES.length) % DESIGN_THEMES.length
        )
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Fechar"
        className="absolute inset-0 bg-black/45"
        onClick={onClose}
      />
      <div className="relative z-10 flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
          <h3 className="text-lg font-semibold text-zinc-900">
            Tema: {theme.name}
          </h3>
          <button
            type="button"
            aria-label="Fechar"
            onClick={onClose}
            className="cursor-pointer rounded-md p-1 text-zinc-500 hover:bg-zinc-100"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-auto bg-zinc-100 p-6">
          <div className="mx-auto grid max-w-3xl gap-4 sm:grid-cols-2">
            <ThemePreviewCard theme={theme} />
            <ThemePreviewCard theme={theme} />
          </div>
          <div className="mt-4 flex items-center justify-center gap-2">
            {DESIGN_THEMES.map((item, i) => (
              <button
                key={item.id}
                type="button"
                aria-label={item.name}
                onClick={() => setIndex(i)}
                className={cn(
                  'h-1.5 cursor-pointer rounded-full transition-all',
                  i === index ? 'w-8 bg-indigo-600' : 'w-4 bg-zinc-300'
                )}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-zinc-200 px-5 py-4">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-10 cursor-pointer"
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={() => onSelect(theme.id)}
            className="h-10 cursor-pointer bg-indigo-600 px-6 text-white hover:bg-indigo-700"
          >
            Quero esse tema
          </Button>
        </div>
      </div>
    </div>
  )
}
