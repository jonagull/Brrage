'use client'

import { useAuthStore } from '@shared'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { AppSidebar } from '@/components/AppSidebar'
import { Header } from '@/components/Header'
import { CallConfirmProvider } from '@/components/CallConfirmProvider'
import { ScanRunner, ScanStatusBadge } from '@/components/ScanRunner'

export function AppShell({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuthStore()

  if (isLoading) {
    return <div className="flex flex-1" />
  }

  if (isAuthenticated) {
    return (
      <CallConfirmProvider>
        <SidebarProvider>
          <AppSidebar />
          <SidebarInset>
            <header className="flex h-12 shrink-0 items-center border-b px-4">
              <SidebarTrigger />
              <ScanStatusBadge />
            </header>
            <div className="flex flex-1 flex-col">
              {children}
            </div>
          </SidebarInset>
        </SidebarProvider>
        <ScanRunner />
      </CallConfirmProvider>
    )
  }

  return (
    <>
      <Header />
      <div className="flex flex-1 flex-col">
        {children}
      </div>
    </>
  )
}
