import type { Ref } from 'vue'

/**
 * Logika bersama untuk halaman admin berbasis koleksi (layanan, proses, keunggulan):
 * memuat daftar, buka/tutup modal form, simpan (POST/PUT), dan hapus dengan konfirmasi.
 */
export function useAdminCollection<T extends { id: number }, F>(
  endpoint: string,
  createEmpty: () => F,
  toForm: (item: T) => F,
) {
  const toast = useAdminToast()

  const items = ref([]) as Ref<T[]>
  const pending = ref(true)
  const loadError = ref('')

  const modalOpen = ref(false)
  const editingId = ref<number | null>(null)
  const form = ref(createEmpty()) as Ref<F>
  const saving = ref(false)
  const formError = ref('')

  const deleteTarget = ref(null) as Ref<T | null>
  const deleting = ref(false)

  async function load() {
    pending.value = true
    loadError.value = ''
    try {
      items.value = await $fetch<T[]>(endpoint)
    } catch (error) {
      if (isUnauthorizedError(error)) {
        await navigateTo('/admin/login')
        return
      }
      loadError.value = getApiErrorMessage(error, 'Gagal memuat data dari database.')
    } finally {
      pending.value = false
    }
  }

  function openCreate() {
    editingId.value = null
    form.value = createEmpty()
    formError.value = ''
    modalOpen.value = true
  }

  function openEdit(item: T) {
    editingId.value = item.id
    form.value = toForm(item)
    formError.value = ''
    modalOpen.value = true
  }

  function closeModal() {
    if (saving.value) return
    modalOpen.value = false
  }

  async function save() {
    if (saving.value) return
    saving.value = true
    formError.value = ''
    try {
      if (editingId.value === null) {
        await $fetch(endpoint, { method: 'POST', body: form.value })
        toast.success('Data berhasil ditambahkan.')
      } else {
        await $fetch(`${endpoint}/${editingId.value}`, { method: 'PUT', body: form.value })
        toast.success('Perubahan berhasil disimpan.')
      }
      modalOpen.value = false
      await load()
    } catch (error) {
      if (isUnauthorizedError(error)) {
        await navigateTo('/admin/login')
        return
      }
      formError.value = getApiErrorMessage(error, 'Gagal menyimpan data.')
    } finally {
      saving.value = false
    }
  }

  function askDelete(item: T) {
    deleteTarget.value = item
  }

  function cancelDelete() {
    if (deleting.value) return
    deleteTarget.value = null
  }

  async function confirmDelete() {
    if (!deleteTarget.value || deleting.value) return
    deleting.value = true
    try {
      await $fetch(`${endpoint}/${deleteTarget.value.id}`, { method: 'DELETE' })
      toast.success('Data berhasil dihapus.')
      deleteTarget.value = null
      await load()
    } catch (error) {
      if (isUnauthorizedError(error)) {
        await navigateTo('/admin/login')
        return
      }
      toast.error(getApiErrorMessage(error, 'Gagal menghapus data.'))
    } finally {
      deleting.value = false
    }
  }

  onMounted(load)

  return {
    items,
    pending,
    loadError,
    load,
    modalOpen,
    editingId,
    form,
    saving,
    formError,
    openCreate,
    openEdit,
    closeModal,
    save,
    deleteTarget,
    deleting,
    askDelete,
    cancelDelete,
    confirmDelete,
  }
}
