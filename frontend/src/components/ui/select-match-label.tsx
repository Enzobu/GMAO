import { Fragment } from "react"

interface SelectMatchLabelProps {
  label: string
  matches: readonly { start: number; end: number }[]
}

export function SelectMatchLabel({ label, matches }: Readonly<SelectMatchLabelProps>) {
  if (matches.length === 0) return label

  return (
    <>
      {matches.map(({ start, end }, index) => {
        const before = label.slice(matches[index - 1]?.end ?? 0, start)
        const match = label.slice(start, end)

        return (
          <Fragment key={index}>
            {before}
            <mark className="rounded-sm bg-primary/10 font-semibold text-primary">
              {match}
            </mark>
          </Fragment>
        )
      })}
      {label.slice(matches[matches.length - 1]?.end ?? 0)}
    </>
  )
}
