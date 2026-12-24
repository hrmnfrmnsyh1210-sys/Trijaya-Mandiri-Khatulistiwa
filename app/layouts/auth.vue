<script setup lang="ts">
// Halaman login admin tidak boleh terindeks mesin pencari.
useSeoMeta({
  title: 'Login Admin — PT Trijaya Mandiri Khatulistiwa',
  robots: 'noindex, nofollow',
})
</script>

<template>
  <div class="min-h-screen bg-cream text-ink">
    <slot />
  </div>
</template>
