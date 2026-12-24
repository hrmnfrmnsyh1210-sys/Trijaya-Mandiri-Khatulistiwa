<script setup lang="ts">
import { CheckCircle2, CircleAlert, X } from 'lucide-vue-next'

const { toasts, dismiss } = useAdminToast()
</script>

<template>
  <Teleport to="body">
    <div
      class="pointer-events-none fixed inset-x-0 bottom-4 z-[130] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-6 sm:items-end"
    >
      <TransitionGroup
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="translate-y-3 opacity-0"
        leave-active-class="transition duration-150 ease-in"
        leave-to-class="translate-y-2 opacity-0"
      >
        <div
          v-for="toast in toasts"
          :key="toast.id"
          class="pointer-events-auto flex max-w-sm items-start gap-3 rounded-2xl px-4 py-3 text-[13px] font-semibold shadow-[0_24px_50px_-20px_rgba(15,31,22,0.5)]"
          :class="toast.type === 'success' ? 'bg-ink text-white' : 'bg-[#b91c1c] text-white'"
          role="status"
        >
          <CheckCircle2 v-if="toast.type === 'success'" class="mt-0.5 h-4 w-4 shrink-0 text-brand" />
          <CircleAlert v-else class="mt-0.5 h-4 w-4 shrink-0" />
          <span class="leading-snug">{{ toast.message }}</span>
          <button
            type="button"
            class="ml-1 shrink-0 opacity-70 transition hover:opacity-100"
            aria-label="Tutup notifikasi"
            @click="dismiss(toast.id)"
          >
            <X class="h-4 w-4" />
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>
