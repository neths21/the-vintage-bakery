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
import { Categories, CategoryForm, SupplierForm, Suppliers } from './features/inventory/Directory'
import Finished from './features/inventory/Finished'
import Ingredients, { IngredientDetail, IngredientForm, MovementForm } from './features/inventory/Ingredients'
import Movements from './features/inventory/Movements'
import PurchaseOrders, { PODetail, POForm } from './features/inventory/PurchaseOrders'
import Production, { RunDetail, RunForm } from './features/production/Production'
import Recipes, { RecipeDetail, RecipeForm } from './features/recipes/Recipes'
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
      { path: 'inventory/new', element: guard('inventory:write', <IngredientForm />) },
      { path: 'inventory/:id', element: guard('inventory:read', <IngredientDetail />) },
      { path: 'inventory/:id/edit', element: guard('inventory:write', <IngredientForm />) },
      { path: 'finished', element: guard('finished:read', <Finished />) },
      { path: 'movements', element: guard('inventory:read', <Movements />) },
      { path: 'movements/new', element: guard('movement:write', <MovementForm />) },
      { path: 'purchase-orders', element: guard('po:write', <PurchaseOrders />) },
      { path: 'purchase-orders/new', element: guard('po:write', <POForm />) },
      { path: 'purchase-orders/:id', element: guard('po:write', <PODetail />) },
      { path: 'suppliers', element: guard('supplier:write', <Suppliers />) },
      { path: 'suppliers/new', element: guard('supplier:write', <SupplierForm />) },
      { path: 'suppliers/:id', element: guard('supplier:write', <SupplierForm />) },
      { path: 'categories', element: guard('inventory:write', <Categories />) },
      { path: 'categories/new', element: guard('inventory:write', <CategoryForm />) },
      { path: 'categories/:id', element: guard('inventory:write', <CategoryForm />) },
      { path: 'recipes', element: guard('recipe:read', <Recipes />) },
      { path: 'recipes/new', element: guard('recipe:write', <RecipeForm />) },
      { path: 'recipes/:id', element: guard('recipe:read', <RecipeDetail />) },
      { path: 'recipes/:id/edit', element: guard('recipe:write', <RecipeForm />) },
      { path: 'production', element: guard('production:read', <Production />) },
      { path: 'production/new', element: guard('production:write', <RunForm />) },
      { path: 'production/:id', element: guard('production:read', <RunDetail />) },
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
