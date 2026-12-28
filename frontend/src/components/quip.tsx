import { useState } from "react"

import { pickQuip } from "@/lib/fun"

// A small garage joke under an empty-state message; the real message stays
// untouched above it so the meaning is never lost.
export function Quip() {
  const [quip] = useState(() => pickQuip())

  return <span className="mt-1 block text-xs italic opacity-70">{quip}</span>
}
