import api from './api'

export interface Restaurant {
  id: string
  name: string
  code: string | null
  cuisine: string | null
  description: string | null
  address: string | null
  show_only_neighborhood: boolean
  services: string[]
  business_age: string | null
  revenue_band: string | null
  staff_band: string | null
  pos_system: string | null
  created_at: string
  updated_at: string
}

export type UpdateRestaurantPayload = Partial<{
  name: string
  cuisine: string | null
  description: string | null
  address: string | null
  show_only_neighborhood: boolean
  services: string[]
  business_age: string | null
  revenue_band: string | null
  staff_band: string | null
  pos_system: string | null
}>

export async function getMyRestaurant(): Promise<Restaurant> {
  const { data } = await api.get<{ restaurant: Restaurant }>('/restaurants/me')
  return data.restaurant
}

export async function updateMyRestaurant(
  payload: UpdateRestaurantPayload
): Promise<Restaurant> {
  const { data } = await api.patch<{ restaurant: Restaurant }>(
    '/restaurants/me',
    payload
  )
  return data.restaurant
}

export interface RestaurantDayHours {
  weekday: number
  is_closed: boolean
  open_time: string
  close_time: string
}

export interface RestaurantHours {
  channel: string
  days: RestaurantDayHours[]
}

export async function getMyRestaurantHours(): Promise<RestaurantHours> {
  const { data } = await api.get<{ hours: RestaurantHours }>('/restaurants/me/hours')
  return data.hours
}

export async function updateMyRestaurantHours(payload: {
  days: RestaurantDayHours[]
  channel?: 'presencial'
}): Promise<RestaurantHours> {
  const { data } = await api.put<{ hours: RestaurantHours }>(
    '/restaurants/me/hours',
    { channel: 'presencial', ...payload }
  )
  return data.hours
}
