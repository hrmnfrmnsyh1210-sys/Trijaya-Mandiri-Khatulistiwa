export interface AdminToast {
  id: number
  type: 'success' | 'error'
  message: string
}

export function useAdminToast() {
  const toasts = useState<AdminToast[]>('admin-toasts', () => [])

  function dismiss(id: number) {
    toasts.value = toasts.value.filter((toast) => toast.id !== id)
  }

  function push(type: AdminToast['type'], message: string) {
    const id = Date.now() + Math.floor(Math.random() * 10000)
    toasts.value = [...toasts.value, { id, type, message }]
    if (import.meta.client) {
      window.setTimeout(() => dismiss(id), 4200)
    }
  }

  return {
    toasts,
    push,
    success: (message: string) => push('success', message),
    error: (message: string) => push('error', message),
    dismiss,
  }
}
