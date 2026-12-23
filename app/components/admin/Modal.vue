<script setup lang="ts">
import { X } from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    description?: string
    size?: 'md' | 'lg'
  }>(),
  { size: 'md' },
)

const emit = defineEmits<{ close: [] }>()

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && props.open) emit('close')
}

const syncBodyScroll = (open: boolean) => {
  if (!import.meta.client) return
  document.body.style.overflow = open ? 'hidden' : ''
}

watch(
  () => props.open,
  (open) => syncBodyScroll(open),
)

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  syncBodyScroll(props.open)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  syncBodyScroll(false)
})
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      leave-active-class="transition duration-150 ease-in"
      leave-to-class="opacity-0"
    >
      <div
        v-if="open"
        class="fixed inset-0 z-[110] flex items-end justify-center bg-ink/55 p-0 backdrop-blur-sm sm:items-center sm:p-6"
        role="dialog"
        aria-modal="true"
        :aria-label="title"
        @click.self="emit('close')"
      >
        <div
          class="relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-[28px] bg-white text-ink shadow-[0_40px_100px_-30px_rgba(23,21,17,0.55)] sm:max-h-[88vh] sm:rounded-[28px]"
          :class="size === 'lg' ? 'sm:max-w-2xl' : 'sm:max-w-lg'"
        >
          <div class="flex shrink-0 items-start justify-between gap-4 border-b border-black/[0.06] px-6 py-5">
            <div>
              <h2 class="font-display text-[20px] font-extrabold tracking-[-0.03em] text-ink">
                {{ title }}
              </h2>
              <p v-if="description" class="mt-1 text-[13px] leading-relaxed text-ink-soft">
                {{ description }}
              </p>
            </div>
            <button
              type="button"
              class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f4efe8] text-ink-soft transition hover:bg-cream-deep hover:text-ink"
              aria-label="Tutup"
              @click="emit('close')"
            >
              <X class="h-4 w-4" />
            </button>
          </div>

          <div class="min-h-0 flex-1 overflow-y-auto px-6 py-5">
            <slot />
          </div>

          <div
            v-if="$slots.footer"
            class="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-black/[0.06] bg-[#fbf9f5] px-6 py-4"
          >
            <slot name="footer" />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
