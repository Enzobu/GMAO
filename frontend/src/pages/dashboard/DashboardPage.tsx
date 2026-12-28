import { useEffect, useState, type ReactNode } from "react"
import { Quip } from "@/components/quip"
import { CountUp } from "@/components/count-up"
import { FuelGauge } from "@/components/fuel-gauge"
import { launchConfetti } from "@/lib/confetti"
import {
  AlertTriangle,
  CarFront,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Shield,
  Wrench,
} from "lucide-react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import { Link } from "react-router-dom"

import { getDashboard } from "@/api/dashboard"
import { dashboardItemPath } from "@/lib/dashboard-links"
import type {
  DashboardData,
  DashboardMaintenanceHistoryItem,
  DashboardItemSeverity,
  DashboardItemType,
} from "@/types/dashboard"

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"

const COLLAPSED_ITEMS = 8

const itemIcons: Record<DashboardItemType, typeof Wrench> = {
  maintenance: Wrench,
  maintenance_plan: Wrench,
  insurance: Shield,
  inspection: ClipboardCheck,
}

const severityClassNames: Record<DashboardItemSeverity, string> = {
  danger: "bg-destructive-soft text-destructive",
  warning: "bg-warning-soft text-warning",
}

const CONFETTI_KEY = "gmao-confetti-shown"

function formatPercent(current: number): string {
  return `${current}%`
}

export default function DashboardPage() {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null)
  const [maintenanceHistoryYear, setMaintenanceHistoryYear] = useState(
    new Date().getFullYear(),
  )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    let isMounted = true

    async function loadDashboard() {
      try {
        setLoading(true)
        setError("")

        const data = await getDashboard(maintenanceHistoryYear)

        if (isMounted) {
          setDashboard(data)
          setMaintenanceHistoryYear(data.maintenanceHistoryYear)
        }
      } catch {
        if (isMounted) {
          setError("Impossible de charger le dashboard.")
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    void loadDashboard()

    return () => {
      isMounted = false
    }
  }, [maintenanceHistoryYear])

  const alertCount = dashboard?.stats.alerts

  // Party time, once per session, when the last alert is gone.
  useEffect(() => {
    if (
      !loading &&
      alertCount === 0 &&
      sessionStorage.getItem(CONFETTI_KEY) === null
    ) {
      sessionStorage.setItem(CONFETTI_KEY, "1")
      launchConfetti()
    }
  }, [loading, alertCount])

  const maintenanceHealth = dashboard?.stats.maintenanceHealth
  const stats: {
    title: string
    value: number | undefined
    format?: (current: number) => string
    subtitle?: string
    icon: typeof CarFront
  }[] = [
    {
      title: "Véhicules",
      value: dashboard?.stats.vehicles,
      icon: CarFront,
    },
    {
      title: "Entretiens",
      value: dashboard?.stats.maintenances,
      icon: Wrench,
    },
    {
      title: "Entretiens à jour",
      value: maintenanceHealth?.percentage,
      format: formatPercent,
      subtitle: maintenanceHealth
        ? [
            `${maintenanceHealth.upToDateVehicles}`,
            `/${maintenanceHealth.totalVehicles} véhicules`,
          ].join("")
        : undefined,
      icon: ClipboardCheck,
    },
    {
      title: "Alertes",
      value: dashboard?.stats.alerts,
      subtitle: alertCount === 0 ? "Plus rien en retard 🎉" : undefined,
      icon: AlertTriangle,
    },
  ]

  return (
    <div className="min-w-0 space-y-4">
      <div className="min-w-0">
        <h1 className="text-[22px] leading-tight font-semibold tracking-tight">
          Dashboard
        </h1>

        <p className="text-sm text-muted-foreground">
          Vue globale du parc automobile.
        </p>
      </div>

      {error && (
        <Card className="border-destructive/40 bg-destructive-soft text-destructive">
          <CardContent>
            {error}
          </CardContent>
        </Card>
      )}

      <div className="grid min-w-0 grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon

          return (
            <Card key={stat.title} size="sm" className="gap-1.5">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle
                  className={[
                    "min-w-0 text-[13px] font-normal break-words",
                    "text-muted-foreground",
                  ].join(" ")}
                >
                  {stat.title}
                </CardTitle>

                <Icon className="size-4 shrink-0 text-muted-foreground/70" />
              </CardHeader>

              <CardContent>
                <p
                  className={[
                    "text-[26px] leading-tight font-semibold tracking-tight",
                    "tabular-nums",
                    stat.title === "Alertes" && !loading && stat.value
                      ? "text-destructive"
                      : "",
                  ].join(" ")}
                >
                  {loading ? (
                    "..."
                  ) : (
                    <CountUp value={stat.value ?? 0} format={stat.format} />
                  )}
                </p>

                {stat.title === "Entretiens à jour" &&
                  !loading &&
                  maintenanceHealth && (
                    <FuelGauge percentage={maintenanceHealth.percentage} />
                  )}

                {stat.subtitle && !loading && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {stat.subtitle}
                  </p>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>

      <div
        className={[
          "grid min-w-0 items-start gap-3",
          "xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]",
        ].join(" ")}
      >
        <DashboardListCard
          title="Activité à venir"
          description={[
            "Entretiens prévus, contrôles techniques et assurances",
            "à surveiller sur les 30 prochains jours.",
          ].join(" ")}
          emptyLabel="Aucune échéance à venir."
          loading={loading}
          items={dashboard?.upcoming ?? []}
          showSeverity
        />

        <div className="grid min-w-0 gap-3">
          <MaintenanceHistoryChart
            loading={loading}
            year={maintenanceHistoryYear}
            data={dashboard?.maintenanceHistory ?? []}
            onPreviousYear={() => setMaintenanceHistoryYear((year) => year - 1)}
            onNextYear={() => setMaintenanceHistoryYear((year) => year + 1)}
          />

          <DashboardListCard
            title="Activité récente"
            description={[
              "Entretiens, contrôles techniques et assurances ajoutés",
              "sur les 30 derniers jours.",
            ].join(" ")}
            emptyLabel="Aucune activité récente."
            loading={loading}
            items={dashboard?.recentActivity ?? []}
          />
        </div>
      </div>
    </div>
  )
}

type MaintenanceHistoryChartProps = Readonly<{
  loading: boolean
  year: number
  data: DashboardMaintenanceHistoryItem[]
  onPreviousYear: () => void
  onNextYear: () => void
}>

type MaintenanceHistoryTooltipProps = Readonly<{
  active?: boolean
  payload?: Array<{
    value?: unknown
  }>
  label?: string | number
}>

function MaintenanceHistoryTooltip({
  active,
  payload,
  label,
}: MaintenanceHistoryTooltipProps) {
  if (!active || !payload?.length) {
    return null
  }

  const count = Number(payload[0].value ?? 0)

  return (
    <div
      className={[
        "rounded-lg border border-border bg-popover px-3 py-2",
        "text-sm text-popover-foreground shadow-md",
      ].join(" ")}
    >
      <p className="font-medium">
        {label}
      </p>
      <p className="text-muted-foreground">
        {count} entretien{count > 1 ? "s" : ""}
      </p>
    </div>
  )
}

function MaintenanceHistoryChart({
  loading,
  year,
  data,
  onPreviousYear,
  onNextYear,
}: MaintenanceHistoryChartProps) {
  const hasMaintenance = data.some((item) => item.count > 0)

  return (
    <Card className="min-w-0 gap-0 py-0">
      <CardHeader className={CARD_HEADER_CLASS}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <CardTitle className="text-sm font-semibold">
              Entretiens réalisés
            </CardTitle>

            <p className="text-xs text-muted-foreground">
              Volume mensuel du 1er janvier au 1er janvier suivant.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={onPreviousYear}
              disabled={loading}
              aria-label="Année précédente"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <div className="min-w-12 text-center text-sm font-medium tabular-nums">
              {year}
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={onNextYear}
              disabled={loading}
              aria-label="Année suivante"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="px-4 py-4">
        {loading ? (
          <div className="h-56 animate-pulse rounded-lg bg-muted" />
        ) : (
          <div className="min-w-0 space-y-3">
            <div className="h-56 min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data}
                  margin={{ top: 8, right: 4, left: -24, bottom: 0 }}
                >
                  <CartesianGrid
                    vertical={false}
                    stroke="var(--border)"
                  />
                  <XAxis
                    dataKey="month"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={10}
                    interval={0}
                    tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tickMargin={6}
                    tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                  />
                  <Tooltip
                    cursor={{ fill: "var(--muted)", opacity: 0.6 }}
                    content={<MaintenanceHistoryTooltip />}
                  />
                  <Bar
                    dataKey="count"
                    fill="var(--primary)"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={22}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {!hasMaintenance && (
              <p className="text-sm text-muted-foreground">
                Aucun entretien réalisé sur cette année.
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

const CARD_HEADER_CLASS = "border-b border-border px-4 py-3"

type DashboardListCardProps = Readonly<{
  title: string
  description: string
  emptyLabel: string
  loading: boolean
  items: Array<{
    type: DashboardItemType
    title: string
    subtitle: string
    meta: string
    id: number | null
    vehicleId: number | null
    severity?: DashboardItemSeverity
  }>
  showSeverity?: boolean
}>

function DashboardListCard({
  title,
  description,
  emptyLabel,
  loading,
  items,
  showSeverity = false,
}: DashboardListCardProps) {
  const [expanded, setExpanded] = useState(false)
  const hiddenCount = Math.max(0, items.length - COLLAPSED_ITEMS)
  const visibleItems = expanded ? items : items.slice(0, COLLAPSED_ITEMS)

  let content: ReactNode

  if (loading) {
    content = (
      <div className="space-y-2 p-4">
        {["first", "second", "third"].map((item) => (
          <div key={item} className="h-12 animate-pulse rounded-lg bg-muted" />
        ))}
      </div>
    )
  } else if (items.length > 0) {
    content = (
      <div className="min-w-0 divide-y divide-border">
        {visibleItems.map((item, index) => {
          const Icon = itemIcons[item.type]
          const severityClassName = item.severity
            ? severityClassNames[item.severity]
            : "bg-accent text-accent-foreground"

          const path = dashboardItemPath(item)
          const rowClassName = [
            "flex min-w-0 items-center gap-3 px-4 py-2.5",
            path
              ? [
                "transition-colors hover:bg-muted",
                "focus-visible:outline-none focus-visible:ring-2",
                "focus-visible:ring-ring focus-visible:ring-inset",
              ].join(" ")
              : "",
          ].join(" ")
          const rowContent = (
            <>
              <div
                className={[
                  "flex size-8 shrink-0 items-center justify-center",
                  "rounded-lg",
                  showSeverity ? severityClassName : "bg-accent text-accent-foreground",
                ].join(" ")}
              >
                <Icon className="size-4" />
              </div>

              <div className="min-w-0 flex-1">
                <p className="min-w-0 text-sm leading-tight font-medium break-words">
                  {item.title}
                </p>

                <p className="min-w-0 text-[13px] break-words text-muted-foreground">
                  {item.subtitle}
                </p>
              </div>

              <span
                className={[
                  "w-fit max-w-[45%] shrink-0 rounded-full px-2 py-0.5",
                  "text-right text-xs font-medium",
                  showSeverity ? severityClassName : "text-muted-foreground",
                ].join(" ")}
              >
                {item.meta}
              </span>

              {path && (
                <ChevronRight
                  className="hidden size-4 shrink-0 text-muted-foreground/70 sm:block"
                />
              )}
            </>
          )
          const rowKey = `${item.type}-${item.title}-${item.meta}-${index}`

          return path ? (
            <Link key={rowKey} to={path} className={rowClassName}>
              {rowContent}
            </Link>
          ) : (
            <div key={rowKey} className={rowClassName}>
              {rowContent}
            </div>
          )
        })}
      </div>
    )
  } else {
    content = (
      <div className="p-8 text-center text-sm text-muted-foreground">
        {emptyLabel}
        <Quip />
      </div>
    )
  }

  return (
    <Card className="min-w-0 gap-0 py-0">
      <CardHeader className={CARD_HEADER_CLASS}>
        <CardTitle className="text-sm font-semibold">
          {title}
        </CardTitle>

        <p className="text-xs break-words text-muted-foreground">
          {description}
        </p>
      </CardHeader>

      <CardContent className="p-0">
        {content}

        {hiddenCount > 0 && !loading && (
          <div className="border-t border-border p-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full"
              aria-expanded={expanded}
              onClick={() => setExpanded((value) => !value)}
            >
              {expanded ? "Réduire" : `Voir les ${hiddenCount} autres`}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
