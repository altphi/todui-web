export function formatTime(secs: number): string {
  if (secs === 0) return ''
  const hours = Math.floor(secs / 3600)
  const minutes = Math.floor((secs % 3600) / 60)
  const seconds = secs % 60
  if (hours === 0 && minutes === 0) return `${seconds}s`
  if (hours === 0 && seconds === 0) return `${minutes}m`
  if (hours === 0) return `${minutes}m${seconds}s`
  if (minutes === 0 && seconds === 0) return `${hours}h`
  if (minutes === 0) return `${hours}h${seconds}s`
  if (seconds === 0) return `${hours}h${minutes}m`
  return `${hours}h${minutes}m${seconds}s`
}

export function parseTimeStr(s: string): number | null {
  if (!s) return null
  let hours = 0
  let minutes = 0
  let seconds = 0
  let numBuf = ''
  for (const c of s) {
    if (c >= '0' && c <= '9') {
      numBuf += c
    } else if (c === 'h') {
      hours = parseInt(numBuf, 10)
      if (isNaN(hours)) return null
      numBuf = ''
    } else if (c === 'm') {
      minutes = parseInt(numBuf, 10)
      if (isNaN(minutes)) return null
      numBuf = ''
    } else if (c === 's') {
      seconds = parseInt(numBuf, 10)
      if (isNaN(seconds)) return null
      numBuf = ''
    } else {
      return null
    }
  }
  if (numBuf) return null
  if (hours === 0 && minutes === 0 && seconds === 0) return null
  return hours * 3600 + minutes * 60 + seconds
}
