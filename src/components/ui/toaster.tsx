import { Toaster as SonnerToaster } from 'sonner'
import { useTheme } from '@/contexts/ThemeContext'

export function Toaster() {
  const { theme } = useTheme()

  return (
    <SonnerToaster
      theme={theme}
      position="top-right"
      richColors
      closeButton
      duration={3500}
      toastOptions={{
        classNames: {
          toast: 'border shadow-md',
        },
      }}
    />
  )
}
