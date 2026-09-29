import { useParams } from 'react-router-dom'
import { cn } from '@/lib/utils'
import ConfiguracoesGerais from '@/pages/dashboard/ConfiguracoesGerais'
import GestaoDispositivos from '@/pages/dashboard/GestaoDispositivos'
import Design from '@/pages/dashboard/Design'
import { useSalonEdit } from '@/contexts/SalonEditContext'
import { SalonSaveBar } from '@/components/salon/SalonSaveBar'

const SECTIONS = [
  'configuracoes-gerais',
  'operacao-de-mesas',
  'gestao-de-dispositivos',
  'customizacao',
  'design',
] as const

type SectionSlug = (typeof SECTIONS)[number]

const SECTION_COPY: Record<
  Exclude<
    SectionSlug,
    'configuracoes-gerais' | 'gestao-de-dispositivos' | 'design'
  >,
  { title: string; description: string }
> = {
  'operacao-de-mesas': {
    title: 'Operação de Mesas',
    description:
      'Gerencie mesas, status e fluxo de operação no salão — em breve.',
  },
  customizacao: {
    title: 'Customização',
    description:
      'Personalize comportamentos e opções do atendimento no salão — em breve.',
  },
}

export default function AtendimentoSalao() {
  const { section } = useParams()
  const { dirty, saving, save } = useSalonEdit()
  const activeSlug = (
    SECTIONS.includes(section as SectionSlug)
      ? section
      : 'configuracoes-gerais'
  ) as SectionSlug

  const showFloatingSave = dirty && activeSlug === 'configuracoes-gerais'

  return (
    <div className={cn(showFloatingSave && 'pb-24')}>
      {activeSlug === 'configuracoes-gerais' ? (
        <ConfiguracoesGerais />
      ) : activeSlug === 'gestao-de-dispositivos' ? (
        <GestaoDispositivos />
      ) : activeSlug === 'design' ? (
        <Design />
      ) : (
        <section className="rounded-lg border border-zinc-200 bg-white px-6 py-16 text-center shadow-sm">
          <h2 className="text-lg font-semibold text-zinc-900">
            {SECTION_COPY[activeSlug].title}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-500">
            {SECTION_COPY[activeSlug].description}
          </p>
        </section>
      )}

      {showFloatingSave && (
        <SalonSaveBar
          saving={saving}
          onSave={() => {
            void save().catch(() => undefined)
          }}
        />
      )}
    </div>
  )
}
