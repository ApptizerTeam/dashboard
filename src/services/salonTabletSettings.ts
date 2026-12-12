import api from '@/services/api'

export interface SalonTabletSettings {
  call_waiter_enabled: boolean
  about_page_enabled: boolean
  ask_party_size_enabled: boolean
  highlights_page_enabled: boolean
  table_tabs_enabled: boolean
  grouped_orders_enabled: boolean
  lock_tablet_after_close_enabled: boolean
  highlight_prices_enabled: boolean
  search_bar_enabled: boolean
  full_product_description_enabled: boolean
  cross_category_scroll_enabled: boolean
  order_product_qty_limit_enabled: boolean
  order_product_qty_min: number
  order_product_qty_max: number
  product_notes_enabled: boolean
  currency_symbol_enabled: boolean

  collect_crm_data_enabled: boolean
  google_review_boost_enabled: boolean
  google_review_url: string | null

  my_account_page_enabled: boolean
  close_account_button_enabled: boolean

  couvert_enabled: boolean
  couvert_cents: number
  cart_max_items: number
  limit_per_product_enabled: boolean
  cart_total_enabled: boolean

  screen_brightness: number
  power_saving_enabled: boolean

  waiter_call_locations: string[]
  waiter_call_reasons: Array<{ id: string; label: string }>
  waiter_call_extra_items: Array<{ id: string; label: string }>

  welcome_message: string | null
  auto_return_seconds: number
  idle_lock_seconds: number
  proactive_survey_enabled: boolean
  /** Somente leitura: senha do dono já definida. */
  owner_pin_configured: boolean
}

export type SalonTabletSettingsPatch = Partial<
  Omit<SalonTabletSettings, 'owner_pin_configured'>
> & {
  /** Nova senha (4–12 dígitos). null remove. */
  owner_pin?: string | null
}

export async function getSalonTabletSettings(): Promise<SalonTabletSettings> {
  const { data } = await api.get<{ settings: SalonTabletSettings }>(
    '/restaurants/me/salon/tablet-settings'
  )
  return data.settings
}

export async function updateSalonTabletSettings(
  patch: SalonTabletSettingsPatch
): Promise<SalonTabletSettings> {
  const { data } = await api.patch<{ settings: SalonTabletSettings }>(
    '/restaurants/me/salon/tablet-settings',
    patch
  )
  return data.settings
}
