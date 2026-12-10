"use client"

import { useEffect } from "react"
import { signOut } from "next-auth/react"

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? ""

/**
 * Termina a sessão quando a API responde 401 (token expirado ou inválido),
 * para o utilizador não ficar num backoffice "vazio" sem perceber porquê.
 */
export function ApiAuthGuard() {
  useEffect(() => {
    if (!API_URL) return

    const originalFetch = window.fetch
    let signingOut = false

    window.fetch = async (...args) => {
      const response = await originalFetch(...args)
      const input = args[0]
      const url =
        typeof input === "string" ? input : input instanceof URL ? input.href : input.url

      if (response.status === 401 && url.startsWith(API_URL) && !signingOut) {
        signingOut = true
        signOut({ callbackUrl: "/login" })
      }

      return response
    }

    return () => {
      window.fetch = originalFetch
    }
  }, [])

  return null
}
