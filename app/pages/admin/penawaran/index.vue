<script setup lang="ts">
useHead({ title: 'Penawaran · Admin Trijaya Mandiri' })
definePageMeta({ layout: 'admin', middleware: 'auth' })
</script>

<template>
  <AdminDocumentList type="penawaran" />
</template>
