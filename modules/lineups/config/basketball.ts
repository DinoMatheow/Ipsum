import type { Lineup, SportConfig } from '../types/lineup'
export const basketball: SportConfig = {
  key: 'basketball',
  name: 'Básquet',
  short: 'BÁSQUET',
  icon: '🏀',
  max: 5,
  positions: ['PG', 'SG', 'SF', 'PF', 'C'],
  positionNames: {
    PG: 'Base',
    SG: 'Escolta',
    SF: 'Alero',
    PF: 'Ala-pívot',
    C: 'Pívot',
  },
  points: {
    PG: { x: 28, y: 28 },
    SG: { x: 48, y: 22 },
    SF: { x: 69, y: 34 },
    PF: { x: 69, y: 68 },
    C: { x: 48, y: 76 },
  },
}
export const initialBasketball: Lineup = {
  PG: 'player-1',
  SG: 'player-4',
  SF: 'player-7',
  PF: 'player-9',
  C: 'player-2',
}
