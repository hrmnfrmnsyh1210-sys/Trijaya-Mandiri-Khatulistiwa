<script setup lang="ts">
useHead({ title: 'Buat Invoice · Admin Trijaya Mandiri' })
definePageMeta({ layout: 'admin', middleware: 'auth' })
</script>

<template>
  <AdminDocumentEditor type="invoice" />
</template>
