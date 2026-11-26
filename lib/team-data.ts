export type SportKey = "football" | "basketball" | "volleyball"
export type Gender = "male" | "female" | "other"
export type Player = {
  id: string
  name: string
  nickname: string
  number: number
  avatar: string
  gender: Gender
  sports: SportKey[]
  preferred: Partial<Record<SportKey, string>>
  showNickname: boolean
}
export type SportConfig = { key: SportKey; name: string; short: string; icon: string; max: number; positions: string[] }

export type PlayerPlacement = { playerId: string; slotId?: string; role?: string; x: number; y: number }
export type Lineup = { sport: SportKey; mode: "tactical" | "free"; formation?: string; placements: PlayerPlacement[]; version: number; updatedAt: string }

export const sports: SportConfig[] = [
  { key: "football", name: "Fútbol 7", short: "FÚTBOL", icon: "⚽", max: 7, positions: ["POR", "LI", "DEF", "MI", "MC", "MD", "DC"] },
  { key: "basketball", name: "Básquet", short: "BÁSQUET", icon: "🏀", max: 5, positions: ["PG", "SG", "SF", "PF", "C"] },
  { key: "volleyball", name: "Vóley", short: "VÓLEY", icon: "🏐", max: 6, positions: ["Z4", "Z3", "Z2", "Z5", "Z6", "Z1"] },
]

const people = [
  ["Sofía Ríos", "Sofi", 7, "female"], ["Mateo Silva", "Mati", 10, "male"], ["Valentina Cruz", "Vale", 11, "female"], ["Nicolás Vega", "Nico", 4, "male"], ["Camila Torres", "Cami", 8, "female"], ["Tomás Rojas", "Tomi", 23, "male"], ["Lucía Méndez", "Lu", 5, "female"], ["Julián Acosta", "Juli", 14, "male"], ["Martina León", "Martu", 9, "female"], ["Benjamín Paz", "Benja", 2, "male"], ["Florencia Rey", "Flor", 17, "female"], ["Agustín Mora", "Agus", 6, "male"], ["Emilia Díaz", "Emi", 13, "female"], ["Lautaro Gil", "Lau", 19, "male"],
] as const

const preferredByPerson = [
  { basketball: "PG", volleyball: "Z6" }, { football: "DC", basketball: "SG", volleyball: "Z2" }, { football: "MI", basketball: "SF", volleyball: "Z4" }, { football: "DEF", basketball: "C", volleyball: "Z3" }, { football: "MC", basketball: "PG", volleyball: "Z1" }, { football: "DC", basketball: "PF", volleyball: "Z5" }, { football: "MC", basketball: "SF", volleyball: "Z4" }, { football: "LI", basketball: "SG", volleyball: "Z2" }, { football: "DC", basketball: "PF", volleyball: "Z6" }, { football: "DEF", basketball: "C", volleyball: "Z3" }, { football: "MD", basketball: "PG", volleyball: "Z5" }, { football: "POR", basketball: "SF", volleyball: "Z1" }, { football: "MC", basketball: "SG", volleyball: "Z4" }, { football: "DC", basketball: "PF", volleyball: "Z2" },
]

export const players: Player[] = people.map(([name, nickname, number, gender], index) => ({
  id: `player-${index + 1}`, name, nickname, number, gender, sports: ["football", "basketball", "volleyball"], showNickname: true,
  avatar: `https://i.pravatar.cc/320?img=${[47, 12, 44, 11, 45, 13, 49, 14, 48, 15, 43, 16, 46, 17][index]}`,
  preferred: preferredByPerson[index],
}))

export const positionNames: Record<string, string> = { POR: "Portero", LI: "Lateral izq.", DEF: "Defensa", LD: "Lateral der.", MI: "Medio izq.", MC: "Mediocentro", MD: "Medio der.", DC: "Delantero", PG: "Base", SG: "Escolta", SF: "Alero", PF: "Ala-pívot", C: "Pívot", Z1: "Zona 1 · saque", Z2: "Zona 2 · opuesto", Z3: "Zona 3 · central", Z4: "Zona 4 · receptor", Z5: "Zona 5 · líbero", Z6: "Zona 6 · central" }
