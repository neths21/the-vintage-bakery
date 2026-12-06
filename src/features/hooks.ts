import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../services'
import type { DeletableKind } from '../services/deletion'

export const useIngredients = () => useQuery({ queryKey: ['ingredients'], queryFn: api.listIngredients })
export const useBatches = () => useQuery({ queryKey: ['batches'], queryFn: api.listBatches })
export const useCategories = () => useQuery({ queryKey: ['categories'], queryFn: api.listCategories })
export const useSuppliers = () => useQuery({ queryKey: ['suppliers'], queryFn: api.listSuppliers })
export const useMovements = () => useQuery({ queryKey: ['movements'], queryFn: api.listMovements })
export const usePOs = () => useQuery({ queryKey: ['pos'], queryFn: api.listPurchaseOrders })
export const useFinished = () => useQuery({ queryKey: ['finished'], queryFn: api.listFinishedProducts })
export const useRecipes = () => useQuery({ queryKey: ['recipes'], queryFn: api.listRecipes })
export const useProductionRuns = () => useQuery({ queryKey: ['production'], queryFn: api.listProductionRuns })
export const useCustomers = () => useQuery({ queryKey: ['customers'], queryFn: api.listCustomers })
export const useOrders = () => useQuery({ queryKey: ['orders'], queryFn: api.listOrders })
export const useUsers = () => useQuery({ queryKey: ['users'], queryFn: api.listUsers })
export const useEquipment = () => useQuery({ queryKey: ['equipment'], queryFn: api.listEquipment })
export const useMaintenance = () => useQuery({ queryKey: ['maintenance'], queryFn: api.listMaintenance })
export const useDeleteInfo = (kind: DeletableKind, id: string) => useQuery({ queryKey: ['delete-info', kind, id], queryFn: () => api.getDeleteInfo(kind, id) })
export const useAlerts = () => useQuery({ queryKey: ['alerts'], queryFn: api.listAlerts })

/** Any write can touch stock, batches, alerts: invalidate the whole inventory graph. */
export function useWrite<A, R>(fn: (a: A) => Promise<R>, onDone?: (r: R) => void) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: (r) => { void qc.invalidateQueries(); onDone?.(r) },
  })
}
