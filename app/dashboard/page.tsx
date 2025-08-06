import { redirect } from "next/navigation"
import { createServerComponentClient } from "@supabase/auth-helpers-nextjs"
import { cookies } from "next/headers"
import AdminDashboard from "@/components/admin-dashboard"
import TenantDashboard from "@/components/tenant-dashboard"
import ClientDashboard from "@/components/client-dashboard"
import SellerDashboard from "@/components/seller-dashboard"
import ImpersonationDashboard from "@/components/impersonation-dashboard"

export default async function Dashboard() {
  const supabase = createServerComponentClient({ cookies })

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/")
  }

  // Verificar se é admin
  const { data: adminUser } = await supabase
    .from("admin_users")
    .select("*")
    .eq("email", user.email)
    .single()

  // Verificar se é vendedor
  const { data: sellerUser } = await supabase
    .from("vendedores")
    .select("*")
    .eq("email", user.email)
    .eq("active", true)
    .single()

  // Verificar se é usuário regular
  const { data: regularUser } = await supabase
    .from("users")
    .select("*")
    .eq("email", user.email)
    .single()

  if (adminUser) {
    // Se é admin, renderizar o dashboard especial que pode lidar com impersonation
    return <ImpersonationDashboard adminUser={adminUser} />
  } else if (sellerUser) {
    // É um vendedor ativo
    return <SellerDashboard user={{ id: user.id, email: user.email, name: sellerUser.nome }} />
  } else if (regularUser) {
    // Verificar se tem configuração de tenant (é lojista)
    const { data: tenantConfig } = await supabase
      .from("tenantsconfigs")
      .select("*")
      .eq("owner_user_id", regularUser.id)
      .single()

    if (tenantConfig) {
      return <TenantDashboard tenantConfig={tenantConfig} />
    } else {
      // É um cliente regular
      return <ClientDashboard user={regularUser} />
    }
  } else {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Acesso Negado</h1>
          <p className="text-gray-600">Seu usuário não tem permissão para acessar este sistema.</p>
        </div>
      </div>
    )
  }
}
