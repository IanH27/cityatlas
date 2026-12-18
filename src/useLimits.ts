import { useEffect, useState } from 'react'
import type { City } from './game'
import { loadLimits, type LimitState } from './limits'

export function useLimits(city?: City): LimitState {
  const [current, update] = useState<{ id: number; limits: LimitState }>()
  const id = city?.id,
    region = city?.r
  useEffect(() => {
    if (!id || !region) return
    let ignore = false
    loadLimits(region).then(
      (cities) => {
        if (!ignore) update({ id, limits: cities.get(id) })
      },
      () => {
        if (!ignore) update({ id, limits: 'error' })
      },
    )
    return () => {
      ignore = true
    }
  }, [id, region])
  if (!id) return
  return current?.id === id ? current.limits : 'loading'
}
