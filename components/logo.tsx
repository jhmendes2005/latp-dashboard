import Image from "next/image"

interface LogoProps {
  width?: number
  height?: number
  className?: string
}

export default function Logo({ width = 200, height = 80, className = "" }: LogoProps) {
  return (
    <Image
      src="/logo.png"
      alt="Lead Auto PRO - Sistema de Gestão IA"
      width={width}
      height={height}
      className={`h-auto w-auto ${className}`}
      priority
    />
  )
}
