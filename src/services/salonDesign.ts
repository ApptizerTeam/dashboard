import api from '@/services/api'

export type DesignThemeId =
  | 'dark'
  | 'light'
  | 'wood'
  | 'healthy'
  | 'bread'
  | 'calm-sea'
  | 'dark-brick'
  | 'red-food'
  | 'gray-concrete'
  | 'purple-night'
  | 'summer'

export interface DesignPhoto {
  id: string
  url: string
  sort_order: number
}

export interface SalonDesignSettings {
  theme_id: DesignThemeId
  qr_theme: 'light' | 'dark' | 'system'
  order_reader_theme: 'light' | 'dark'
  primary_color: string
  logo_url: string | null
  logo_margin_tablet: number
  layout_columns: 1 | 2
  list_image_animation_enabled: boolean
  menu_layout: 'single' | 'multiple'
  banner_url: string | null
  about_name: string | null
  about_biography: string | null
  featured_photos: DesignPhoto[]
  other_photos: DesignPhoto[]
}

export type SalonDesignPatch = Partial<
  Pick<
    SalonDesignSettings,
    | 'theme_id'
    | 'qr_theme'
    | 'order_reader_theme'
    | 'primary_color'
    | 'logo_margin_tablet'
    | 'layout_columns'
    | 'list_image_animation_enabled'
    | 'menu_layout'
    | 'about_name'
    | 'about_biography'
  >
>

export async function getSalonDesignSettings(): Promise<SalonDesignSettings> {
  const { data } = await api.get<{ settings: SalonDesignSettings }>(
    '/restaurants/me/salon/design'
  )
  return data.settings
}

export async function updateSalonDesignSettings(
  patch: SalonDesignPatch
): Promise<SalonDesignSettings> {
  const { data } = await api.patch<{ settings: SalonDesignSettings }>(
    '/restaurants/me/salon/design',
    patch
  )
  return data.settings
}

export async function uploadSalonDesignLogo(
  image: Blob
): Promise<SalonDesignSettings> {
  const { data } = await api.post<{ settings: SalonDesignSettings }>(
    '/restaurants/me/salon/design/logo',
    image,
    { headers: { 'Content-Type': image.type || 'image/webp' } }
  )
  return data.settings
}

export async function deleteSalonDesignLogo(): Promise<SalonDesignSettings> {
  const { data } = await api.delete<{ settings: SalonDesignSettings }>(
    '/restaurants/me/salon/design/logo'
  )
  return data.settings
}

export async function uploadSalonDesignBanner(
  image: Blob
): Promise<SalonDesignSettings> {
  const { data } = await api.post<{ settings: SalonDesignSettings }>(
    '/restaurants/me/salon/design/banner',
    image,
    { headers: { 'Content-Type': image.type || 'image/webp' } }
  )
  return data.settings
}

export async function deleteSalonDesignBanner(): Promise<SalonDesignSettings> {
  const { data } = await api.delete<{ settings: SalonDesignSettings }>(
    '/restaurants/me/salon/design/banner'
  )
  return data.settings
}

export async function uploadSalonDesignPhoto(
  kind: 'featured' | 'other',
  image: Blob
): Promise<SalonDesignSettings> {
  const { data } = await api.post<{ settings: SalonDesignSettings }>(
    `/restaurants/me/salon/design/photos?kind=${kind}`,
    image,
    { headers: { 'Content-Type': image.type || 'image/webp' } }
  )
  return data.settings
}

export async function deleteSalonDesignPhoto(
  photoId: string
): Promise<SalonDesignSettings> {
  const { data } = await api.delete<{ settings: SalonDesignSettings }>(
    `/restaurants/me/salon/design/photos/${photoId}`
  )
  return data.settings
}
