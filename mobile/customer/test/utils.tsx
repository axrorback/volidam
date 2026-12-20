import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import React, { type ReactElement } from 'react'

export function withQuery(el: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false, gcTime: Infinity } } })
  return <QueryClientProvider client={client}>{el}</QueryClientProvider>
}

export const nav = () => ({ navigate: jest.fn(), replace: jest.fn(), goBack: jest.fn() }) as never
