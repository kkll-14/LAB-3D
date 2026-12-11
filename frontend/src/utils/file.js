const baseURL = import.meta.env.VITE_API_BASE_URL || ''

export function fileUrl(path) {
  if (!path) return ''
  if (path.startsWith('http://') || path.startsWith('https://')) return path
  return `${baseURL}${path}`
}
