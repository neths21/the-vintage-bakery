import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { AuthProvider } from './app/AuthContext'
import Layout from './app/Layout'
import Login from './app/Login'
import { RequireAuth, RequirePermission } from './app/RequirePermission'
import Dashboard from './features/dashboard/Dashboard'
import Alerts from './features/inventory/Alerts'
import { Categories, Suppliers } from './features/inventory/Directory'
import Finished from './features/inventory/Finished'
import Ingredients from './features/inventory/Ingredients'
import Movements from './features/inventory/Movements'
import PurchaseOrders from './features/inventory/PurchaseOrders'
import type { Permission } from './lib/permissions'
import './index.css'

const guard = (perm: Permission, el: React.ReactNode) => <RequirePermission perm={perm}>{el}</RequirePermission>

const router = createBrowserRouter([
  { path: '/login', element: <Login /> },
  {
    element: <RequireAuth><Layout /></RequireAuth>,
    children: [
      { index: true, element: <Dashboard /> },
      { path: 'inventory', element: guard('inventory:read', <Ingredients />) },
      { path: 'finished', element: guard('finished:read', <Finished />) },
      { path: 'movements', element: guard('inventory:read', <Movements />) },
      { path: 'purchase-orders', element: guard('po:write', <PurchaseOrders />) },
      { path: 'suppliers', element: guard('supplier:write', <Suppliers />) },
      { path: 'categories', element: guard('inventory:write', <Categories />) },
      { path: 'alerts', element: <Alerts /> },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { staleTime: 5_000, refetchOnWindowFocus: false } } })}>
      <AuthProvider><RouterProvider router={router} /></AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
)
