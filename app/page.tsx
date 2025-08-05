import { redirect } from "next/navigation"
import { createServerComponentClient } from "@supabase/auth-helpers-nextjs"
import { cookies } from "next/headers"
import LoginForm from "@/components/login-form"
import Image from "next/image"

export default async function Home() {
  const supabase = createServerComponentClient({ cookies })

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user) {
    redirect("/dashboard")
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <div className="flex justify-center mb-6">
            <Image src="/logo.png" alt="Lead Auto PRO" width={200} height={80} className="h-20 w-auto" priority />
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">Lead Auto PRO</h2>
          <p className="mt-2 text-center text-sm text-gray-600">Sistema de Gestão IA - Faça login para acessar</p>
        </div>
        <LoginForm />
      </div>
    </div>
  )
}
