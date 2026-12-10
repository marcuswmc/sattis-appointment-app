"use client"

import { SessionProvider } from "next-auth/react"
import React from "react"
import { ApiAuthGuard } from "./api-auth-guard"

export function AuthProvider({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <ApiAuthGuard />
      {children}
    </SessionProvider>
  )
}