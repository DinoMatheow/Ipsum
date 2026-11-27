import type { Player } from '@/modules/players/types/player'
const people = [
  ['Sofía Ríos', 'Sofi', 7, 'female'],
  ['Mateo Silva', 'Mati', 10, 'male'],
  ['Valentina Cruz', 'Vale', 11, 'female'],
  ['Nicolás Vega', 'Nico', 4, 'male'],
  ['Camila Torres', 'Cami', 8, 'female'],
  ['Tomás Rojas', 'Tomi', 23, 'male'],
  ['Lucía Méndez', 'Lu', 5, 'female'],
  ['Julián Acosta', 'Juli', 14, 'male'],
  ['Martina León', 'Martu', 9, 'female'],
  ['Benjamín Paz', 'Benja', 2, 'male'],
  ['Florencia Rey', 'Flor', 17, 'female'],
  ['Agustín Mora', 'Agus', 6, 'male'],
  ['Emilia Díaz', 'Emi', 13, 'female'],
  ['Lautaro Gil', 'Lau', 19, 'male'],
] as const

const preferredByPerson = [
  { basketball: 'PG', volleyball: 'Z6' },
  { football: 'DC', basketball: 'SG', volleyball: 'Z2' },
  { football: 'MI', basketball: 'SF', volleyball: 'Z4' },
  { football: 'DEF', basketball: 'C', volleyball: 'Z3' },
  { football: 'MC', basketball: 'PG', volleyball: 'Z1' },
  { football: 'DC', basketball: 'PF', volleyball: 'Z5' },
  { football: 'MC', basketball: 'SF', volleyball: 'Z4' },
  { football: 'LI', basketball: 'SG', volleyball: 'Z2' },
  { football: 'DC', basketball: 'PF', volleyball: 'Z6' },
  { football: 'DEF', basketball: 'C', volleyball: 'Z3' },
  { football: 'MD', basketball: 'PG', volleyball: 'Z5' },
  { football: 'POR', basketball: 'SF', volleyball: 'Z1' },
  { football: 'MC', basketball: 'SG', volleyball: 'Z4' },
  { football: 'DC', basketball: 'PF', volleyball: 'Z2' },
]

export const players: Player[] = people.map(
  ([name, nickname, number, gender], index) => ({
    id: `player-${index + 1}`,
    name,
    nickname,
    number,
    gender,
    sports: ['football', 'basketball', 'volleyball'],
    showNickname: true,
    avatar: `https://i.pravatar.cc/320?img=${[47, 12, 44, 11, 45, 13, 49, 14, 48, 15, 43, 16, 46, 17][index]}`,
    preferred: preferredByPerson[index],
  }),
)
