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

export function isGas(id: number) {
  return id === Element.Smoke || id === Element.Steam
}

export function isLiquid(id: number) {
  return id === Element.Water || id === Element.Oil || id === Element.Acid
}
