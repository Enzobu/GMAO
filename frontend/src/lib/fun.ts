// Pure helpers behind the small "just for fun" touches (copy levels, Konami
// code, fuel gauge, empty-state quips). Kept free of React and the DOM so they
// can be unit tested.

const COPY_MESSAGES = [
  "Copié !",
  "Copié… encore",
  "Ok c'est bon, vous avez compris",
  "Vous allez l'user",
] as const

// Each click inside the idle window goes one level up, like Discord's copy.
export function copyMessage(count: number): string {
  if (count < 1) {
    return ""
  }

  if (count <= COPY_MESSAGES.length) {
    return COPY_MESSAGES[count - 1]
  }

  return `🔥 Copié ×${count}`
}

export const KONAMI_CODE = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
  "b",
  "a",
] as const

// Returns the new progress in the sequence; a wrong key restarts it (a first
// key that matches the start of the code counts as step one).
export function advanceKonami(progress: number, key: string): number {
  const normalized = key.length === 1 ? key.toLowerCase() : key

  if (normalized === KONAMI_CODE[progress]) {
    return progress + 1
  }

  return normalized === KONAMI_CODE[0] ? 1 : 0
}

export function isKonamiComplete(progress: number): boolean {
  return progress >= KONAMI_CODE.length
}

// Needle of the fuel gauge: 0 % = empty (-90°, pointing left), 100 % = full
// (+90°, pointing right). Out-of-range values are clamped.
export function needleAngle(percentage: number): number {
  const clamped = Math.min(100, Math.max(0, percentage))

  return -90 + (clamped / 100) * 180
}

export const EMPTY_QUIPS = [
  "Le garage est calme… trop calme.",
  "Vide comme un réservoir le lundi matin.",
  "Rien à signaler, chef.",
  "Même le chat du garage fait la sieste.",
  "Pas un boulon en vue.",
  "Ça sent le moteur froid.",
] as const

export function pickQuip(random: number = Math.random()): string {
  const index = Math.min(
    EMPTY_QUIPS.length - 1,
    Math.floor(random * EMPTY_QUIPS.length),
  )

  return EMPTY_QUIPS[index]
}

export function prefersReducedMotion(): boolean {
  return globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
}

// jsdom (unit tests) has no matchMedia: animations are skipped there.
export function canAnimate(): boolean {
  return typeof globalThis.matchMedia === "function" && !prefersReducedMotion()
}
