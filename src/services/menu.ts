import api from './api'

export type MenuResource =
  | 'menus'
  | 'categories'
  | 'products'
  | 'highlights'
  | 'offers'
  | 'languages'

export interface Menu {
  id: string
  name: string
  description: string | null
  icon: string
  sort_order: number
  is_visible: boolean
  is_system: boolean
}

export interface RestaurantPrinter {
  id: string
  name: string
}

export interface MenuCategory {
  id: string
  menu_id: string
  name: string
  description: string | null
  image_url: string | null
  printer_id: string | null
  printer: string | null
  sort_order: number
  is_visible: boolean
  is_available: boolean
  products_count: number
}

export interface MenuCategorySchedule {
  id: string
  weekday: number
  starts_at: string
  ends_at: string
}

export type MenuSchedule = MenuCategorySchedule
export type MenuProductSchedule = MenuCategorySchedule

export interface MenuProductPairing {
  id: string
  paired_product_id: string
  name: string
  image_url: string | null
  category_name: string | null
  sort_order: number
}

export type MenuSpicyLevel = 'off' | 'mild' | 'medium' | 'hot'

export interface MenuProductImage {
  id: string
  image_url: string
  sort_order: number
}

export interface MenuProductSku {
  id: string
  name: string
  description: string | null
  pdv_code: string | null
  price_cents: number
  is_visible: boolean
  is_optional: boolean
  sort_order: number
  image_url?: string | null
  image_path?: string | null
  linked_product_id?: string | null
  option_groups?: Array<{
    option_group_id: string
    name: string
    is_visible: boolean
  }>
}

export type MenuOptionPriceForm = 'individual' | 'shared'

export interface MenuOptionItem {
  id: string
  name: string
  description: string | null
  erp_code: string | null
  price_cents: number
  image_url: string | null
  is_visible: boolean
  sort_order: number
  linked_option_group_ids: string[]
}

export interface MenuOptionGroup {
  id: string
  name: string
  price_form?: MenuOptionPriceForm
  min_choices?: number
  max_choices?: number
  has_quantity?: boolean
  is_required?: boolean
  optional_as_product?: boolean
  show_detailed?: boolean
  selected_by_default?: boolean
  is_visible?: boolean
  items?: MenuOptionItem[]
}

export interface MenuProductOptionGroup {
  id: string
  option_group_id: string
  name: string
  is_visible: boolean
  sort_order: number
}

export interface MenuProduct {
  id: string
  category_id: string | null
  name: string
  description: string | null
  modifiers: string[]
  price_cents: number
  image_url: string | null
  printer_id: string | null
  min_qty: number
  max_qty: number | null
  block_add_to_cart: boolean
  separate_print: boolean
  is_18_plus: boolean
  is_gluten_free: boolean
  is_lactose_free: boolean
  is_vegetarian: boolean
  is_vegan: boolean
  is_new: boolean
  is_combo: boolean
  is_pizza: boolean
  serves: number | null
  spicy_level: MenuSpicyLevel
  sort_order: number
  is_visible: boolean
  is_available: boolean
  is_recommended: boolean
  images?: MenuProductImage[]
  skus?: MenuProductSku[]
  option_groups?: MenuProductOptionGroup[]
}

export interface MenuHighlight {
  id: string
  eyebrow: string | null
  title: string | null
  description: string | null
  image_url: string | null
  product_id: string | null
  product_name: string | null
  is_proactive: boolean
  sort_order: number
  is_visible: boolean
}

export type MenuHighlightSchedule = MenuCategorySchedule

export interface MenuOffer {
  id: string
  title: string | null
  description: string | null
  image_url: string | null
  product_id: string | null
  product_name: string | null
  sort_order: number
  is_visible: boolean
}

export type MenuOfferSchedule = MenuCategorySchedule

export interface MenuLanguage {
  id: string
  code: string
  name: string
  flag: string
  is_enabled: boolean
  is_default: boolean
  sort_order: number
}

export interface MenuOverview {
  menus: Menu[]
  categories: MenuCategory[]
  products: MenuProduct[]
  highlights: MenuHighlight[]
  offers: MenuOffer[]
  languages: MenuLanguage[]
  printers: RestaurantPrinter[]
  option_groups: MenuOptionGroup[]
  permissions: {
    manage: boolean
  }
}

export const CATEGORY_DESCRIPTION_MAX = 150
export const PRODUCT_DESCRIPTION_MAX = 500
export const PRODUCT_NAME_MAX = 120

export type MenuProductPayload = {
  category_id?: string | null
  name?: string
  description?: string | null
  min_qty?: number
  max_qty?: number | null
  printer_id?: string | null
  block_add_to_cart?: boolean
  separate_print?: boolean
  is_18_plus?: boolean
  is_gluten_free?: boolean
  is_lactose_free?: boolean
  is_vegetarian?: boolean
  is_vegan?: boolean
  is_new?: boolean
  is_combo?: boolean
  is_pizza?: boolean
  serves?: number | null
  spicy_level?: MenuSpicyLevel
  is_recommended?: boolean
  is_visible?: boolean
  is_available?: boolean
  skus?: Array<{
    name: string
    description?: string | null
    pdv_code?: string | null
    price_cents: number
    is_visible?: boolean
    is_optional?: boolean
    linked_product_id?: string | null
    image_path?: string | null
    option_groups?: Array<{ option_group_id: string; is_visible?: boolean }>
  }>
  option_groups?: Array<{ option_group_id: string; is_visible?: boolean }>
}

export async function getMenuOverview(): Promise<MenuOverview> {
  const { data } = await api.get<MenuOverview>('/restaurants/me/menu')
  return data
}

export async function reorderMenuResource(
  resource: MenuResource,
  ids: string[]
): Promise<void> {
  await api.put(`/restaurants/me/menu/${resource}/reorder`, { ids })
}

export async function getMenuProduct(productId: string): Promise<MenuProduct> {
  const { data } = await api.get<{ product: MenuProduct }>(
    `/restaurants/me/menu/products/${productId}`
  )
  return data.product
}

export async function createMenuProduct(
  payload: MenuProductPayload & { name: string }
): Promise<MenuProduct> {
  const { data } = await api.post<{ product: MenuProduct }>(
    '/restaurants/me/menu/products',
    payload
  )
  return data.product
}

export async function updateMenuProduct(
  productId: string,
  payload: MenuProductPayload
): Promise<MenuProduct> {
  const { data } = await api.patch<{ product: MenuProduct }>(
    `/restaurants/me/menu/products/${productId}`,
    payload
  )
  return data.product
}

export async function duplicateMenuProduct(productId: string): Promise<MenuProduct> {
  const { data } = await api.post<{ product: MenuProduct }>(
    `/restaurants/me/menu/products/${productId}/duplicate`
  )
  return data.product
}

export async function getProductSchedules(
  productId: string
): Promise<MenuProductSchedule[]> {
  const { data } = await api.get<{ schedules: MenuProductSchedule[] }>(
    `/restaurants/me/menu/products/${productId}/schedules`
  )
  return data.schedules
}

export async function replaceProductSchedules(
  productId: string,
  schedules: Array<{ weekday: number; starts_at: string; ends_at: string }>
): Promise<MenuProductSchedule[]> {
  const { data } = await api.put<{ schedules: MenuProductSchedule[] }>(
    `/restaurants/me/menu/products/${productId}/schedules`,
    { schedules }
  )
  return data.schedules
}

export async function getProductPairings(
  productId: string
): Promise<MenuProductPairing[]> {
  const { data } = await api.get<{ pairings: MenuProductPairing[] }>(
    `/restaurants/me/menu/products/${productId}/pairings`
  )
  return data.pairings
}

export async function replaceProductPairings(
  productId: string,
  pairedProductIds: string[]
): Promise<MenuProductPairing[]> {
  const { data } = await api.put<{ pairings: MenuProductPairing[] }>(
    `/restaurants/me/menu/products/${productId}/pairings`,
    { paired_product_ids: pairedProductIds }
  )
  return data.pairings
}

export async function uploadMenuProductImage(
  productId: string,
  image: Blob
): Promise<MenuProduct> {
  const { data } = await api.post<{ product: MenuProduct }>(
    `/restaurants/me/menu/products/${productId}/image`,
    image,
    { headers: { 'Content-Type': image.type } }
  )
  return data.product
}

export async function uploadMenuProductSkuImage(
  productId: string,
  skuId: string,
  image: Blob
): Promise<MenuProduct> {
  const { data } = await api.post<{ product: MenuProduct }>(
    `/restaurants/me/menu/products/${productId}/skus/${skuId}/image`,
    image,
    { headers: { 'Content-Type': image.type } }
  )
  return data.product
}

export async function removeMenuProductSkuImage(
  productId: string,
  skuId: string
): Promise<MenuProduct> {
  const { data } = await api.delete<{ product: MenuProduct }>(
    `/restaurants/me/menu/products/${productId}/skus/${skuId}/image`
  )
  return data.product
}

export async function removeMenuProductImage(
  productId: string,
  imageId: string
): Promise<MenuProduct> {
  const { data } = await api.delete<{ product: MenuProduct }>(
    `/restaurants/me/menu/products/${productId}/images/${imageId}`
  )
  return data.product
}

export async function reorderMenuProductImages(
  productId: string,
  ids: string[]
): Promise<MenuProduct> {
  const { data } = await api.put<{ product: MenuProduct }>(
    `/restaurants/me/menu/products/${productId}/images/reorder`,
    { ids }
  )
  return data.product
}

export async function deleteMenuProduct(productId: string): Promise<void> {
  await api.delete(`/restaurants/me/menu/products/${productId}`)
}

export type OptionGroupPayload = {
  name: string
  price_form?: MenuOptionPriceForm
  min_choices?: number
  max_choices?: number
  has_quantity?: boolean
  is_required?: boolean
  optional_as_product?: boolean
  show_detailed?: boolean
  selected_by_default?: boolean
  is_visible?: boolean
  items?: Array<{
    name: string
    description?: string | null
    erp_code?: string | null
    price_cents: number
    is_visible?: boolean
    linked_option_group_ids?: string[]
  }>
}

export async function getOptionGroup(groupId: string): Promise<MenuOptionGroup> {
  const { data } = await api.get<{ option_group: MenuOptionGroup }>(
    `/restaurants/me/menu/option-groups/${groupId}`
  )
  return data.option_group
}

export async function createOptionGroup(
  payload: OptionGroupPayload
): Promise<MenuOptionGroup> {
  const { data } = await api.post<{ option_group: MenuOptionGroup }>(
    '/restaurants/me/menu/option-groups',
    payload
  )
  return data.option_group
}

export async function updateOptionGroup(
  groupId: string,
  payload: Partial<OptionGroupPayload>
): Promise<MenuOptionGroup> {
  const { data } = await api.patch<{ option_group: MenuOptionGroup }>(
    `/restaurants/me/menu/option-groups/${groupId}`,
    payload
  )
  return data.option_group
}

export async function uploadOptionItemImage(
  groupId: string,
  itemId: string,
  image: Blob
): Promise<MenuOptionItem> {
  const { data } = await api.post<{ item: MenuOptionItem }>(
    `/restaurants/me/menu/option-groups/${groupId}/items/${itemId}/image`,
    image,
    { headers: { 'Content-Type': image.type } }
  )
  return data.item
}

export async function duplicateOptionGroup(
  groupId: string
): Promise<MenuOptionGroup> {
  const { data } = await api.post<{ option_group: MenuOptionGroup }>(
    `/restaurants/me/menu/option-groups/${groupId}/duplicate`
  )
  return data.option_group
}

export async function deleteOptionGroup(groupId: string): Promise<void> {
  await api.delete(`/restaurants/me/menu/option-groups/${groupId}`)
}

export async function updateMenuLanguage(
  languageId: string,
  payload: { is_enabled: boolean }
): Promise<MenuLanguage> {
  const { data } = await api.patch<{ language: MenuLanguage }>(
    `/restaurants/me/menu/languages/${languageId}`,
    payload
  )
  return data.language
}

export async function createMenu(payload: {
  name: string
  icon: string
  description?: string | null
}): Promise<Menu> {
  const { data } = await api.post<{ menu: Menu }>('/restaurants/me/menu/menus', payload)
  return data.menu
}

export async function updateMenu(
  menuId: string,
  payload: {
    name?: string
    icon?: string
    description?: string | null
    is_visible?: boolean
  }
): Promise<Menu> {
  const { data } = await api.patch<{ menu: Menu }>(
    `/restaurants/me/menu/menus/${menuId}`,
    payload
  )
  return data.menu
}

export async function deleteMenu(menuId: string): Promise<void> {
  await api.delete(`/restaurants/me/menu/menus/${menuId}`)
}

export async function getMenuSchedules(menuId: string): Promise<MenuSchedule[]> {
  const { data } = await api.get<{ schedules: MenuSchedule[] }>(
    `/restaurants/me/menu/menus/${menuId}/schedules`
  )
  return data.schedules
}

export async function replaceMenuSchedules(
  menuId: string,
  schedules: Array<{ weekday: number; starts_at: string; ends_at: string }>
): Promise<MenuSchedule[]> {
  const { data } = await api.put<{ schedules: MenuSchedule[] }>(
    `/restaurants/me/menu/menus/${menuId}/schedules`,
    { schedules }
  )
  return data.schedules
}

export async function createMenuHighlight(payload: {
  title: string
  description?: string | null
  product_id?: string | null
  is_visible?: boolean
  is_proactive?: boolean
}): Promise<MenuHighlight> {
  const { data } = await api.post<{ highlight: MenuHighlight }>(
    '/restaurants/me/menu/highlights',
    payload
  )
  return data.highlight
}

export async function updateMenuHighlight(
  highlightId: string,
  payload: {
    title?: string
    description?: string | null
    product_id?: string | null
    is_visible?: boolean
    is_proactive?: boolean
  }
): Promise<MenuHighlight> {
  const { data } = await api.patch<{ highlight: MenuHighlight }>(
    `/restaurants/me/menu/highlights/${highlightId}`,
    payload
  )
  return data.highlight
}

export async function deleteMenuHighlight(highlightId: string): Promise<void> {
  await api.delete(`/restaurants/me/menu/highlights/${highlightId}`)
}

export async function uploadMenuHighlightImage(
  highlightId: string,
  image: Blob
): Promise<MenuHighlight> {
  const { data } = await api.post<{ highlight: MenuHighlight }>(
    `/restaurants/me/menu/highlights/${highlightId}/image`,
    image,
    { headers: { 'Content-Type': image.type } }
  )
  return data.highlight
}

export async function removeMenuHighlightImage(
  highlightId: string
): Promise<MenuHighlight> {
  const { data } = await api.delete<{ highlight: MenuHighlight }>(
    `/restaurants/me/menu/highlights/${highlightId}/image`
  )
  return data.highlight
}

export async function getHighlightSchedules(
  highlightId: string
): Promise<MenuHighlightSchedule[]> {
  const { data } = await api.get<{ schedules: MenuHighlightSchedule[] }>(
    `/restaurants/me/menu/highlights/${highlightId}/schedules`
  )
  return data.schedules
}

export async function replaceHighlightSchedules(
  highlightId: string,
  schedules: Array<{ weekday: number; starts_at: string; ends_at: string }>
): Promise<MenuHighlightSchedule[]> {
  const { data } = await api.put<{ schedules: MenuHighlightSchedule[] }>(
    `/restaurants/me/menu/highlights/${highlightId}/schedules`,
    { schedules }
  )
  return data.schedules
}

export async function createMenuOffer(payload: {
  product_id?: string | null
  is_visible?: boolean
}): Promise<MenuOffer> {
  const { data } = await api.post<{ offer: MenuOffer }>(
    '/restaurants/me/menu/offers',
    payload
  )
  return data.offer
}

export async function updateMenuOffer(
  offerId: string,
  payload: {
    product_id?: string | null
    is_visible?: boolean
  }
): Promise<MenuOffer> {
  const { data } = await api.patch<{ offer: MenuOffer }>(
    `/restaurants/me/menu/offers/${offerId}`,
    payload
  )
  return data.offer
}

export async function deleteMenuOffer(offerId: string): Promise<void> {
  await api.delete(`/restaurants/me/menu/offers/${offerId}`)
}

export async function uploadMenuOfferImage(
  offerId: string,
  image: Blob
): Promise<MenuOffer> {
  const { data } = await api.post<{ offer: MenuOffer }>(
    `/restaurants/me/menu/offers/${offerId}/image`,
    image,
    { headers: { 'Content-Type': image.type } }
  )
  return data.offer
}

export async function removeMenuOfferImage(offerId: string): Promise<MenuOffer> {
  const { data } = await api.delete<{ offer: MenuOffer }>(
    `/restaurants/me/menu/offers/${offerId}/image`
  )
  return data.offer
}

export async function getOfferSchedules(
  offerId: string
): Promise<MenuOfferSchedule[]> {
  const { data } = await api.get<{ schedules: MenuOfferSchedule[] }>(
    `/restaurants/me/menu/offers/${offerId}/schedules`
  )
  return data.schedules
}

export async function replaceOfferSchedules(
  offerId: string,
  schedules: Array<{ weekday: number; starts_at: string; ends_at: string }>
): Promise<MenuOfferSchedule[]> {
  const { data } = await api.put<{ schedules: MenuOfferSchedule[] }>(
    `/restaurants/me/menu/offers/${offerId}/schedules`,
    { schedules }
  )
  return data.schedules
}

export async function createMenuCategory(payload: {
  name: string
  menu_id: string
  description?: string | null
  printer_id?: string | null
}): Promise<MenuCategory> {
  const { data } = await api.post<{ category: MenuCategory }>(
    '/restaurants/me/menu/categories',
    payload
  )
  return data.category
}

export async function updateMenuCategory(
  categoryId: string,
  payload: {
    name?: string
    menu_id?: string
    description?: string | null
    printer_id?: string | null
    is_visible?: boolean
    is_available?: boolean
  }
): Promise<MenuCategory> {
  const { data } = await api.patch<{ category: MenuCategory }>(
    `/restaurants/me/menu/categories/${categoryId}`,
    payload
  )
  return data.category
}

export async function uploadMenuCategoryImage(
  categoryId: string,
  image: Blob
): Promise<MenuCategory> {
  const { data } = await api.post<{ category: MenuCategory }>(
    `/restaurants/me/menu/categories/${categoryId}/image`,
    image,
    { headers: { 'Content-Type': image.type } }
  )
  return data.category
}

export async function removeMenuCategoryImage(
  categoryId: string
): Promise<MenuCategory> {
  const { data } = await api.delete<{ category: MenuCategory }>(
    `/restaurants/me/menu/categories/${categoryId}/image`
  )
  return data.category
}

export async function deleteMenuCategory(categoryId: string): Promise<void> {
  await api.delete(`/restaurants/me/menu/categories/${categoryId}`)
}

export async function getCategorySchedules(
  categoryId: string
): Promise<MenuCategorySchedule[]> {
  const { data } = await api.get<{ schedules: MenuCategorySchedule[] }>(
    `/restaurants/me/menu/categories/${categoryId}/schedules`
  )
  return data.schedules
}

export async function replaceCategorySchedules(
  categoryId: string,
  schedules: Array<{ weekday: number; starts_at: string; ends_at: string }>
): Promise<MenuCategorySchedule[]> {
  const { data } = await api.put<{ schedules: MenuCategorySchedule[] }>(
    `/restaurants/me/menu/categories/${categoryId}/schedules`,
    { schedules }
  )
  return data.schedules
}
