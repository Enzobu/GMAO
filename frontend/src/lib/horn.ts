// A synthesised two-tone car horn ("pouet"), no audio file. Only ever called
// from a user gesture, so browsers allow the AudioContext to start.
export function playHorn(): void {
  const AudioContextClass = globalThis.AudioContext
  if (!AudioContextClass) {
    return
  }

  const context = new AudioContextClass()
  const gain = context.createGain()
  const now = context.currentTime

  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(0.25, now + 0.03)
  gain.gain.setValueAtTime(0.25, now + 0.28)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4)
  gain.connect(context.destination)

  for (const frequency of [392, 494]) {
    const oscillator = context.createOscillator()
    oscillator.type = "sawtooth"
    oscillator.frequency.value = frequency
    oscillator.connect(gain)
    oscillator.start(now)
    oscillator.stop(now + 0.42)
  }

  setTimeout(() => void context.close(), 600)
}
