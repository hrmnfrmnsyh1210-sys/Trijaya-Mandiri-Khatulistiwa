import type { Ref } from 'vue'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

/**
 * Memberi animasi muncul halus saat elemen ber-atribut `data-reveal`
 * memasuki viewport. Menghormati preferensi reduced motion.
 */
export function useReveal(rootRef: Ref<HTMLElement | null>, selector = '[data-reveal]') {
  let ctx: gsap.Context | null = null

  onMounted(() => {
    if (!rootRef.value) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    gsap.registerPlugin(ScrollTrigger)

    ctx = gsap.context(() => {
      const elements = gsap.utils.toArray<HTMLElement>(selector)
      elements.forEach((el) => {
        gsap.from(el, {
          y: 28,
          opacity: 0,
          duration: 0.75,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 90%',
            once: true,
          },
        })
      })
    }, rootRef.value)
  })

  onUnmounted(() => {
    ctx?.revert()
  })
}
