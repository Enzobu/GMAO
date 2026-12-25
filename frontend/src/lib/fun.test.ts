import { describe, expect, it } from "vitest"

import {
  advanceKonami,
  copyMessage,
  EMPTY_QUIPS,
  isKonamiComplete,
  KONAMI_CODE,
  needleAngle,
  pickQuip,
} from "@/lib/fun"

describe("copyMessage", () => {
  it("goes up one level per click then keeps counting", () => {
    expect(copyMessage(0)).toBe("")
    expect(copyMessage(1)).toBe("Copié !")
    expect(copyMessage(2)).toBe("Copié… encore")
    expect(copyMessage(4)).toBe("Vous allez l'user")
    expect(copyMessage(5)).toBe("🔥 Copié ×5")
    expect(copyMessage(12)).toBe("🔥 Copié ×12")
  })
})

describe("advanceKonami", () => {
  function play(keys: string[]) {
    return keys.reduce((progress, key) => advanceKonami(progress, key), 0)
  }

  it("completes on the full sequence, whatever the letter case", () => {
    expect(isKonamiComplete(play([...KONAMI_CODE]))).toBe(true)
    expect(isKonamiComplete(play([...KONAMI_CODE.slice(0, 8), "B", "A"]))).toBe(true)
  })

  it("restarts on a wrong key", () => {
    expect(play(["ArrowUp", "ArrowUp", "x"])).toBe(0)
    expect(isKonamiComplete(play([...KONAMI_CODE.slice(0, 5), "x", ...KONAMI_CODE.slice(5)]))).toBe(false)
  })

  it("counts a repeated first key as a new start", () => {
    expect(play(["ArrowUp", "ArrowUp", "ArrowUp"])).toBe(1)
  })
})

describe("needleAngle", () => {
  it("maps 0-100 % to -90..90 degrees and clamps", () => {
    expect(needleAngle(0)).toBe(-90)
    expect(needleAngle(50)).toBe(0)
    expect(needleAngle(100)).toBe(90)
    expect(needleAngle(-20)).toBe(-90)
    expect(needleAngle(180)).toBe(90)
  })
})

describe("pickQuip", () => {
  it("always returns one of the quips", () => {
    expect(pickQuip(0)).toBe(EMPTY_QUIPS[0])
    expect(pickQuip(0.999)).toBe(EMPTY_QUIPS[EMPTY_QUIPS.length - 1])
    expect(EMPTY_QUIPS).toContain(pickQuip())
  })
})
