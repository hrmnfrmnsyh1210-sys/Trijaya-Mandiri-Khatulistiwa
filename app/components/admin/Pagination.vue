<script setup lang="ts">
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{
    page: number
    perPage: number
    totalItems: number
    perPageOptions?: number[]
  }>(),
  {
    perPageOptions: () => [10, 20, 50],
  },
)

const emit = defineEmits<{
  'update:page': [value: number]
  'update:perPage': [value: number]
}>()

const totalPages = computed(() => Math.max(Math.ceil(props.totalItems / props.perPage), 1))

const rangeStart = computed(() => {
  if (props.totalItems === 0) return 0
  return (props.page - 1) * props.perPage + 1
})

const rangeEnd = computed(() => Math.min(props.page * props.perPage, props.totalItems))

const goTo = (target: number) => {
  const clamped = Math.min(Math.max(target, 1), totalPages.value)
  if (clamped !== props.page) emit('update:page', clamped)
}

const onPerPageChange = (event: Event) => {
  const value = Number((event.target as HTMLSelectElement).value)
  if (Number.isFinite(value) && value > 0) {
    emit('update:perPage', value)
  }
}

const visiblePages = computed<(number | 'ellipsis')[]>(() => {
  const total = totalPages.value
  const current = props.page
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }
  const pages: (number | 'ellipsis')[] = [1]
  if (current > 3) pages.push('ellipsis')
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  for (let i = start; i <= end; i += 1) {
    pages.push(i)
  }
  if (current < total - 2) pages.push('ellipsis')
  pages.push(total)
  return pages
})
</script>

<template>
  <div
    v-if="totalItems > 0"
    class="flex flex-col gap-3 border-t border-black/[0.06] bg-[#f8faf8] px-4 py-3 text-[12.5px] sm:flex-row sm:items-center sm:justify-between sm:px-5"
  >
    <div class="flex flex-wrap items-center gap-3 text-ink-soft">
      <p>
        Menampilkan <strong class="font-extrabold text-ink">{{ rangeStart }}–{{ rangeEnd }}</strong>
        dari <strong class="font-extrabold text-ink">{{ totalItems }}</strong> data
      </p>
      <label class="inline-flex items-center gap-1.5 text-[12px]">
        <span>Per hal:</span>
        <select
          :value="perPage"
          class="rounded-xl border border-black/10 bg-white px-2 py-1 text-[12px] font-bold text-ink outline-none focus:border-brand"
          aria-label="Jumlah data per halaman"
          @change="onPerPageChange"
        >
          <option v-for="opt in perPageOptions" :key="opt" :value="opt">{{ opt }}</option>
        </select>
      </label>
    </div>

    <div v-if="totalPages > 1" class="flex items-center gap-1">
      <button
        type="button"
        class="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-black/10 bg-white text-ink transition hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-40"
        :disabled="page <= 1"
        aria-label="Halaman sebelumnya"
        @click="goTo(page - 1)"
      >
        <ChevronLeft class="h-4 w-4" :stroke-width="2.2" />
      </button>

      <template v-for="(entry, idx) in visiblePages" :key="`${entry}-${idx}`">
        <span v-if="entry === 'ellipsis'" class="px-1 text-ink-mute">…</span>
        <button
          v-else
          type="button"
          class="inline-flex h-8 min-w-[2rem] items-center justify-center rounded-xl border px-2 text-[12px] font-extrabold transition"
          :class="
            entry === page
              ? 'border-ink bg-ink text-white'
              : 'border-black/10 bg-white text-ink-soft hover:border-brand hover:text-brand'
          "
          :aria-current="entry === page ? 'page' : undefined"
          @click="goTo(entry)"
        >
          {{ entry }}
        </button>
      </template>

      <button
        type="button"
        class="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-black/10 bg-white text-ink transition hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-40"
        :disabled="page >= totalPages"
        aria-label="Halaman berikutnya"
        @click="goTo(page + 1)"
      >
        <ChevronRight class="h-4 w-4" :stroke-width="2.2" />
      </button>
    </div>
  </div>
</template>
