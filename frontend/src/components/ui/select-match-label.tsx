import { Fragment } from "react"

interface SelectMatchLabelProps {
  label: string
  matches: readonly { start: number; end: number }[]
}

export function SelectMatchLabel({ label, matches }: Readonly<SelectMatchLabelProps>) {
  if (matches.length === 0) return label

  let position = 0

  return (
    <>
      {matches.map(({ start, end }, index) => {
        const before = label.slice(position, start)
        const match = label.slice(start, end)
        position = end

        return (
          <Fragment key={index}>
            {before}
            <mark className="rounded-sm bg-primary/10 font-semibold text-primary">
              {match}
            </mark>
          </Fragment>
        )
      })}
      {label.slice(position)}
    </>
  )
}
