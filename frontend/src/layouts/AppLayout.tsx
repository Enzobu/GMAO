import { useEffect, useRef, useState, type TouchEvent } from "react"
import {
  Bell,
  BookOpen,
  CarFront,
  House,
  Menu,
  Settings,
  User,
  Warehouse,
  Wrench,
  LogOut,
  ShoppingCart,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { NavLink, Outlet, useLocation } from "react-router-dom"
import { revokeSession } from "@/api/auth"
import { Button } from "@/components/ui/button"
import { KonamiCar } from "@/components/konami-car"
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard"
import { swipeDirection } from "@/lib/swipe"
import { useEdgeSwipe } from "@/hooks/use-edge-swipe"
import { playHorn } from "@/lib/horn"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { GlobalSearch } from "@/components/global-search"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { ThemeToggle } from "@/components/theme-toggle"
import { useAuthStore } from "@/stores/auth-store"

const navigation = [
  {
    label: "Accueil",
    icon: House,
    path: "/dashboard",
  },
  {
    label: "Véhicules",
    icon: CarFront,
    path: "/vehicles",
  },
  {
    label: "Interventions",
    icon: Wrench,
    path: "/interventions",
  },
  {
    label: "Stock",
    icon: Warehouse,
    path: "/parts",
  },
  {
    label: "Commandes",
    icon: ShoppingCart,
    path: "/orders",
  },
  {
    label: "Utilisateurs",
    icon: User,
    path: "/users",
  },
]

const documentationUrl = import.meta.env.VITE_DOCS_URL ?? "/docs/"

export default function AppLayout() {
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const isAdmin = user?.roles.includes("ROLE_ADMIN") ?? false
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const { pathname, search } = useLocation()

  // Swipe from the very left edge opens the menu (small screens).
  useEdgeSwipe(() => setIsMobileMenuOpen(true), !isMobileMenuOpen)
  const menuSwipeHandlers = useCloseOnSwipeLeft(() => setIsMobileMenuOpen(false))

  useEffect(() => {
    globalThis.scrollTo({ top: 0, left: 0, behavior: "auto" })
  }, [pathname, search])

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="flex min-w-0">
        {/* Sidebar */}
        <aside
          className={[
            "fixed inset-y-0 left-0 z-50 hidden w-60 border-r",
            "border-border bg-sidebar lg:block",
          ].join(" ")}
        >
          <SidebarContent isAdmin={isAdmin} />
        </aside>

        {/* Main */}
        <div className="flex min-h-screen min-w-0 flex-1 flex-col lg:pl-60">
          {/* Header */}
          <header
            className={[
              "sticky top-0 z-40 border-b border-border",
              "bg-background/80 backdrop-blur",
            ].join(" ")}
          >
            <div
              className={[
                "flex h-14 min-w-0 items-center gap-2 px-3",
                "sm:gap-3 sm:px-6"
              ].join(" ")}
            >
              <Sheet
                open={isMobileMenuOpen}
                onOpenChange={setIsMobileMenuOpen}
              >
                <SheetTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-8.5 shrink-0 lg:hidden"
                  >
                    <Menu className="h-4 w-4" />
                    <span className="sr-only">Ouvrir le menu</span>
                  </Button>
                </SheetTrigger>

                <SheetContent
                  side="left"
                  // Radix focuses the panel on open: no browser focus outline on it.
                  className="w-[18rem] p-0 outline-none focus-visible:outline-none"
                  showCloseButton={false}
                  {...menuSwipeHandlers}
                >
                  <SheetHeader className="sr-only">
                    <SheetTitle>Navigation</SheetTitle>
                  </SheetHeader>

                  <SidebarContent
                    isAdmin={isAdmin}
                    onNavigate={() => setIsMobileMenuOpen(false)}
                  />
                </SheetContent>
              </Sheet>

              <GlobalSearch className="max-w-none flex-1" />

              {/* Right */}
              <div
                className={[
                  "ml-auto flex shrink-0 items-center gap-2",
                  "sm:gap-3",
                ].join(" ")}
              >
                <ThemeToggle />

                <Button
                  variant="outline"
                  size="icon"
                  className="hidden size-8.5 sm:inline-flex"
                >
                  <Bell className="h-4 w-4" />
                </Button>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      className={[
                        "flex items-center gap-2.5 rounded-lg border",
                        "border-border bg-card p-1 shadow-card transition",
                        "outline-none hover:bg-muted focus-visible:ring-3",
                        "focus-visible:ring-ring/50 sm:py-1 sm:pr-3",
                      ].join(" ")}
                    >
                      <div
                        className={[
                          "flex size-7 items-center justify-center",
                          "rounded-full bg-accent text-xs font-semibold",
                          "text-accent-foreground",
                        ].join(" ")}
                      >
                        {user?.initials ?? "?"}
                      </div>

                      <div className="hidden text-left sm:block">
                        <p className="text-[13px] leading-tight font-medium">
                          {user?.displayName ?? user?.email ?? "Utilisateur"}
                        </p>

                        <p className="text-[11px] leading-tight text-muted-foreground">
                          {isAdmin
                            ? "Administrateur"
                            : "Utilisateur"}
                        </p>
                      </div>
                    </button>
                  </DropdownMenuTrigger>

                  <DropdownMenuContent
                    align="end"
                    className="w-56 rounded-m p-2"
                  >
                    <DropdownMenuItem className="cursor-pointer">
                      <NavLink
                        to="/profile"
                        className="flex w-full items-center"
                      >
                        <Settings className="mr-2 h-4 w-4" />
                        Paramètres du profil
                      </NavLink>
                    </DropdownMenuItem>

                    <DropdownMenuSeparator />

                    <DropdownMenuItem
                      variant="destructive"
                      className={[
                        "cursor-pointer text-destructive focus:text-destructive",
                        "[&_svg]:text-destructive",
                      ].join(" ")}
                      onClick={async () => {
                        await revokeSession()
                        logout()
                        globalThis.location.href = "/login"
                      }}
                    >
                      <LogOut className="mr-2 h-4 w-4 text-destructive" />
                      Déconnexion
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </header>

          {/* Content */}
          <main className="min-w-0 flex-1 p-4 sm:p-6">
            <div className="mx-auto w-full max-w-[1280px]">
              <Breadcrumbs />
              <Outlet />
            </div>
          </main>
          <UnsavedChangesGuard key={pathname} />
          <KonamiCar />
        </div>
      </div>
    </div>
  )
}

// Swiping the open menu to the left puts it away.
function useCloseOnSwipeLeft(close: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null)

  return {
    onTouchStart: (event: TouchEvent<HTMLElement>) => {
      const touch = event.touches[0]

      start.current =
        event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null
    },
    onTouchEnd: (event: TouchEvent<HTMLElement>) => {
      const origin = start.current
      start.current = null

      if (!origin) {
        return
      }

      const touch = event.changedTouches[0]

      if (swipeDirection(touch.clientX - origin.x, touch.clientY - origin.y) === "next") {
        close()
      }
    },
  }
}

// Easter egg: holding the logo honks the horn.
function HornLogo() {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [honks, setHonks] = useState(0)

  function stop() {
    if (timer.current) {
      clearTimeout(timer.current)
      timer.current = null
    }
  }

  return (
    <div
      key={honks}
      onPointerDown={() => {
        stop()
        timer.current = setTimeout(() => {
          playHorn()
          setHonks((current) => current + 1)
        }, 600)
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(event) => event.preventDefault()}
      className={[
        "flex h-10 w-10 items-center justify-center rounded-xl select-none",
        "bg-primary text-primary-foreground shadow-card",
        honks > 0 ? "animate-honk" : "",
      ].join(" ")}
    >
      <Wrench className="h-5 w-5" />
    </div>
  )
}

type SidebarContentProps = Readonly<{
  isAdmin: boolean
  onNavigate?: () => void
}>

function SidebarContent({ isAdmin, onNavigate }: SidebarContentProps) {
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-border p-4">
        <div className="flex items-center gap-3">
          <HornLogo />

          <div>
            <h1 className="text-sm leading-tight font-semibold">GMAO</h1>
            <p className="text-xs text-muted-foreground">
              Gestion d'entretien
            </p>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 p-3">
        {navigation.map((item) => (
          <SidebarNavLink
            key={item.path}
            item={item}
            onNavigate={onNavigate}
          />
        ))}
      </nav>

      <div className="space-y-0.5 border-t border-border p-3">
        <SidebarExternalLink href={documentationUrl} onNavigate={onNavigate}>
          Documentation
        </SidebarExternalLink>

        <SidebarFooterLink to="/settings" onNavigate={onNavigate}>
          Paramètres
        </SidebarFooterLink>

        {isAdmin && (
          <SidebarFooterLink
            to="/configuration"
            onNavigate={onNavigate}
            className="mt-0"
          >
            Configuration
          </SidebarFooterLink>
        )}
      </div>
    </div>
  )
}

type SidebarNavLinkProps = Readonly<{
  item: (typeof navigation)[number]
  onNavigate?: () => void
}>

function SidebarNavLink({ item, onNavigate }: SidebarNavLinkProps) {
  const Icon = item.icon

  return (
    <NavLink
      to={item.path}
      onClick={onNavigate}
      className={({ isActive }) => [
        "flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm",
        "font-medium transition-colors",
        isActive
          ? "bg-accent text-accent-foreground"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
      ].join(" ")}
    >
      <Icon className="h-4 w-4" />
      {item.label}
    </NavLink>
  )
}

type SidebarFooterLinkProps = Readonly<{
  to: string
  children: string
  onNavigate?: () => void
  className?: string
}>

type SidebarExternalLinkProps = Readonly<{
  href: string
  children: string
  onNavigate?: () => void
}>

function SidebarExternalLink({
  href,
  children,
  onNavigate,
}: SidebarExternalLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      onClick={onNavigate}
      className={[
        "flex h-9 items-center rounded-lg px-2.5 text-sm",
        "font-medium text-muted-foreground transition-colors",
        "hover:bg-muted hover:text-foreground",
      ].join(" ")}
    >
      <BookOpen className="mr-2.5 h-4 w-4" />
      {children}
    </a>
  )
}

function SidebarFooterLink({
  to,
  children,
  onNavigate,
  className,
}: SidebarFooterLinkProps) {
  return (
    <NavLink
      to={to}
      onClick={onNavigate}
      className={({ isActive }) => [
        "flex h-9 items-center rounded-lg px-2.5 text-sm",
        "font-medium transition-colors",
        isActive
          ? "bg-accent text-accent-foreground"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
        className,
      ].filter(Boolean).join(" ")}
    >
      <Settings className="mr-2.5 h-4 w-4" />
      {children}
    </NavLink>
  )
}
