import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useNavigate } from 'react-router-dom'
import { UnsavedChangesModal } from '@/components/salon/UnsavedChangesModal'

type SaveHandler = () => Promise<void>

interface SalonEditContextValue {
  dirty: boolean
  saving: boolean
  setDirty: (dirty: boolean) => void
  registerSaveHandler: (handler: SaveHandler | null) => void
  save: () => Promise<void>
  /** Intercepta navegação se houver alterações não salvas. */
  requestNavigation: (to: string) => void
}

const SalonEditContext = createContext<SalonEditContextValue | null>(null)

export function SalonEditProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate()
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [leaveOpen, setLeaveOpen] = useState(false)
  const [pendingTo, setPendingTo] = useState<string | null>(null)
  const saveHandlerRef = useRef<SaveHandler | null>(null)

  const registerSaveHandler = useCallback((handler: SaveHandler | null) => {
    saveHandlerRef.current = handler
  }, [])

  const save = useCallback(async () => {
    if (!saveHandlerRef.current || saving) return
    setSaving(true)
    try {
      await saveHandlerRef.current()
      setDirty(false)
    } finally {
      setSaving(false)
    }
  }, [saving])

  const requestNavigation = useCallback(
    (to: string) => {
      if (!dirty) {
        navigate(to)
        return
      }
      setPendingTo(to)
      setLeaveOpen(true)
    },
    [dirty, navigate]
  )

  const cancelLeave = useCallback(() => {
    setLeaveOpen(false)
    setPendingTo(null)
  }, [])

  const confirmLeave = useCallback(() => {
    const to = pendingTo
    setLeaveOpen(false)
    setPendingTo(null)
    setDirty(false)
    if (to) navigate(to)
  }, [navigate, pendingTo])

  useEffect(() => {
    function onBeforeUnload(event: BeforeUnloadEvent) {
      if (!dirty) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

  const value = useMemo(
    () => ({
      dirty,
      saving,
      setDirty,
      registerSaveHandler,
      save,
      requestNavigation,
    }),
    [dirty, saving, registerSaveHandler, save, requestNavigation]
  )

  return (
    <SalonEditContext.Provider value={value}>
      {children}
      <UnsavedChangesModal
        open={leaveOpen}
        onClose={cancelLeave}
        onLeave={confirmLeave}
      />
    </SalonEditContext.Provider>
  )
}

export function useSalonEdit() {
  const context = useContext(SalonEditContext)
  if (!context) {
    throw new Error('useSalonEdit must be used within SalonEditProvider')
  }
  return context
}

/** Para o Sidebar / áreas fora do salão — não quebra se o provider existir. */
export function useSalonEditOptional() {
  return useContext(SalonEditContext)
}
