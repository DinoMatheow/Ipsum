import type { SportConfig } from '../types/lineup'
export const basketball: SportConfig = {
  key: 'basketball',
  name: 'Básquet',
  short: 'BÁSQUET',
  icon: '🏀',
  max: 5,
  tacticalLabel: 'Media cancha',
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
