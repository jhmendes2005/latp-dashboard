import type React from "react"
import "./globals.css"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import { ThemeProvider } from "@/components/theme-provider"
import ImpersonationWrapper from "@/components/impersonation-wrapper"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Lead Auto PRO - Sistema de Gestão IA",
  description: "Sistema inteligente de gestão para concessionárias e vendedores de veículos com IA integrada",
  keywords: "gestão, veículos, IA, concessionária, vendas, leads, automóveis",
  authors: [{ name: "Lead Auto PRO" }],
  creator: "Lead Auto PRO",
  publisher: "Lead Auto PRO",
  robots: "index, follow",
  openGraph: {
    title: "Lead Auto PRO - Sistema de Gestão IA",
    description: "Sistema inteligente de gestão para concessionárias e vendedores de veículos com IA integrada",
    type: "website",
    locale: "pt_BR",
  },
  twitter: {
    card: "summary_large_image",
    title: "Lead Auto PRO - Sistema de Gestão IA",
    description: "Sistema inteligente de gestão para concessionárias e vendedores de veículos com IA integrada",
  },
  viewport: "width=device-width, initial-scale=1",
  themeColor: "#1e40af",
    generator: 'v0.dev'
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="apple-touch-icon" href="/favicon.ico" />
        <meta name="theme-color" content="#1e40af" />
      </head>
      <body className={inter.className}>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
          <ImpersonationWrapper>{children}</ImpersonationWrapper>
        </ThemeProvider>
      </body>
    </html>
  )
}
