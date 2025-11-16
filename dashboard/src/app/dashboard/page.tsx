import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { DashboardOverview } from '@/components/dashboard/DashboardOverview'
import { Sidebar } from '@/components/layout/Sidebar'

export default async function Dashboard() {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect('/auth/signin')
  }

  return (
    <div className="min-h-screen bg-[#050716]">
      <Sidebar />
      <main className="md:pl-64">
        <DashboardOverview />
      </main>
    </div>
  )
}