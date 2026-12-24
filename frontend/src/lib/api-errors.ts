import { isAxiosError } from "axios"

export type Violation = {
  propertyPath: string
  message: string
}

type ViolationBody = {
  violations?: Array<{ propertyPath?: unknown; message?: unknown }>
}

// API Platform answers an invalid payload with a 422 whose body lists the
// violations. Any other status is not a validation problem: callers keep their
// generic message for those (500, network down, ...).
export function getViolations(error: unknown): Violation[] {
  if (!isAxiosError(error) || error.response?.status !== 422) {
    return []
  }

  const body = error.response.data as ViolationBody | undefined

  if (!Array.isArray(body?.violations)) {
    return []
  }

  return body.violations.flatMap((violation) => {
    if (typeof violation.message !== "string" || violation.message === "") {
      return []
    }

    return [{
      propertyPath:
        typeof violation.propertyPath === "string" ? violation.propertyPath : "",
      message: violation.message,
    }]
  })
}

// First message per field, to display it next to the matching input.
export function getFieldErrors(error: unknown): Record<string, string> {
  const fieldErrors: Record<string, string> = {}

  for (const { propertyPath, message } of getViolations(error)) {
    if (propertyPath !== "" && !(propertyPath in fieldErrors)) {
      fieldErrors[propertyPath] = message
    }
  }

  return fieldErrors
}

// The violation messages when the API sent some, `fallback` otherwise.
export function saveErrorMessage(error: unknown, fallback: string): string {
  const messages = [...new Set(getViolations(error).map(({ message }) => message))]

  return messages.length > 0 ? messages.join(" ") : fallback
}
