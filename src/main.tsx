import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { AuthProvider } from './app/AuthContext'
import Layout from './app/Layout'
import Login from './app/Login'
import { RequireAuth, RequirePermission } from './app/RequirePermission'
import Dashboard from './features/dashboard/Dashboard'
import EquipmentList, { EquipmentDetail, EquipmentForm, MaintenanceForm } from './features/equipment/Equipment'
import Alerts from './features/inventory/Alerts'
import { Categories, CategoryForm, SupplierForm, Suppliers } from './features/inventory/Directory'
import Finished, { FinishedDetail } from './features/inventory/Finished'
import Ingredients, { IngredientDetail, IngredientForm, MovementForm } from './features/inventory/Ingredients'
import Movements, { MovementDetail } from './features/inventory/Movements'
import PurchaseOrders, { PODetail, POForm } from './features/inventory/PurchaseOrders'
import Customers, { CustomerForm } from './features/orders/Customers'
import Orders, { OrderDetail, OrderForm } from './features/orders/Orders'
import Production, { RunDetail, RunForm } from './features/production/Production'
import Reports from './features/reports/Reports'
import Staff, { StaffForm } from './features/staff/Staff'
import Recipes, { RecipeDetail, RecipeForm } from './features/recipes/Recipes'
import { DeleteRecord } from './features/common/DeleteRecord'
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
      { path: 'inventory/:id/delete', element: guard('inventory:write', <DeleteRecord kind="ingredient" />) },
      { path: 'finished', element: guard('finished:read', <Finished />) },
      { path: 'finished/:id', element: guard('finished:read', <FinishedDetail />) },
      { path: 'finished/:id/delete', element: guard('inventory:write', <DeleteRecord kind="finished" />) },
      { path: 'movements', element: guard('inventory:read', <Movements />) },
      { path: 'movements/new', element: guard('movement:write', <MovementForm />) },
      { path: 'movements/:id', element: guard('inventory:read', <MovementDetail />) },
      { path: 'purchase-orders', element: guard('po:write', <PurchaseOrders />) },
      { path: 'purchase-orders/new', element: guard('po:write', <POForm />) },
      { path: 'purchase-orders/:id', element: guard('po:write', <PODetail />) },
      { path: 'purchase-orders/:id/delete', element: guard('po:write', <DeleteRecord kind="purchaseOrder" />) },
      { path: 'suppliers', element: guard('supplier:write', <Suppliers />) },
      { path: 'suppliers/new', element: guard('supplier:write', <SupplierForm />) },
      { path: 'suppliers/:id', element: guard('supplier:write', <SupplierForm />) },
      { path: 'suppliers/:id/delete', element: guard('supplier:write', <DeleteRecord kind="supplier" />) },
      { path: 'categories', element: guard('inventory:write', <Categories />) },
      { path: 'categories/new', element: guard('inventory:write', <CategoryForm />) },
      { path: 'categories/:id', element: guard('inventory:write', <CategoryForm />) },
      { path: 'categories/:id/delete', element: guard('inventory:write', <DeleteRecord kind="category" />) },
      { path: 'recipes', element: guard('recipe:read', <Recipes />) },
      { path: 'recipes/new', element: guard('recipe:write', <RecipeForm />) },
      { path: 'recipes/:id', element: guard('recipe:read', <RecipeDetail />) },
      { path: 'recipes/:id/edit', element: guard('recipe:write', <RecipeForm />) },
      { path: 'recipes/:id/delete', element: guard('recipe:write', <DeleteRecord kind="recipe" />) },
      { path: 'production', element: guard('production:read', <Production />) },
      { path: 'production/new', element: guard('production:write', <RunForm />) },
      { path: 'production/:id', element: guard('production:read', <RunDetail />) },
      { path: 'production/:id/delete', element: guard('production:write', <DeleteRecord kind="productionRun" />) },
      { path: 'equipment', element: guard('equipment:read', <EquipmentList />) },
      { path: 'equipment/new', element: guard('equipment:write', <EquipmentForm />) },
      { path: 'equipment/:id', element: guard('equipment:read', <EquipmentDetail />) },
      { path: 'equipment/:id/edit', element: guard('equipment:write', <EquipmentForm />) },
      { path: 'equipment/:id/delete', element: guard('equipment:write', <DeleteRecord kind="equipment" />) },
      { path: 'equipment/:id/maintenance/new', element: guard('maintenance:log', <MaintenanceForm />) },
      { path: 'orders', element: guard('order:read', <Orders />) },
      { path: 'orders/new', element: guard('order:write', <OrderForm />) },
      { path: 'orders/:id', element: guard('order:read', <OrderDetail />) },
      { path: 'orders/:id/delete', element: guard('order:write', <DeleteRecord kind="order" />) },
      { path: 'customers', element: guard('order:read', <Customers />) },
      { path: 'customers/new', element: guard('customer:write', <CustomerForm />) },
      { path: 'customers/:id', element: guard('customer:write', <CustomerForm />) },
      { path: 'customers/:id/delete', element: guard('customer:write', <DeleteRecord kind="customer" />) },
      { path: 'reports', element: guard('report:view', <Reports />) },
      { path: 'staff', element: guard('staff:manage', <Staff />) },
      { path: 'staff/new', element: guard('staff:manage', <StaffForm />) },
      { path: 'staff/:id', element: guard('staff:manage', <StaffForm />) },
      { path: 'staff/:id/delete', element: guard('staff:manage', <DeleteRecord kind="staff" />) },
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
