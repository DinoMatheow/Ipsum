export const avatarBucket = 'players'
export const avatarMaxBytes = 2 * 1024 * 1024
export const avatarMimeTypes = ['image/png', 'image/jpeg', 'image/webp']
export const avatarLifetimeSeconds = 300
export const avatarRefreshIntervalMs = (avatarLifetimeSeconds - 60) * 1000

export const avatarAccessMessage =
  'La subida de fotos requiere permiso para modificar este perfil.'
