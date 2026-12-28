import type { ComponentProps, ReactNode } from "react"
import { Link } from "react-router-dom"
import { ArrowLeft } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Quip } from "@/components/quip"
import { Input } from "@/components/ui/input"

export function PageHeader({
  title,
  description,
  backTo,
  backLabel = "Retour",
  actions,
}: Readonly<{
  title: string
  description?: ReactNode
  backTo?: string
  backLabel?: string
  actions?: ReactNode
}>) {
  return (
    <div
      className={[
        "flex flex-col gap-3 sm:flex-row sm:items-start",
        "sm:justify-between",
      ].join(" ")}
    >
      <div>
        <h1 className="text-[22px] leading-tight font-semibold tracking-tight">{title}</h1>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {backTo && (
          <Button variant="outline" asChild>
            <Link to={backTo}>
              <ArrowLeft />
              {backLabel}
            </Link>
          </Button>
        )}
        {actions}
      </div>
    </div>
  )
}

export function DetailItem({
  label,
  value,
  boxed = false,
}: Readonly<{ label: string; value: string; boxed?: boolean }>) {
  return (
    <div className={boxed ? "rounded-lg border bg-muted/50 p-3" : undefined}>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 font-medium">{value}</div>
    </div>
  )
}

export function EmptyCard({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <Card>
      <CardContent className="py-8 text-sm text-muted-foreground">
        {children}
        <Quip />
      </CardContent>
    </Card>
  )
}

export function ErrorMessage({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div
      className={[
        "rounded-lg border border-destructive/30 bg-destructive-soft",
        "p-4 text-sm text-destructive",
      ].join(" ")}
    >
      {children}
    </div>
  )
}

export function Field({
  label,
  value,
  onChange,
  required,
  error,
  ...props
}: Readonly<{
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
} & Omit<ComponentProps<typeof Input>, "value" | "onChange">>) {
  return (
    <label className="grid gap-1.5 text-sm font-medium">
      <LabelText label={label} required={required} />
      <Input
        value={value}
        required={required}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        {...props}
      />
      {error && (
        <span role="alert" className="text-sm font-normal text-destructive">
          {error}
        </span>
      )}
    </label>
  )
}

export function LabelText({
  label,
  required,
}: Readonly<{ label: string; required?: boolean }>) {
  return (
    <span>
      {label}
      {required && <span className="text-destructive"> *</span>}
    </span>
  )
}
