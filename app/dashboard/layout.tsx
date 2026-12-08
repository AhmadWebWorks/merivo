import type { Metadata } from "next"
import Link from "next/link"
import { AppSidebar } from "@/components/dashboard/app-sidebar"
import { Topbar } from "@/components/dashboard/topbar"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s · Merivo" },
  robots: { index: false },
}

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset className="min-w-0 bg-muted">
        <Topbar />
        <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-4 py-5 sm:px-5 md:px-7 md:py-7 xl:px-8">
          <div className="flex-1">{children}</div>
          <footer className="mt-12 flex flex-col gap-2 border-t border-border/70 pt-5 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <span>© {new Date().getFullYear()} Merivo</span>
            <span>
              Designed &amp; developed by{" "}
              <a
                href="https://ahmadwebworks.dev"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-foreground transition-colors hover:text-primary"
              >
                Ahmad WebWorks
              </a>
            </span>
          </footer>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
