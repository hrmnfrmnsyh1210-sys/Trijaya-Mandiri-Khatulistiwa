<script setup lang="ts">
defineProps<{
  eyebrow?: string
  title: string
  description?: string
}>()
</script>

<template>
  <div class="mb-7 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
    <div class="max-w-2xl">
      <p v-if="eyebrow" class="text-[10.5px] font-extrabold uppercase tracking-[0.2em] text-brand">
        {{ eyebrow }}
      </p>
      <h1
        class="mt-2 font-display text-[clamp(1.9rem,4vw,2.5rem)] font-extrabold leading-[1.05] tracking-[-0.045em] text-ink"
      >
        {{ title }}
      </h1>
      <p v-if="description" class="mt-2.5 text-sm leading-relaxed text-ink-soft">
        {{ description }}
      </p>
    </div>
    <div v-if="$slots.actions" class="flex shrink-0 flex-wrap items-center gap-2">
      <slot name="actions" />
    </div>
  </div>
</template>
