import { auth } from "@/lib/auth"
import { DashboardOverview } from "@/components/dashboard/dashboard-overview"

export default async function DashboardPage() {
  const session = await auth()

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Dashboard</h2>
        <p className="text-muted-foreground">Resumo das marcações, ano a ano</p>
      </div>
      <DashboardOverview
        token={session?.user.accessToken}
        isAdmin={session?.user.role === "ADMIN"}
      />
    </div>
  )
}
