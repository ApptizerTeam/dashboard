import { useEffect, useState } from 'react'
import { Copy, Monitor, Trash2 } from 'lucide-react'
import { toast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import {
  deleteSalonDevice,
  getSalonDeviceAccess,
  listSalonDevices,
  type SalonDevice,
  type SalonDeviceAccess,
  type SalonDevicesResponse,
} from '@/services/salonDevices'

function formatTabletTime(value: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

function dash(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—'
  return String(value)
}

function qrImageUrl(payload: string): string {
  return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=10&data=${encodeURIComponent(payload)}`
}

function isMockDeviceId(id: string): boolean {
  return id.startsWith('mock-')
}

function buildDevicesResponse(devices: SalonDevice[]): SalonDevicesResponse {
  return {
    devices,
    tablets: devices.length,
    outdated: devices.filter((device) => device.outdated).length,
    latest_app_version: '2.10.6',
  }
}

/** Dados visuais enquanto não há tablets reais vinculados. */
const MOCK_DEVICES: SalonDevice[] = [
  {
    id: 'mock-01',
    local_label: '01',
    device_name: 'Samsung SM-X133',
    app_version: '2.10.6',
    ip_address: '192.168.1.28',
    network_name: 'Crunchy 5g ADM',
    battery_pct: 73,
    wifi_status: 'offline',
    wifi_signal_pct: 80,
    tablet_time: '2026-09-12T22:36:00',
    last_seen_at: '2026-09-12T22:36:00',
    outdated: false,
  },
  {
    id: 'mock-03',
    local_label: '03',
    device_name: 'Samsung SM-X133',
    app_version: '2.10.6',
    ip_address: '192.168.1.24',
    network_name: 'Crunchy 5g ADM',
    battery_pct: 64,
    wifi_status: 'offline',
    wifi_signal_pct: 65,
    tablet_time: '2026-09-12T22:57:00',
    last_seen_at: '2026-09-12T22:57:00',
    outdated: false,
  },
  {
    id: 'mock-12',
    local_label: '12',
    device_name: 'Samsung SM-X133',
    app_version: '2.10.6',
    ip_address: '192.168.1.25',
    network_name: 'Crunchy 5g ADM',
    battery_pct: 53,
    wifi_status: 'offline',
    wifi_signal_pct: 60,
    tablet_time: '2026-09-12T21:49:00',
    last_seen_at: '2026-09-12T21:49:00',
    outdated: false,
  },
  {
    id: 'mock-02',
    local_label: '02',
    device_name: 'Samsung SM-X133',
    app_version: '2.10.6',
    ip_address: '192.168.1.38',
    network_name: 'Crunchy 5g ADM',
    battery_pct: 77,
    wifi_status: 'offline',
    wifi_signal_pct: 75,
    tablet_time: '2026-09-12T23:00:00',
    last_seen_at: '2026-09-12T23:00:00',
    outdated: false,
  },
  {
    id: 'mock-05',
    local_label: '05',
    device_name: 'Samsung SM-X133',
    app_version: '2.10.6',
    ip_address: '192.168.1.23',
    network_name: 'Crunchy 2.4g ADM',
    battery_pct: 28,
    wifi_status: 'offline',
    wifi_signal_pct: 85,
    tablet_time: '2026-09-12T22:42:00',
    last_seen_at: '2026-09-12T22:42:00',
    outdated: false,
  },
  {
    id: 'mock-09',
    local_label: '09',
    device_name: 'Samsung SM-X133',
    app_version: '2.10.6',
    ip_address: '192.168.1.31',
    network_name: 'Crunchy 5g ADM',
    battery_pct: 81,
    wifi_status: 'offline',
    wifi_signal_pct: 70,
    tablet_time: '2026-09-12T22:51:00',
    last_seen_at: '2026-09-12T22:51:00',
    outdated: false,
  },
  {
    id: 'mock-04',
    local_label: '04',
    device_name: 'Samsung SM-X133',
    app_version: '2.10.6',
    ip_address: '192.168.1.19',
    network_name: 'Crunchy 5g ADM',
    battery_pct: 45,
    wifi_status: 'offline',
    wifi_signal_pct: 58,
    tablet_time: '2026-09-12T22:18:00',
    last_seen_at: '2026-09-12T22:18:00',
    outdated: false,
  },
  {
    id: 'mock-08',
    local_label: '08',
    device_name: 'Samsung SM-X133',
    app_version: '2.10.6',
    ip_address: '192.168.1.42',
    network_name: 'Crunchy 2.4g ADM',
    battery_pct: 92,
    wifi_status: 'offline',
    wifi_signal_pct: 90,
    tablet_time: '2026-09-12T23:05:00',
    last_seen_at: '2026-09-12T23:05:00',
    outdated: false,
  },
  {
    id: 'mock-07',
    local_label: '07',
    device_name: 'Samsung SM-X133',
    app_version: '2.10.6',
    ip_address: '192.168.1.27',
    network_name: 'Crunchy 5g ADM',
    battery_pct: 36,
    wifi_status: 'offline',
    wifi_signal_pct: 62,
    tablet_time: '2026-09-12T21:55:00',
    last_seen_at: '2026-09-12T21:55:00',
    outdated: false,
  },
]

export default function GestaoDispositivos() {
  const [loading, setLoading] = useState(true)
  const [devicesData, setDevicesData] = useState<SalonDevicesResponse | null>(
    null
  )
  const [access, setAccess] = useState<SalonDeviceAccess | null>(null)
  const [pendingDelete, setPendingDelete] = useState<SalonDevice | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setLoading(true)
      try {
        const [devices, deviceAccess] = await Promise.all([
          listSalonDevices(),
          getSalonDeviceAccess(),
        ])
        if (!cancelled) {
          setDevicesData(
            devices.devices.length > 0
              ? devices
              : buildDevicesResponse(MOCK_DEVICES)
          )
          setAccess(deviceAccess)
        }
      } catch {
        if (!cancelled) {
          setDevicesData(buildDevicesResponse(MOCK_DEVICES))
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  async function confirmDelete() {
    if (!pendingDelete) return
    setDeleting(true)
    try {
      if (!isMockDeviceId(pendingDelete.id)) {
        await deleteSalonDevice(pendingDelete.id)
      }
      setDevicesData((current) => {
        if (!current) return current
        return buildDevicesResponse(
          current.devices.filter((d) => d.id !== pendingDelete.id)
        )
      })
      toast.success('Dispositivo removido.')
      setPendingDelete(null)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Erro ao remover dispositivo.'))
    } finally {
      setDeleting(false)
    }
  }

  async function copyToken() {
    if (!access?.token) return
    try {
      await navigator.clipboard.writeText(access.token)
      toast.success('Token copiado.')
    } catch {
      toast.error('Não foi possível copiar o token.')
    }
  }

  function handleDownload() {
    if (!access?.download_url) {
      toast.error('Link de download ainda não configurado.')
      return
    }
    window.open(access.download_url, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-semibold tracking-tight text-zinc-900">
        Gestão de Dispositivos
      </h2>

      <AccessPanel
        loading={loading}
        access={access}
        onCopyToken={() => {
          void copyToken()
        }}
        onDownload={handleDownload}
      />

      <DevicesPanel
        loading={loading}
        data={devicesData}
        onDelete={(device) => setPendingDelete(device)}
      />

      {pendingDelete && (
        <ConfirmDialog
          title="Remover dispositivo"
          message={
            <>
              Remover{' '}
              <span className="font-medium">
                {pendingDelete.device_name ||
                  pendingDelete.local_label ||
                  'este dispositivo'}
              </span>
              ? Ele precisará autenticar novamente para voltar a funcionar.
            </>
          }
          confirmLabel="REMOVER"
          busy={deleting}
          onCancel={() => {
            if (!deleting) setPendingDelete(null)
          }}
          onConfirm={() => {
            void confirmDelete()
          }}
        />
      )}
    </div>
  )
}

function AccessPanel({
  loading,
  access,
  onCopyToken,
  onDownload,
}: {
  loading: boolean
  access: SalonDeviceAccess | null
  onCopyToken: () => void
  onDownload: () => void
}) {
  if (loading && !access) {
    return (
      <div className="rounded-lg border border-zinc-200 bg-white px-6 py-10 text-center text-sm text-zinc-500 shadow-sm">
        Carregando...
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm">
      <div className="grid lg:grid-cols-2">
        <section className="flex flex-col justify-between border-b border-zinc-200 p-6 lg:border-b-0 lg:border-r">
          <div>
            <h3 className="text-base font-semibold text-zinc-900">
              Baixe o aplicativo para iniciar a configuração
            </h3>
            <p className="mt-3 flex items-center gap-2 text-sm text-zinc-500">
              <Monitor size={16} className="shrink-0 text-zinc-400" />
              Compatível apenas com sistema Android
            </p>
          </div>
          <div className="mt-8">
            <Button
              type="button"
              onClick={onDownload}
              className="h-10 cursor-pointer bg-indigo-600 px-5 text-white hover:bg-indigo-700"
            >
              Baixar aplicativo
            </Button>
          </div>
        </section>

        <section className="p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <div className="mx-auto shrink-0 sm:mx-0">
              {access?.qr_payload ? (
                <img
                  src={qrImageUrl(access.qr_payload)}
                  alt="QR Code de autenticação"
                  width={180}
                  height={180}
                  className="h-[180px] w-[180px]"
                />
              ) : (
                <div className="flex h-[180px] w-[180px] items-center justify-center bg-zinc-50 text-xs text-zinc-400">
                  QR
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-3">
              <h3 className="text-base font-semibold text-zinc-900">
                QR Code de autenticação
              </h3>
              <p className="text-sm leading-relaxed text-zinc-500">
                Utilize a opção &apos;Logar com QR Code&apos; e escaneie para
                autenticar seu acesso nos dispositivos.
              </p>
              <div className="flex items-center gap-2 rounded-md bg-indigo-50 px-3 py-2.5">
                <p className="min-w-0 flex-1 truncate text-sm text-zinc-800">
                  <span className="font-medium">Token:</span>{' '}
                  <span className="font-mono text-[13px]">
                    {access?.token ?? '—'}
                  </span>
                </p>
                <button
                  type="button"
                  aria-label="Copiar token"
                  onClick={onCopyToken}
                  disabled={!access?.token}
                  className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-indigo-600 hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Copy size={16} />
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

function DevicesPanel({
  loading,
  data,
  onDelete,
}: {
  loading: boolean
  data: SalonDevicesResponse | null
  onDelete: (device: SalonDevice) => void
}) {
  if (loading && !data) {
    return null
  }

  const devices = data?.devices ?? []

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h3 className="text-lg font-semibold text-zinc-900">Dispositivos</h3>
        <div className="flex flex-wrap gap-4 text-sm text-zinc-600">
          <span>
            Tablets:{' '}
            <span className="font-medium text-zinc-900">{data?.tablets ?? 0}</span>
          </span>
          <span>
            Desatualizados:{' '}
            <span className="font-medium text-zinc-900">
              {data?.outdated ?? 0}
            </span>
          </span>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm">
        {devices.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-sm font-medium text-zinc-800">
              Nenhum dispositivo cadastrado
            </p>
            <p className="mx-auto mt-1 max-w-md text-sm text-zinc-500">
              Baixe o app Android e autentique com o QR Code acima para vincular
              tablets ao salão.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200 text-[11px] uppercase tracking-wide text-zinc-500">
                  <th className="px-3 py-3 text-left font-medium whitespace-nowrap">
                    Local
                  </th>
                  <th className="px-3 py-3 text-left font-medium whitespace-nowrap">
                    Dispositivo
                  </th>
                  <th className="px-3 py-3 text-left font-medium whitespace-nowrap">
                    Versão do app
                  </th>
                  <th className="px-3 py-3 text-left font-medium whitespace-nowrap">
                    IP
                  </th>
                  <th className="px-3 py-3 text-left font-medium whitespace-nowrap">
                    Rede
                  </th>
                  <th className="px-3 py-3 text-left font-medium whitespace-nowrap">
                    Bateria (%)
                  </th>
                  <th className="px-3 py-3 text-left font-medium whitespace-nowrap">
                    Wi-Fi
                  </th>
                  <th className="px-3 py-3 text-left font-medium whitespace-nowrap">
                    Wi-Fi (%)
                  </th>
                  <th className="px-3 py-3 text-left font-medium whitespace-nowrap">
                    Hora tablet
                  </th>
                  <th className="px-3 py-3 text-left font-medium whitespace-nowrap">
                    Atualizar versão app
                  </th>
                  <th className="px-3 py-3 text-right font-medium whitespace-nowrap">
                    <span className="sr-only">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {devices.map((device, index) => (
                  <tr
                    key={device.id}
                    className={cn(
                      'border-b border-zinc-100 last:border-0',
                      index % 2 === 1 && 'bg-zinc-50/80'
                    )}
                  >
                    <td className="px-3 py-3 whitespace-nowrap text-zinc-800">
                      {dash(device.local_label)}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-zinc-800">
                      {dash(device.device_name)}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-zinc-800">
                      {dash(device.app_version)}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-zinc-800">
                      {dash(device.ip_address)}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-zinc-800">
                      {dash(device.network_name)}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-zinc-800">
                      {dash(device.battery_pct)}
                    </td>
                    <td
                      className={cn(
                        'px-3 py-3 whitespace-nowrap',
                        device.wifi_status === 'online'
                          ? 'text-emerald-600'
                          : 'text-indigo-600'
                      )}
                    >
                      {device.wifi_status === 'online' ? 'Online' : 'Offline'}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-zinc-800">
                      {dash(device.wifi_signal_pct)}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-zinc-800">
                      {formatTabletTime(device.tablet_time)}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      {device.outdated ? (
                        <button
                          type="button"
                          onClick={() =>
                            toast.info(
                              'Solicite a atualização pelo app no tablet.'
                            )
                          }
                          className="cursor-pointer text-sm font-medium text-indigo-600 hover:text-indigo-700"
                        >
                          Atualizar
                        </button>
                      ) : null}
                    </td>
                    <td className="px-3 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        aria-label="Remover dispositivo"
                        onClick={() => onDelete(device)}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-zinc-200 text-zinc-500 hover:bg-zinc-50 hover:text-red-600"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  )
}
