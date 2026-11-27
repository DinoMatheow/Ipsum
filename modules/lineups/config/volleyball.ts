import type { Lineup, SportConfig } from '../types/lineup'
export const volleyball: SportConfig = {
  key: 'volleyball',
  name: 'Vóley',
  short: 'VÓLEY',
  icon: '🏐',
  max: 6,
  positions: ['Z4', 'Z3', 'Z2', 'Z5', 'Z6', 'Z1'],
  positionNames: {
    Z1: 'Zona 1 · saque',
    Z2: 'Zona 2 · opuesto',
    Z3: 'Zona 3 · central',
    Z4: 'Zona 4 · receptor',
    Z5: 'Zona 5 · líbero',
    Z6: 'Zona 6 · central',
  },
  points: {
    Z4: { x: 31, y: 30 },
    Z3: { x: 50, y: 30 },
    Z2: { x: 69, y: 30 },
    Z5: { x: 31, y: 70 },
    Z6: { x: 50, y: 70 },
    Z1: { x: 69, y: 70 },
  },
}
export const initialVolleyball: Lineup = {
  Z4: 'player-3',
  Z3: 'player-7',
  Z2: 'player-2',
  Z5: 'player-11',
  Z6: 'player-4',
  Z1: 'player-1',
}
export const rotationOrder = ['Z4', 'Z3', 'Z2', 'Z1', 'Z6', 'Z5']
