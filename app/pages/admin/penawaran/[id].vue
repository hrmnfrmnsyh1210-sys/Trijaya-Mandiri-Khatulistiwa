<script setup lang="ts">
useHead({ title: 'Edit Penawaran · Admin Trijaya Mandiri' })
definePageMeta({ layout: 'admin', middleware: 'auth' })

const route = useRoute()
const id = computed(() => Number(route.params.id))
</script>

<template>
  <AdminDocumentEditor v-if="Number.isInteger(id) && id > 0" type="penawaran" :id="id" />
  <div v-else class="admin-card p-6">
    <p class="text-sm font-extrabold text-ink">Penawaran tidak ditemukan.</p>
    <NuxtLink to="/admin/penawaran" class="admin-btn admin-btn--soft admin-btn--sm mt-4">Kembali ke daftar</NuxtLink>
  </div>
</template>
