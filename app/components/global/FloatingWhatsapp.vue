<script setup lang="ts">
import { MessageCircle } from 'lucide-vue-next'

const { buildWhatsappLink } = useSettings()

const targetHref = computed(() => buildWhatsappLink())
const isExternal = computed(() => targetHref.value.startsWith('http'))
</script>

<template>
  <a
    :href="targetHref"
    :target="isExternal ? '_blank' : undefined"
    :rel="isExternal ? 'noopener noreferrer' : undefined"
    aria-label="Hubungi via WhatsApp"
    class="group fixed bottom-5 right-4 z-40 inline-flex h-14 items-center gap-2.5 rounded-full border border-white/10 bg-ink pl-2.5 pr-2.5 text-[13px] font-bold text-white shadow-[0_20px_44px_-14px_rgba(0,0,0,0.55)] transition-all duration-300 hover:-translate-y-1 hover:bg-brand sm:bottom-7 sm:right-7 sm:pr-5"
  >
    <span class="relative flex h-9 w-9 items-center justify-center rounded-full bg-[#25d366] text-white">
      <MessageCircle class="h-[18px] w-[18px]" :stroke-width="2.2" />
      <span
        class="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-ink bg-[#25d366] transition-colors group-hover:border-brand"
      />
    </span>
    <span class="hidden sm:inline">WhatsApp</span>
  </a>
</template>
