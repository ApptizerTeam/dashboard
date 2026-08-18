const MAX_EDGE = 800
const QUALITY = 0.8
const MAX_INPUT_BYTES = 10 * 1024 * 1024

export const ACCEPTED_IMAGE_TYPES = 'image/jpeg,image/png,image/webp'

export class ImageError extends Error {}

/**
 * Reduz a foto no próprio browser antes de subir: uma imagem de celular sai de
 * alguns MB para dezenas de KB, o que mantém o upload dentro do limite da API e
 * dispensa transformação de imagem no servidor.
 */
export async function prepareImageUpload(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) {
    throw new ImageError('Selecione um arquivo de imagem.')
  }

  if (file.size > MAX_INPUT_BYTES) {
    throw new ImageError('A imagem deve ter no máximo 10 MB.')
  }

  const bitmap = await createImageBitmap(file).catch(() => {
    throw new ImageError('Não foi possível ler esta imagem.')
  })

  try {
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)

    const context = canvas.getContext('2d')
    if (!context) {
      throw new ImageError('Não foi possível processar esta imagem.')
    }

    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)

    const blob = await toBlob(canvas, 'image/webp')
    return blob ?? (await requireBlob(canvas, 'image/jpeg'))
  } finally {
    bitmap.close()
  }
}

async function toBlob(
  canvas: HTMLCanvasElement,
  type: string
): Promise<Blob | null> {
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, type, QUALITY)
  )
  return blob?.type === type ? blob : null
}

async function requireBlob(
  canvas: HTMLCanvasElement,
  type: string
): Promise<Blob> {
  const blob = await toBlob(canvas, type)
  if (!blob) {
    throw new ImageError('Não foi possível processar esta imagem.')
  }
  return blob
}
