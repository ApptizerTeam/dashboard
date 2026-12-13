import { useEffect, useState } from 'react'
import { Copy, Monitor, RefreshCw, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from '@/lib/toast'
import { getApiErrorMessage } from '@/lib/api-error'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import {
  deleteSalonDevice,
  getSalonDeviceAccess,
  listSalonDevices,
  rotateSalonDeviceAccess,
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

export default function GestaoDispositivos() {
  const [loading, setLoading] = useState(true)
  const [devicesData, setDevicesData] = useState<SalonDevicesResponse | null>(
    null
  )
  const [access, setAccess] = useState<SalonDeviceAccess | null>(null)
  const [pendingRevoke, setPendingRevoke] = useState<SalonDevice | null>(null)
  const [revoking, setRevoking] = useState(false)
  const [rotating, setRotating] = useState(false)
  const [pendingRotate, setPendingRotate] = useState(false)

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
          setDevicesData(devices)
          setAccess(deviceAccess)
        }
      } catch (error) {
        if (!cancelled) {
          setDevicesData(null)
          toast.error(
            getApiErrorMessage(error, 'Não foi possível carregar os dispositivos.')
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  async function confirmRevoke() {
    if (!pendingRevoke) return
    setRevoking(true)
    try {
      await deleteSalonDevice(pendingRevoke.id)
      setDevicesData((current) => {
        if (!current) return current
        const devices = current.devices.map((device) =>
          device.id === pendingRevoke.id
            ? {
                ...device,
                status: 'revoked' as const,
                revoked_at: new Date().toISOString(),
                wifi_status: 'offline' as const,
              }
            : device
        )
        const seatsUsed = devices.filter((d) => d.status === 'active').length
        return {
          ...current,
          devices,
          tablets: seatsUsed,
          seats_used: seatsUsed,
          seats_available: Math.max(0, current.seats_limit - seatsUsed),
          outdated: devices.filter((d) => d.status === 'active' && d.outdated)
            .length,
        }
      })
      setAccess((current) =>
        current
          ? {
              ...current,
              seats_used: Math.max(0, current.seats_used - 1),
              seats_available: current.seats_available + 1,
            }
          : current
      )
      toast.success('Dispositivo revogado. Assento liberado.')
      setPendingRevoke(null)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Erro ao revogar dispositivo.'))
    } finally {
      setRevoking(false)
    }
  }

  async function confirmRotate() {
    setRotating(true)
    try {
      const next = await rotateSalonDeviceAccess()
      setAccess(next)
      toast.success('Novo QR Code gerado. O anterior não ativa mais tablets.')
      setPendingRotate(false)
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Não foi possível renovar o token.'))
    } finally {
      setRotating(false)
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

  const seatsLimit = devicesData?.seats_limit ?? access?.seats_limit ?? 0
  const seatsUsed = devicesData?.seats_used ?? access?.seats_used ?? 0
  const seatsAvailable =
    devicesData?.seats_available ?? access?.seats_available ?? 0

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <h2 className="text-xl font-semibold tracking-tight text-zinc-900">
          Gestão de Dispositivos
        </h2>
        <div className="flex flex-wrap gap-4 text-sm text-zinc-600">
          <span>
            Assentos:{' '}
            <span className="font-medium text-zinc-900">
              {seatsUsed}/{seatsLimit}
            </span>
          </span>
          <span>
            Livres:{' '}
            <span className="font-medium text-zinc-900">{seatsAvailable}</span>
          </span>
          {seatsLimit <= 0 ? (
            <Link
              to="/dashboard/loja/planos"
              className="font-medium text-indigo-600 hover:text-indigo-700"
            >
              Contratar tablets
            </Link>
          ) : null}
        </div>
      </div>

      <AccessPanel
        loading={loading}
        access={access}
        seatsAvailable={seatsAvailable}
        onCopyToken={() => {
          void copyToken()
        }}
        onDownload={handleDownload}
        onRotate={() => setPendingRotate(true)}
      />

      <DevicesPanel
        loading={loading}
        data={devicesData}
        onRevoke={(device) => setPendingRevoke(device)}
      />

      {pendingRevoke && (
        <ConfirmDialog
          title="Revogar dispositivo"
          message={
            <>
              Revogar{' '}
              <span className="font-medium">
                {pendingRevoke.device_name ||
                  pendingRevoke.local_label ||
                  'este dispositivo'}
              </span>
              ? O tablet para de funcionar na hora e o assento volta a ficar
              livre para outro aparelho.
            </>
          }
          confirmLabel="REVOGAR"
          busy={revoking}
          onCancel={() => {
            if (!revoking) setPendingRevoke(null)
          }}
          onConfirm={() => {
            void confirmRevoke()
          }}
        />
      )}

      {pendingRotate && (
        <ConfirmDialog
          title="Renovar QR Code"
          message="O QR/token atual deixa de ativar novos tablets. Os já ativados continuam até serem revogados."
          confirmLabel="RENOVAR"
          busy={rotating}
          onCancel={() => {
            if (!rotating) setPendingRotate(false)
          }}
          onConfirm={() => {
            void confirmRotate()
          }}
        />
      )}
    </div>
  )
}

function AccessPanel({
  loading,
  access,
  seatsAvailable,
  onCopyToken,
  onDownload,
  onRotate,
}: {
  loading: boolean
  access: SalonDeviceAccess | null
  seatsAvailable: number
  onCopyToken: () => void
  onDownload: () => void
  onRotate: () => void
}) {
  if (loading && !access) {
    return (
      <div className="rounded-lg border border-zinc-200 bg-white px-6 py-10 text-center text-sm text-zinc-500 shadow-sm">
        Carregando...
      </div>
    )
  }

  return (
    <div className="space-y-4">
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
              <p className="mt-3 text-sm leading-relaxed text-zinc-500">
                Cada ativação consome 1 assento do plano. Livres agora:{' '}
                <span className="font-medium text-zinc-800">
                  {seatsAvailable}
                </span>
                .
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
                  No tablet, use &apos;Ativar com QR Code&apos; e escaneie para
                  ocupar um assento. Sem ativação o app não funciona.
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
                <Button
                  type="button"
                  variant="outline"
                  onClick={onRotate}
                  className="h-10 cursor-pointer gap-2 border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50"
                >
                  <RefreshCw size={14} />
                  Renovar QR Code
                </Button>
              </div>
            </div>
          </section>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm">
        <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-start">
          <div className="mx-auto shrink-0 sm:mx-0">
            {access?.kiosk_setup_qr_payload ? (
              <img
                src={qrImageUrl(access.kiosk_setup_qr_payload)}
                alt="QR Code de setup do quiosque"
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
              Quiosque travado — setup por QR (sem cabo)
            </h3>
            <p className="text-sm leading-relaxed text-zinc-500">
              Envie este QR ao restaurante. Não precisa de USB nem técnico no
              local.
            </p>
            <ol className="list-decimal space-y-1 pl-4 text-sm leading-relaxed text-zinc-600">
              <li>Tablet novo ou reset de fábrica (sem conta Google).</li>
              <li>
                Na tela inicial do Android, toque 6 vezes no mesmo ponto (abre
                o leitor de QR).
              </li>
              <li>Escaneie este QR — o tablet instala o Apptizer e trava.</li>
              <li>
                Abra o app e ative com o QR de autenticação acima (assento).
              </li>
            </ol>
            {!access?.kiosk_setup_qr_payload ? (
              <p className="text-sm text-amber-700">
                Setup por QR ainda não configurado no servidor (APK/checksum).
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}

function DevicesPanel({
  loading,
  data,
  onRevoke,
}: {
  loading: boolean
  data: SalonDevicesResponse | null
  onRevoke: (device: SalonDevice) => void
}) {
  if (loading && !data) {
    return null
  }

  const devices = (data?.devices ?? []).filter(
    (device) => device.status === 'active'
  )

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h3 className="text-lg font-semibold text-zinc-900">
          Dispositivos ativos
        </h3>
        <div className="flex flex-wrap gap-4 text-sm text-zinc-600">
          <span>
            Ativos:{' '}
            <span className="font-medium text-zinc-900">
              {data?.seats_used ?? 0}
            </span>
          </span>
          <span>
            Contratados:{' '}
            <span className="font-medium text-zinc-900">
              {data?.seats_limit ?? 0}
            </span>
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
              Nenhum dispositivo ativo
            </p>
            <p className="mx-auto mt-1 max-w-md text-sm text-zinc-500">
              Baixe o app Android e ative com o QR Code acima. Cada ativação usa
              1 assento contratado.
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
                    Hora tablet
                  </th>
                  <th className="px-3 py-3 text-left font-medium whitespace-nowrap">
                    Atualizar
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
                      {formatTabletTime(device.tablet_time)}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      {device.outdated ? (
                        <button
                          type="button"
                          onClick={() =>
                            toast.info(
                              'O tablet busca a atualização sozinho. No aparelho, toque em Atualizar agora quando aparecer o aviso.'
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
                        aria-label="Revogar dispositivo"
                        onClick={() => onRevoke(device)}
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
