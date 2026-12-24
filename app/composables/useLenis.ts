import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

export function useLenis() {
  let lenisInstance: Lenis | null = null
  let tickerCallback: ((time: number) => void) | null = null

  const initLenis = () => {
    if (import.meta.server) return

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReducedMotion) return

    // Di perangkat sentuh / layar kecil, Lenis dimatikan: biarkan scroll
    // native yang jauh lebih ringan dan tidak berebut frame dengan GSAP.
    const isTouchDevice = window.matchMedia('(pointer: coarse)').matches
    if (isTouchDevice || window.innerWidth < 1024) return

    gsap.registerPlugin(ScrollTrigger)

    lenisInstance = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5,
      anchors: { offset: -96 },
    })

    lenisInstance.on('scroll', ScrollTrigger.update)

    tickerCallback = (time: number) => {
      lenisInstance?.raf(time * 1000)
    }

    gsap.ticker.add(tickerCallback)
    gsap.ticker.lagSmoothing(0)
  }

  const destroyLenis = () => {
    if (tickerCallback) {
      gsap.ticker.remove(tickerCallback)
      tickerCallback = null
    }
    if (lenisInstance) {
      lenisInstance.destroy()
      lenisInstance = null
    }
  }

  return {
    initLenis,
    destroyLenis,
  }
}
