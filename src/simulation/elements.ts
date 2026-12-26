export const Element = {
  Empty: 0,
  Sand: 1,
  Water: 2,
  Stone: 3,
  Wood: 4,
  Fire: 5,
  Oil: 6,
  Acid: 7,
  Smoke: 8,
  Steam: 9,
} as const

export type ElementId = (typeof Element)[keyof typeof Element]

// Maximum horizontal travel in cells per tick. Gravity is always one row.
export const defaultDispersionRate = {
  [Element.Water]: 4,
  [Element.Oil]: 1,
  [Element.Acid]: 1,
}

export type LiquidId = keyof typeof defaultDispersionRate

export function isGas(id: number) {
  return id === Element.Smoke || id === Element.Steam
}

export function isLiquid(id: number): id is LiquidId {
  return id in defaultDispersionRate
}
