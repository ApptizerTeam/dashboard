import { useParams } from 'react-router-dom'
import { cn } from '@/lib/utils'
import ConfiguracoesGerais from '@/pages/dashboard/ConfiguracoesGerais'
import CustomizacaoSalao from '@/pages/dashboard/CustomizacaoSalao'
import GestaoDispositivos from '@/pages/dashboard/GestaoDispositivos'
import Design from '@/pages/dashboard/Design'
import OperacaoMesas from '@/pages/dashboard/OperacaoMesas'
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

export default function AtendimentoSalao() {
  const { section } = useParams()
  const { dirty, saving, save } = useSalonEdit()
  const activeSlug = (
    SECTIONS.includes(section as SectionSlug)
      ? section
      : 'configuracoes-gerais'
  ) as SectionSlug

  const showFloatingSave =
    dirty &&
    (activeSlug === 'configuracoes-gerais' || activeSlug === 'customizacao')

  return (
    <div className={cn(showFloatingSave && 'pb-24')}>
      {activeSlug === 'configuracoes-gerais' ? (
        <ConfiguracoesGerais />
      ) : activeSlug === 'gestao-de-dispositivos' ? (
        <GestaoDispositivos />
      ) : activeSlug === 'design' ? (
        <Design />
      ) : activeSlug === 'operacao-de-mesas' ? (
        <OperacaoMesas />
      ) : activeSlug === 'customizacao' ? (
        <CustomizacaoSalao />
      ) : null}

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
