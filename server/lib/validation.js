export const isText = (value, min, max) => typeof value === 'string' && value.trim().length >= min && value.length <= max
export const emailAddress = value => typeof value === 'string' ? value.trim().toLowerCase() : ''
export const validEmail = value => value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
export const validNewPassword = value => typeof value === 'string' && value.length >= 12 && Buffer.byteLength(value, 'utf8') <= 72 && value.trim().length > 0
export const validLoginPassword = value => typeof value === 'string' && value.length > 0 && value.length <= 1024
export const moods = new Set(['happy','melancholy','cozy','curious','adventurous','calm','romantic','focused','stressed'])
