import { createClientComponentClient } from "@supabase/auth-helpers-nextjs"

// Cliente Supabase com configuração otimizada
export const createOptimizedSupabaseClient = () => {
  return createClientComponentClient({
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL!,
    supabaseKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    options: {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
      global: {
        headers: {
          "x-application-name": "vehicle-management-system",
        },
      },
    },
  })
}

// Hook para usar o cliente otimizado
export const useSupabase = () => {
  return createOptimizedSupabaseClient()
}
