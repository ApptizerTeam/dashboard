import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import {
  Plus,
  Filter,
  GripVertical,
  Eye,
  Pencil,
  Copy,
  Clock,
  Wine,
  Trash2,
  Percent,
  Star,
  UtensilsCrossed,
  CakeSlice,
  CupSoda,
  Beer,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const SECTIONS: Record<string, string> = {
  produtos: 'Produtos do Cardápio',
  categorias: 'Categorias',
  menus: 'Menus',
  destaques: 'Destaques',
  ofertas: 'Ofertas',
  traducoes: 'Traduções',
}

const MENUS = [
  'Todos os Menus',
  'MENU: CARDÁPIO',
  'MENU: JOGOS',
]

const CATEGORIES = [
  'Todas as categorias',
  'PORÇÕES',
  'ACOMPANHAMENTOS',
  'BURGER DE CARNE',
]

interface MenuItem {
  id: string
  name: string
  description: string
  modifiers: string[]
  price: string
  visible: boolean
  available: boolean
  recommend: boolean
  category: string
  menu: string
  image: string
}

const MOCK_ITEMS: MenuItem[] = [
  {
    id: '1',
    name: 'Crunchy Box M',
    description:
      'Filezinho sassami, iscas de filé, chicken fingers e onion rings (serve 2 pessoas)',
    modifiers: ['Selecione até 2 molhos:', 'Deseja molho adicional?'],
    price: 'R$ 79,90',
    visible: true,
    available: true,
    recommend: false,
    category: 'PORÇÕES',
    menu: 'MENU: CARDÁPIO',
    image:
      'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=120&h=120&fit=crop',
  },
  {
    id: '2',
    name: 'Crunchy Box G',
    description:
      'Filezinho sassami, iscas de filé, chicken fingers e onion rings (serve 4 pessoas)',
    modifiers: ['Selecione até 4 molhos:', 'Deseja molho adicional?'],
    price: 'R$ 134,90',
    visible: true,
    available: true,
    recommend: false,
    category: 'PORÇÕES',
    menu: 'MENU: CARDÁPIO',
    image:
      'https://images.unsplash.com/photo-1562967914-608f82629710?w=120&h=120&fit=crop&q=80',
  },
  {
    id: '3',
    name: 'Crispy P',
    description: 'Iscas de filé, chicken fingers e onion rings (serve 1 pessoa)',
    modifiers: ['Escolha um acompanhamento:', 'Selecione seu molho:'],
    price: 'R$ 64,90',
    visible: true,
    available: true,
    recommend: false,
    category: 'PORÇÕES',
    menu: 'MENU: CARDÁPIO',
    image:
      'https://images.unsplash.com/photo-1626645738196-c2a7c87a8f58?w=120&h=120&fit=crop&q=80',
  },
]

export default function Cardapio() {
  const { section } = useParams()
  const title = (section && SECTIONS[section]) || 'Cardápio'

  if (section === 'produtos') {
    return <ProdutosDoCardapio />
  }

  if (section === 'categorias') {
    return <CategoriasDoCardapio />
  }

  if (section === 'menus') {
    return <MenusDoCardapio />
  }

  if (section === 'destaques') {
    return <DestaquesDoCardapio />
  }

  if (section === 'ofertas') {
    return <OfertasDoCardapio />
  }

  if (section === 'traducoes') {
    return <TraducoesDoCardapio />
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900">{title}</h1>
      <div className="rounded-lg border border-zinc-200 bg-white px-6 py-16 text-center">
        <p className="text-sm text-zinc-500">Esta tela será implementada em breve.</p>
      </div>
    </div>
  )
}

function TraducoesDoCardapio() {
  const [languages, setLanguages] = useState([
    {
      id: 'pt',
      name: 'Português do Brasil',
      flag: '🇧🇷',
      enabled: true,
      isLink: false,
    },
    {
      id: 'en',
      name: 'Inglês',
      flag: '🇺🇸',
      enabled: true,
      isLink: true,
    },
    {
      id: 'es',
      name: 'Espanhol',
      flag: '🇪🇸',
      enabled: true,
      isLink: true,
    },
  ])

  function toggleLanguage(id: string) {
    setLanguages((prev) =>
      prev.map((lang) =>
        lang.id === id ? { ...lang, enabled: !lang.enabled } : lang
      )
    )
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
        Multilinguagens
      </h1>

      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
        <div className="grid grid-cols-[1fr_88px_72px] gap-4 border-b border-zinc-100 px-4 py-3 text-xs font-semibold tracking-wide text-zinc-400 uppercase">
          <span>Linguagem</span>
          <span className="text-right">Bandeira</span>
          <span className="text-right">Status</span>
        </div>

        {languages.map((lang, index) => (
          <div
            key={lang.id}
            className={cn(
              'grid grid-cols-[1fr_88px_72px] items-center gap-4 px-4 py-3',
              index % 2 === 0 ? 'bg-zinc-50' : 'bg-white',
              index < languages.length - 1 && 'border-b border-zinc-100'
            )}
          >
            {lang.isLink ? (
              <button
                type="button"
                className="cursor-pointer justify-self-start text-left text-sm text-blue-600 transition-colors hover:text-blue-700"
              >
                {lang.name}
              </button>
            ) : (
              <span className="text-sm text-zinc-800">{lang.name}</span>
            )}

            <span className="justify-self-end text-xl leading-none" aria-hidden>
              {lang.flag}
            </span>

            <button
              type="button"
              role="switch"
              aria-checked={lang.enabled}
              aria-label={`Ativar ${lang.name}`}
              onClick={() => toggleLanguage(lang.id)}
              className={cn(
                'relative h-5 w-9 justify-self-end cursor-pointer rounded-full transition-colors',
                lang.enabled ? 'bg-emerald-500' : 'bg-zinc-300'
              )}
            >
              <span
                className={cn(
                  'absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform',
                  lang.enabled && 'translate-x-4'
                )}
              />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

function OfertasDoCardapio() {
  const offers = [
    {
      id: '1',
      title: 'Balde de Long Neck',
      description: '6 cervejas a sua escolha acompanhada de batata frita',
      visible: true,
      image:
        'https://images.unsplash.com/photo-1618885472179-5e474019f2a9?w=120&h=120&fit=crop&q=80',
    },
    {
      id: '2',
      title: 'Chopp Promo',
      description: '300ml',
      visible: true,
      image:
        'https://images.unsplash.com/photo-1608270586620-248524c67de9?w=120&h=120&fit=crop&q=80',
    },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Ofertas</h1>
        <button
          type="button"
          className="inline-flex h-9 cursor-pointer items-center gap-1 self-start rounded-md bg-emerald-500 px-3 text-sm font-medium text-white transition-colors hover:bg-emerald-600 sm:self-auto"
        >
          <Plus size={14} />
          Adicionar Nova Oferta
        </button>
      </div>

      <div className="space-y-3 rounded-lg border border-zinc-200 bg-zinc-50/60 p-3 sm:p-4">
        {offers.map((item) => (
          <OfferRow key={item.id} item={item} />
        ))}
      </div>

      <button
        type="button"
        className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-emerald-500 text-sm font-medium text-white transition-colors hover:bg-emerald-600"
      >
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-white/70">
          <Plus size={12} />
        </span>
        Adicionar Nova Oferta
      </button>
    </div>
  )
}

function OfferRow({
  item,
}: {
  item: {
    id: string
    title: string
    description: string
    visible: boolean
    image: string
  }
}) {
  const [imgError, setImgError] = useState(false)

  return (
    <div className="flex items-center gap-5 rounded-lg border border-zinc-200 bg-white px-3 py-3 sm:px-4">
      <button
        type="button"
        className="shrink-0 cursor-grab text-zinc-400 hover:text-zinc-600"
        aria-label="Reordenar"
      >
        <GripVertical size={16} />
      </button>

      {imgError ? (
        <div className="ml-1 flex h-16 w-16 shrink-0 items-center justify-center rounded-md bg-zinc-200 text-xs text-zinc-500">
          Sem foto
        </div>
      ) : (
        <img
          src={item.image}
          alt={item.title}
          onError={() => setImgError(true)}
          className="ml-1 h-16 w-16 shrink-0 rounded-md object-cover"
        />
      )}

      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="font-semibold text-zinc-900">{item.title}</p>
        <p className="text-sm text-zinc-500">{item.description}</p>
      </div>

      <div className="flex w-[92px] shrink-0 flex-col items-end gap-2">
        <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-xs font-medium text-white">
          Visível
        </span>
        <div className="flex items-center gap-1 rounded-md border border-zinc-200 bg-white p-0.5">
          <IconAction label="Editar">
            <Pencil size={14} />
          </IconAction>
          <IconAction label="Agendamento">
            <Clock size={14} />
          </IconAction>
          <IconAction label="Excluir">
            <Trash2 size={14} />
          </IconAction>
        </div>
      </div>
    </div>
  )
}

function DestaquesDoCardapio() {
  const highlights = [
    {
      id: '1',
      eyebrow: 'Chopp Promo',
      title: 'Aproveite nosso Happy hour',
      description: 'Chopp 300ml até as 20:00 por apenas R$5.99',
      visible: true,
      image:
        'https://images.unsplash.com/photo-1608270586620-248524c67de9?w=160&h=100&fit=crop&q=80',
    },
    {
      id: '2',
      eyebrow: null as string | null,
      title: 'Fritos Pie',
      description: 'Confira nossa novidade Tex Mex!',
      visible: false,
      image:
        'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=160&h=100&fit=crop&q=80',
    },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Destaques</h1>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-md bg-emerald-500 px-3 text-sm font-medium text-white transition-colors hover:bg-emerald-600"
          >
            <Plus size={14} />
            Adicionar Novo Destaque
          </button>
          <button
            type="button"
            className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-700 transition-colors hover:bg-zinc-50"
          >
            <Filter size={14} />
            Filtro
          </button>
        </div>
      </div>

      <div className="space-y-3 rounded-lg border border-zinc-200 bg-zinc-50/60 p-3 sm:p-4">
        {highlights.map((item) => (
          <HighlightRow key={item.id} item={item} />
        ))}
      </div>

      <button
        type="button"
        className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-emerald-500 text-sm font-medium text-white transition-colors hover:bg-emerald-600"
      >
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-white/70">
          <Plus size={12} />
        </span>
        Adicionar Novo Destaque
      </button>
    </div>
  )
}

function HighlightRow({
  item,
}: {
  item: {
    id: string
    eyebrow: string | null
    title: string | null
    description: string | null
    visible: boolean
    image: string
  }
}) {
  const [imgError, setImgError] = useState(false)

  return (
    <div className="flex items-center gap-4 rounded-lg border border-zinc-200 bg-white px-3 py-3 sm:px-4">
      <button
        type="button"
        className="shrink-0 cursor-grab text-zinc-400 hover:text-zinc-600"
        aria-label="Reordenar"
      >
        <GripVertical size={16} />
      </button>

      {imgError ? (
        <div className="flex h-16 w-24 shrink-0 items-center justify-center rounded-md bg-zinc-200 text-xs text-zinc-500 sm:h-20 sm:w-28">
          Sem foto
        </div>
      ) : (
        <img
          src={item.image}
          alt={item.title || item.eyebrow || 'Destaque'}
          onError={() => setImgError(true)}
          className="h-16 w-24 shrink-0 rounded-md object-cover sm:h-20 sm:w-28"
        />
      )}

      <div className="min-w-0 flex-1 space-y-0.5">
        {item.eyebrow && (
          <p className="text-xs text-zinc-400">{item.eyebrow}</p>
        )}
        {item.title && (
          <p className="font-semibold text-zinc-900">{item.title}</p>
        )}
        {item.description && (
          <p className="text-sm text-zinc-500">{item.description}</p>
        )}
      </div>

      <div className="flex w-[92px] shrink-0 flex-col items-end gap-2">
        <span
          className={cn(
            'rounded-full px-2 py-0.5 text-xs font-medium text-white',
            item.visible ? 'bg-emerald-500' : 'bg-red-500'
          )}
        >
          {item.visible ? 'Visível' : 'Invisível'}
        </span>
        <div className="flex items-center gap-1 rounded-md border border-zinc-200 bg-white p-0.5">
          <IconAction label="Editar">
            <Pencil size={14} />
          </IconAction>
          <IconAction label="Agendamento">
            <Clock size={14} />
          </IconAction>
          <IconAction label="Excluir">
            <Trash2 size={14} />
          </IconAction>
        </div>
      </div>
    </div>
  )
}

function MenusDoCardapio() {
  const menus = [
    {
      id: '1',
      name: 'OFERTAS',
      description: 'Menu exclusivo para promoções',
      icon: Percent,
      canDelete: false,
    },
    {
      id: '2',
      name: 'DESTAQUES',
      description: 'Menu exclusivo para destaques',
      icon: Star,
      canDelete: false,
    },
    {
      id: '3',
      name: 'CARDÁPIO',
      description: null as string | null,
      icon: UtensilsCrossed,
      canDelete: true,
    },
    {
      id: '4',
      name: 'SOBREMESAS',
      description: null,
      icon: CakeSlice,
      canDelete: false,
    },
    {
      id: '5',
      name: 'BEBIDAS',
      description: null,
      icon: CupSoda,
      canDelete: true,
    },
    {
      id: '6',
      name: 'BEBIDAS ALCOÓLICAS',
      description: null,
      icon: Beer,
      canDelete: true,
    },
    {
      id: '7',
      name: 'JOGOS',
      description: null,
      icon: Star,
      canDelete: true,
    },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Menus</h1>
        <button
          type="button"
          className="inline-flex h-9 cursor-pointer items-center gap-1 self-start rounded-md bg-emerald-500 px-3 text-sm font-medium text-white transition-colors hover:bg-emerald-600 sm:self-auto"
        >
          <Plus size={14} />
          Adicionar Novo Menu
        </button>
      </div>

      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
        {menus.map((menu, index) => {
          const Icon = menu.icon
          return (
            <div
              key={menu.id}
              className={cn(
                'flex items-center gap-5 px-4 py-3',
                index < menus.length - 1 && 'border-b border-zinc-100'
              )}
            >
              <button
                type="button"
                className="shrink-0 cursor-grab text-zinc-400 hover:text-zinc-600"
                aria-label="Reordenar"
              >
                <GripVertical size={16} />
              </button>

              <div className="ml-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-white">
                <Icon size={16} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <p className="font-semibold uppercase text-zinc-900">{menu.name}</p>
                  {menu.description && (
                    <p className="text-sm text-zinc-500">{menu.description}</p>
                  )}
                </div>
              </div>

              <div className="flex w-[148px] shrink-0 items-center justify-end gap-2">
                <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-xs font-medium text-white">
                  Visível
                </span>
                <div className="flex w-[84px] items-center justify-end gap-1">
                  <IconAction label="Editar">
                    <Pencil size={14} />
                  </IconAction>
                  <IconAction label="Agendamento">
                    <Clock size={14} />
                  </IconAction>
                  {menu.canDelete ? (
                    <IconAction label="Excluir">
                      <Trash2 size={14} />
                    </IconAction>
                  ) : (
                    <span className="inline-flex h-7 w-7" aria-hidden />
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <button
        type="button"
        className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-emerald-500 text-sm font-medium text-white transition-colors hover:bg-emerald-600"
      >
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-white/70">
          <Plus size={12} />
        </span>
        Adicionar Novo Menu
      </button>
    </div>
  )
}

function CategoriasDoCardapio() {
  const [selectedMenu, setSelectedMenu] = useState('Todas as categorias')

  const categoryMenus = [
    'Todas as categorias',
    'MENU: CARDÁPIO',
    'MENU: JOGOS',
  ]

  const categories = [
    {
      id: '1',
      name: 'PORÇÕES',
      productsCount: 14,
      printer: null as string | null,
      menu: 'MENU: CARDÁPIO',
      visible: true,
      available: true,
    },
    {
      id: '2',
      name: 'ACOMPANHAMENTOS',
      productsCount: 5,
      printer: null,
      menu: 'MENU: CARDÁPIO',
      visible: true,
      available: true,
    },
    {
      id: '3',
      name: 'BURGER DE CARNE',
      productsCount: 5,
      printer: null,
      menu: 'MENU: CARDÁPIO',
      visible: true,
      available: true,
    },
    {
      id: '4',
      name: 'BURGER DE FRANGO',
      productsCount: 5,
      printer: null,
      menu: 'MENU: CARDÁPIO',
      visible: true,
      available: true,
    },
    {
      id: '5',
      name: 'JOGOS',
      productsCount: 13,
      printer: 'MP 4200 III',
      menu: 'MENU: JOGOS',
      visible: true,
      available: true,
    },
  ]

  const filtered = categories.filter(
    (category) =>
      selectedMenu === 'Todas as categorias' || category.menu === selectedMenu
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-3">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Categorias</h1>
          <div className="flex flex-wrap gap-2">
            {categoryMenus.map((menu) => (
              <Pill
                key={menu}
                active={selectedMenu === menu}
                onClick={() => setSelectedMenu(menu)}
              >
                {menu}
              </Pill>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 lg:pt-1">
          <button
            type="button"
            className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-md bg-emerald-500 px-3 text-sm font-medium text-white transition-colors hover:bg-emerald-600"
          >
            <Plus size={14} />
            Adicionar Nova Categoria
          </button>
          <button
            type="button"
            className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-700 transition-colors hover:bg-zinc-50"
          >
            <Filter size={14} />
            Filtro
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
        {filtered.map((category, index) => (
          <div
            key={category.id}
            className={cn(
              'flex items-center gap-3 px-4 py-3',
              index % 2 === 1 && 'bg-zinc-50',
              index < filtered.length - 1 && 'border-b border-zinc-100'
            )}
          >
            <button
              type="button"
              className="shrink-0 cursor-grab text-zinc-400 hover:text-zinc-600"
              aria-label="Reordenar"
            >
              <GripVertical size={16} />
            </button>

            <div className="min-w-0 flex-1">
              <p className="font-semibold uppercase text-zinc-900">{category.name}</p>
              <p className="mt-0.5 text-sm text-zinc-500 sm:hidden">
                {category.printer ? `${category.printer} · ` : ''}
                {category.productsCount} produtos associados
              </p>
            </div>

            <div className="hidden min-w-[180px] text-sm text-zinc-500 sm:block">
              {category.printer && (
                <span className="mr-3 text-zinc-400">{category.printer}</span>
              )}
              {category.productsCount} produtos associados
            </div>

            <div className="flex shrink-0 flex-col items-end gap-2">
              <div className="flex flex-col items-end gap-1">
                {category.visible && (
                  <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-xs font-medium text-white">
                    Visível
                  </span>
                )}
                {category.available && (
                  <span className="rounded-full bg-amber-400 px-2 py-0.5 text-xs font-medium text-white">
                    Disponível
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1 rounded-md border border-zinc-200 bg-white p-0.5">
                <IconAction label="Editar">
                  <Pencil size={14} />
                </IconAction>
                <IconAction label="Agendamento">
                  <Clock size={14} />
                </IconAction>
                <IconAction label="Excluir">
                  <Trash2 size={14} />
                </IconAction>
              </div>
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="px-6 py-12 text-center text-sm text-zinc-400">
            Nenhuma categoria encontrada para este filtro.
          </div>
        )}
      </div>

      <button
        type="button"
        className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-emerald-500 text-sm font-medium text-white transition-colors hover:bg-emerald-600"
      >
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-white/70">
          <Plus size={12} />
        </span>
        Adicionar Nova Categoria
      </button>
    </div>
  )
}

function ProdutosDoCardapio() {
  const [selectedMenu, setSelectedMenu] = useState('Todos os Menus')
  const [selectedCategory, setSelectedCategory] = useState('PORÇÕES')
  const [items, setItems] = useState(MOCK_ITEMS)

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const menuOk =
        selectedMenu === 'Todos os Menus' || item.menu === selectedMenu
      const categoryOk =
        selectedCategory === 'Todas as categorias' ||
        item.category === selectedCategory
      return menuOk && categoryOk
    })
  }, [items, selectedMenu, selectedCategory])

  function toggleRecommend(id: string) {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, recommend: !item.recommend } : item
      )
    )
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
        Itens do cardápio
      </h1>

      {/* Menus */}
      <div className="flex flex-wrap gap-2">
        {MENUS.map((menu) => (
          <Pill
            key={menu}
            active={selectedMenu === menu}
            onClick={() => setSelectedMenu(menu)}
          >
            {menu}
          </Pill>
        ))}
      </div>

      <div className="border-t border-zinc-200" />

      {/* Categorias */}
      <div className="flex flex-wrap items-center gap-2">
        {CATEGORIES.map((category) => (
          <Pill
            key={category}
            active={selectedCategory === category}
            onClick={() => setSelectedCategory(category)}
          >
            {category}
          </Pill>
        ))}
        <button
          type="button"
          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-blue-600 px-3 text-sm font-medium text-white transition-colors hover:bg-blue-700"
        >
          <Plus size={14} />
          Adicionar Categoria
        </button>
      </div>

      {/* Ações */}
      <div className="flex flex-wrap justify-end gap-2">
        <button
          type="button"
          className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-md bg-emerald-500 px-3 text-sm font-medium text-white transition-colors hover:bg-emerald-600"
        >
          <Plus size={14} />
          Adicionar Novo Item
        </button>
        <button
          type="button"
          className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-700 transition-colors hover:bg-zinc-50"
        >
          <Plus size={14} />
          Modelos de Opções
        </button>
        <button
          type="button"
          className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-700 transition-colors hover:bg-zinc-50"
        >
          <Filter size={14} />
          Filtro
        </button>
      </div>

      {/* Lista */}
      <div className="space-y-3">
        {filtered.map((item) => (
          <ProductRow
            key={item.id}
            item={item}
            onToggleRecommend={() => toggleRecommend(item.id)}
          />
        ))}

        {filtered.length === 0 && (
          <div className="rounded-lg border border-zinc-200 bg-white px-6 py-12 text-center text-sm text-zinc-400">
            Nenhum item encontrado para este filtro.
          </div>
        )}
      </div>

      <button
        type="button"
        className="flex h-11 w-full cursor-pointer items-center justify-center gap-1 rounded-md bg-emerald-500 text-sm font-medium text-white transition-colors hover:bg-emerald-600"
      >
        <Plus size={16} />
        Adicionar Novo Item
      </button>
    </div>
  )
}

function Pill({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'h-8 cursor-pointer rounded-full px-3 text-sm font-medium transition-colors',
        active
          ? 'bg-blue-600 text-white'
          : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
      )}
    >
      {children}
    </button>
  )
}

function ProductRow({
  item,
  onToggleRecommend,
}: {
  item: MenuItem
  onToggleRecommend: () => void
}) {
  const [imgError, setImgError] = useState(false)

  return (
    <div className="rounded-lg border border-zinc-200 bg-zinc-50/80 p-3 sm:p-4">
      <div className="flex gap-3">
        <button
          type="button"
          className="mt-1 shrink-0 cursor-grab text-zinc-400 hover:text-zinc-600"
          aria-label="Reordenar"
        >
          <GripVertical size={16} />
        </button>

        {imgError ? (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-md bg-zinc-200 text-xs text-zinc-500 sm:h-20 sm:w-20">
            Sem foto
          </div>
        ) : (
          <img
            src={item.image}
            alt={item.name}
            onError={() => setImgError(true)}
            className="h-16 w-16 shrink-0 rounded-md object-cover sm:h-20 sm:w-20"
          />
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-col gap-3 lg:flex-row lg:justify-between">
            <div className="min-w-0 space-y-1">
              <p className="font-semibold text-zinc-900">{item.name}</p>
              <p className="text-sm text-zinc-500">{item.description}</p>
              {item.modifiers.length > 0 && (
                <div className="space-y-0.5 pt-1">
                  {item.modifiers.map((modifier) => (
                    <p key={modifier} className="text-sm text-zinc-400">
                      {modifier}
                    </p>
                  ))}
                </div>
              )}
            </div>

            <div className="flex shrink-0 flex-col items-start gap-2 lg:items-end">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-zinc-800">{item.price}</span>
                <Eye size={16} className="text-zinc-400" />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {item.visible && (
                  <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-xs font-medium text-white">
                    Visível
                  </span>
                )}
                {item.available && (
                  <span className="rounded-full bg-amber-400 px-2 py-0.5 text-xs font-medium text-white">
                    Disponível
                  </span>
                )}
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-zinc-200 px-2 py-0.5 text-xs text-zinc-600">
                  <input
                    type="checkbox"
                    checked={item.recommend}
                    onChange={onToggleRecommend}
                    className="h-3 w-3 cursor-pointer rounded border-zinc-300"
                  />
                  Recomendar
                </label>
              </div>

              <div className="flex items-center gap-1">
                <IconAction label="Editar">
                  <Pencil size={14} />
                </IconAction>
                <IconAction label="Duplicar">
                  <Copy size={14} />
                </IconAction>
                <IconAction label="Agendamento">
                  <Clock size={14} />
                </IconAction>
                <IconAction label="Opções">
                  <Wine size={14} />
                </IconAction>
                <IconAction label="Excluir">
                  <Trash2 size={14} />
                </IconAction>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function IconAction({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded text-zinc-400 transition-colors hover:bg-zinc-200 hover:text-zinc-700"
    >
      {children}
    </button>
  )
}
