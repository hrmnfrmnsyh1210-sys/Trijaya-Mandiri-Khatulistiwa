<script setup lang="ts">
useHead({ title: 'Invoice · Admin Trijaya Mandiri' })
definePageMeta({ layout: 'admin', middleware: 'auth' })
</script>

<template>
  <AdminDocumentList type="invoice" />
</template>
