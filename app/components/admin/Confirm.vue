<script setup lang="ts">
withDefaults(
  defineProps<{
    open: boolean
    title: string
    message: string
    confirmLabel?: string
    loading?: boolean
  }>(),
  { confirmLabel: 'Hapus', loading: false },
)

const emit = defineEmits<{ confirm: []; cancel: [] }>()
</script>

<template>
  <AdminModal :open="open" :title="title" @close="!loading && emit('cancel')">
    <p class="text-sm leading-relaxed text-ink-soft">{{ message }}</p>
    <template #footer>
      <button type="button" class="admin-btn admin-btn--soft" :disabled="loading" @click="emit('cancel')">
        Batal
      </button>
      <button type="button" class="admin-btn admin-btn--danger" :disabled="loading" @click="emit('confirm')">
        {{ loading ? 'Memproses...' : confirmLabel }}
      </button>
    </template>
  </AdminModal>
</template>
