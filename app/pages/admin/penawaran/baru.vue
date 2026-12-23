<script setup lang="ts">
useHead({ title: 'Buat Penawaran · Admin Trijaya Mandiri' })
definePageMeta({ layout: 'admin', middleware: 'auth' })
</script>

<template>
  <AdminDocumentEditor type="penawaran" />
</template>
