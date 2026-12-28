import { describe, expect, it } from "vitest"

import { dateInputValue, todayInputValue } from "@/lib/intervention-utils"

describe("dateInputValue", () => {
  it("keeps the date part of an API date without any time zone shift", () => {
    expect(dateInputValue("2026-06-16T00:00:00+00:00")).toBe("2026-06-16")
    expect(dateInputValue("2026-06-16T23:59:59-05:00")).toBe("2026-06-16")
    expect(dateInputValue("2026-06-16")).toBe("2026-06-16")
  })

  it("returns an empty string for a missing date", () => {
    expect(dateInputValue(null)).toBe("")
    expect(dateInputValue(undefined)).toBe("")
  })
})

describe("todayInputValue", () => {
  it("is a YYYY-MM-DD value for a date input", () => {
    expect(todayInputValue()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})
