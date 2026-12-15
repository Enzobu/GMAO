/**
 * Returns ranges in the original label for ordered, partial search terms.
 * The normalized index map keeps the highlight aligned with accented text.
 */
export function findSelectMatches(
  label: string,
  query: string,
): Array<{ start: number; end: number }> | null {
  const tokens = fold(query).trim().split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return []

  let normalized = ""
  const offsets: Array<{ start: number; end: number }> = []
  let originalOffset = 0

  for (const character of label) {
    const start = originalOffset
    originalOffset += character.length
    const folded = fold(character)
    for (const letter of folded) {
      normalized += letter
      offsets.push({ start, end: originalOffset })
    }
  }

  let from = 0
  const ranges: Array<{ start: number; end: number }> = []

  for (const token of tokens) {
    const index = normalized.indexOf(token, from)
    if (index === -1) return null

    const start = offsets[index]?.start
    const end = offsets[index + token.length - 1]?.end
    if (start === undefined || end === undefined) return null
    ranges.push({ start, end })
    from = index + token.length
  }

  return ranges
}

function fold(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("fr")
}
