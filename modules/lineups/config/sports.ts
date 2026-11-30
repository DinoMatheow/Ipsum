import { basketball } from './basketball'
import { football } from './football'
import { volleyball } from './volleyball'
export const sportConfigs = { football, basketball, volleyball }
export const sports = Object.values(sportConfigs)
export const positionNames: Record<string, string> = {
  ...football.positionNames,
  ...basketball.positionNames,
  ...volleyball.positionNames,
}
