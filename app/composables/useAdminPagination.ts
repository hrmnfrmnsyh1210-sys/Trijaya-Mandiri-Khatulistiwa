import type { ComputedRef, Ref } from 'vue'

/**
 * Helper pagination client-side yang reusable untuk tabel admin.
 * Otomatis kembali ke halaman 1 ketika total data atau jumlah per halaman berubah.
 */
export function useAdminPagination<T>(
  items: Ref<T[]> | ComputedRef<T[]>,
  defaultPerPage = 10,
) {
  const page = ref(1)
  const perPage = ref(defaultPerPage)

  const totalItems = computed(() => items.value.length)
  const totalPages = computed(() => Math.max(Math.ceil(totalItems.value / perPage.value), 1))

  watch(
    [totalItems, perPage],
    () => {
      if (page.value > totalPages.value) {
        page.value = totalPages.value
      }
      if (page.value < 1) {
        page.value = 1
      }
    },
  )

  watch(perPage, () => {
    page.value = 1
  })

  const paginatedItems = computed<T[]>(() => {
    const start = (page.value - 1) * perPage.value
    return items.value.slice(start, start + perPage.value)
  })

  const startIndex = computed(() => (page.value - 1) * perPage.value)

  const resetPage = () => {
    page.value = 1
  }

  return {
    page,
    perPage,
    totalItems,
    totalPages,
    paginatedItems,
    startIndex,
    resetPage,
  }
}
