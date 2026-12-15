import api from '@/services/api'

export interface SalonDevice {
  id: string
  local_label: string | null
  device_name: string | null
  app_version: string | null
  ip_address: string | null
  network_name: string | null
  battery_pct: number | null
  wifi_status: 'online' | 'offline'
  wifi_signal_pct: number | null
  tablet_time: string | null
  last_seen_at: string | null
  status: 'active' | 'revoked'
  revoked_at: string | null
  outdated: boolean
}

export interface SalonDevicesResponse {
  devices: SalonDevice[]
  tablets: number
  outdated: number
  seats_limit: number
  seats_used: number
  seats_available: number
  latest_app_version: string
}

export interface SalonDeviceAccess {
  token: string
  qr_payload: string
  /** QR Android Enterprise — Device Owner sem USB (tablet limpo). */
  kiosk_setup_qr_payload: string | null
  download_url: string | null
  /** Instalador Windows do Apptizer Local (PC do salão). */
  local_installer_url?: string | null
  local_installer_version?: string
  latest_app_version: string
  seats_limit: number
  seats_used: number
  seats_available: number
}

export async function listSalonDevices(): Promise<SalonDevicesResponse> {
  const { data } = await api.get<SalonDevicesResponse>(
    '/restaurants/me/salon/devices'
  )
  return data
}

export async function deleteSalonDevice(deviceId: string): Promise<void> {
  await api.delete(`/restaurants/me/salon/devices/${deviceId}`)
}

export async function getSalonDeviceAccess(): Promise<SalonDeviceAccess> {
  const { data } = await api.get<SalonDeviceAccess>(
    '/restaurants/me/salon/device-access'
  )
  return data
}

export async function rotateSalonDeviceAccess(): Promise<SalonDeviceAccess> {
  const { data } = await api.post<SalonDeviceAccess>(
    '/restaurants/me/salon/device-access/rotate'
  )
  return data
}

export interface LocalGatewayStatus {
  configured: boolean
  token_prefix: string | null
  enabled: boolean
}

export interface LocalGatewayRotateResult {
  token: string
  token_prefix: string
  hint: string
}

export async function getLocalGatewayStatus(): Promise<LocalGatewayStatus> {
  const { data } = await api.get<LocalGatewayStatus>(
    '/restaurants/me/salon/local-gateway'
  )
  return data
}

export async function rotateLocalGatewayToken(): Promise<LocalGatewayRotateResult> {
  const { data } = await api.post<LocalGatewayRotateResult>(
    '/restaurants/me/salon/local-gateway/rotate'
  )
  return data
}

export async function getConsumerIntegrationStatus(): Promise<LocalGatewayStatus> {
  const { data } = await api.get<LocalGatewayStatus>(
    '/restaurants/me/salon/consumer-integration'
  )
  return data
}

export async function rotateConsumerIntegrationToken(): Promise<LocalGatewayRotateResult> {
  const { data } = await api.post<LocalGatewayRotateResult>(
    '/restaurants/me/salon/consumer-integration/rotate'
  )
  return data
}
