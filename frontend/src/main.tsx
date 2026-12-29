import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import './index.css'
import App from './App.tsx'
import { initTheme } from './lib/theme.ts'

const queryClient = new QueryClient();

initTheme();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client = {queryClient}>
      <App />
      <ReactQueryDevtools initialIsOpen = {false} />
    </QueryClientProvider>
  </StrictMode>,
)
