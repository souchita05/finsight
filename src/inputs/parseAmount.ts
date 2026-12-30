export function parseAmount(raw: string) {
  const text = raw.trim().replace(/^₹\s*/, '')
  if (!/^(?:\d+|\d{1,2}(?:,\d{2})*,\d{3}|\d{1,3}(?:,\d{3})+)(?:\.\d{0,2})?$/.test(text)) return NaN
  return Number(text.replaceAll(',', ''))
}
