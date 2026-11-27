import { basketball, initialBasketball } from './basketball'
import { football, initialFootball } from './football'
import { initialVolleyball, volleyball } from './volleyball'
export const sportConfigs = { football, basketball, volleyball }
export const sports = Object.values(sportConfigs)
export const initialLineups = {
  football: initialFootball,
  basketball: initialBasketball,
  volleyball: initialVolleyball,
}
export const positionNames: Record<string, string> = {
  ...football.positionNames,
  ...basketball.positionNames,
  ...volleyball.positionNames,
}
