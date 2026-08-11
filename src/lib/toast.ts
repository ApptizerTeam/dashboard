import { toast as sonner } from 'sonner'

/** Padrão do projeto para feedback de sucesso / erro. */
export const toast = {
  success(message: string) {
    sonner.success(message)
  },
  error(message: string) {
    sonner.error(message)
  },
  info(message: string) {
    sonner.info(message)
  },
}
