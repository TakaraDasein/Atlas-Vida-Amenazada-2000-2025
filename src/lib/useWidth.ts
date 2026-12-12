import { useLayoutEffect, useRef, useState } from "react"

/** Tamaño del contenedor, observado con ResizeObserver y medido al montar. */
export function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const set = (w: number, h: number) =>
      setSize(s => (s.width === Math.floor(w) && s.height === Math.floor(h) ? s : { width: Math.floor(w), height: Math.floor(h) }))
    set(el.clientWidth, el.clientHeight)
    const ro = new ResizeObserver(([e]) => set(e.contentRect.width, e.contentRect.height))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, size] as const
}

export function useWidth<T extends HTMLElement>() {
  const [ref, { width }] = useSize<T>()
  return [ref, width] as const
}
