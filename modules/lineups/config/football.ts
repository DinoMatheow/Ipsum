import type { Lineup, SportConfig, TacticalSlot } from '../types/lineup'
export const football: SportConfig = {
  key: 'football',
  name: 'Fútbol 7',
  short: 'FÚTBOL',
  icon: '⚽',
  max: 7,
  positions: ['POR', 'LI', 'DEF', 'MI', 'MC', 'MD', 'DC'],
  positionNames: {
    POR: 'Portero',
    LI: 'Lateral izq.',
    DEF: 'Defensa',
    LD: 'Lateral der.',
    MI: 'Medio izq.',
    MC: 'Mediocentro',
    MD: 'Medio der.',
    DC: 'Delantero',
  },
  points: {
    POR: { x: 8, y: 50 },
    LI: { x: 27, y: 34 },
    DEF: { x: 27, y: 66 },
    MI: { x: 51, y: 24 },
    MC: { x: 51, y: 50 },
    MD: { x: 51, y: 76 },
    DC: { x: 80, y: 50 },
    LD: { x: 31, y: 50 },
  },
}
export const initialFootball: Lineup = {
  POR: 'player-4',
  LI: 'player-8',
  DEF: 'player-2',
  MI: 'player-6',
  MC: 'player-14',
  MD: 'player-10',
  DC: 'player-12',
}
export const formations: Record<string, string[][]> = {
  '2-3-1': [['POR'], ['LI', 'DEF'], ['MI', 'MC', 'MD'], ['DC']],
  '3-2-1': [['POR'], ['LI', 'DEF', 'MI'], ['MC', 'MD'], ['DC']],
  '2-2-2': [['POR'], ['LI', 'DEF'], ['MI', 'MC'], ['MD', 'DC']],
  '3-1-2': [['POR'], ['LI', 'DEF', 'MI'], ['MC'], ['MD', 'DC']],
}

export const defaultFormation = '2-3-1'

export function footballSlots(formation: string): TacticalSlot[] {
  return (formations[formation] ?? formations[defaultFormation]).flatMap(
    (row, rowIndex) =>
      row.map((id, index) => ({
        id,
        point: {
          x: [8, 28, 54, 80][rowIndex] ?? 50,
          y:
            row.length === 1
              ? 50
              : row.length === 2
                ? 34 + index * 32
                : 20 + index * 30,
        },
      })),
  )
}
