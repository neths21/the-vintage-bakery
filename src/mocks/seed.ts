import { addDays, formatISO, subDays } from 'date-fns'
import type {
  Batch, Category, FinishedProduct, Ingredient, PurchaseOrder, StockMovement, Supplier,
} from '../types'

const today = new Date()
const iso = (d: Date) => formatISO(d, { representation: 'date' })
const ago = (n: number) => iso(subDays(today, n))
const ahead = (n: number) => iso(addDays(today, n))

export const categories: Category[] = [
  { id: 'c1', name: 'Flour & Dry Goods', description: 'Maida, sugar, leaveners' },
  { id: 'c2', name: 'Dairy & Fats', description: 'Butter, cream cheese, cream' },
  { id: 'c3', name: 'Chocolate & Cocoa', description: 'Couverture, cocoa, chips' },
  { id: 'c4', name: 'Flavours & Fillings', description: 'Coffee, cherries, colours' },
  { id: 'c5', name: 'Packaging', description: 'Cans, cups, lids, labels' },
]

export const suppliers: Supplier[] = [
  { id: 's1', name: 'Namma Flour Mills', contact: 'Ravi Kumar', phone: '+91 98450 11122', email: 'orders@nammaflour.in', city: 'Bengaluru' },
  { id: 's2', name: 'Nandini Dairy Wholesale', contact: 'Lakshmi S', phone: '+91 98860 33445', email: 'bulk@nandinidairy.in', city: 'Bengaluru' },
  { id: 's3', name: 'Cocoa Route Traders', contact: 'Imran Sheikh', phone: '+91 99000 55667', email: 'sales@cocoaroute.in', city: 'Mysuru' },
  { id: 's4', name: 'PackWell Industries', contact: 'Anita Rao', phone: '+91 90080 77889', email: 'hello@packwell.in', city: 'Bengaluru' },
]

const ing = (
  id: string, sku: string, name: string, categoryId: string, supplierId: string,
  unit: Ingredient['unit'], onHand: number, reorderLevel: number, reorderQty: number,
  costPerUnit: number, storage: Ingredient['storage'], shelfLifeDays: number,
): Ingredient => ({ id, sku, name, categoryId, supplierId, unit, onHand, reorderLevel, reorderQty, costPerUnit, storage, shelfLifeDays })

export const ingredients: Ingredient[] = [
  ing('i1', 'FLR-001', 'Maida (refined flour)', 'c1', 's1', 'kg', 180, 100, 250, 38, 'ambient', 180),
  ing('i2', 'SUG-001', 'Caster sugar', 'c1', 's1', 'kg', 90, 60, 150, 52, 'ambient', 365),
  ing('i3', 'BUT-001', 'Unsalted butter', 'c2', 's2', 'kg', 24, 40, 80, 520, 'chilled', 45),
  ing('i4', 'CRC-001', 'Cream cheese', 'c2', 's2', 'kg', 35, 25, 60, 480, 'chilled', 30),
  ing('i5', 'CRM-001', 'Whipping cream', 'c2', 's2', 'l', 18, 30, 60, 310, 'chilled', 21),
  ing('i6', 'COC-001', 'Cocoa powder', 'c3', 's3', 'kg', 42, 20, 50, 640, 'ambient', 365),
  ing('i7', 'COC-002', 'Dark couverture 54%', 'c3', 's3', 'kg', 0, 15, 40, 780, 'ambient', 270),
  ing('i8', 'FLV-001', 'Red velvet colour', 'c4', 's3', 'l', 6, 3, 10, 950, 'ambient', 365),
  ing('i9', 'FLV-002', 'Cherry compote', 'c4', 's3', 'kg', 14, 12, 30, 410, 'chilled', 14),
  ing('i10', 'FLV-003', 'Espresso coffee syrup', 'c4', 's3', 'l', 22, 8, 20, 360, 'ambient', 120),
  ing('i11', 'PKG-001', 'Kraft cups 150ml', 'c5', 's4', 'pcs', 3200, 2000, 6000, 4.2, 'ambient', 730),
  ing('i12', 'PKG-002', 'Cup lids', 'c5', 's4', 'pcs', 1400, 2000, 6000, 1.6, 'ambient', 730),
]

export const batches: Batch[] = [
  { id: 'b1', ingredientId: 'i1', lotNo: 'FLR-2611A', qty: 180, receivedAt: ago(20), expiresAt: ahead(160) },
  { id: 'b2', ingredientId: 'i2', lotNo: 'SUG-2610B', qty: 90, receivedAt: ago(30), expiresAt: ahead(330) },
  { id: 'b3', ingredientId: 'i3', lotNo: 'BUT-2611C', qty: 24, receivedAt: ago(12), expiresAt: ahead(5) },
  { id: 'b4', ingredientId: 'i4', lotNo: 'CRC-2611A', qty: 35, receivedAt: ago(9), expiresAt: ahead(21) },
  { id: 'b5', ingredientId: 'i5', lotNo: 'CRM-2611D', qty: 18, receivedAt: ago(8), expiresAt: ahead(4) },
  { id: 'b6', ingredientId: 'i6', lotNo: 'COC-2609A', qty: 42, receivedAt: ago(60), expiresAt: ahead(300) },
  { id: 'b7', ingredientId: 'i8', lotNo: 'FLV-2608A', qty: 6, receivedAt: ago(90), expiresAt: ahead(270) },
  { id: 'b8', ingredientId: 'i9', lotNo: 'FLV-2611B', qty: 14, receivedAt: ago(6), expiresAt: ahead(8) },
  { id: 'b9', ingredientId: 'i10', lotNo: 'FLV-2610C', qty: 22, receivedAt: ago(25), expiresAt: ahead(95) },
  { id: 'b10', ingredientId: 'i11', lotNo: 'PKG-2610A', qty: 3200, receivedAt: ago(28), expiresAt: ahead(700) },
  { id: 'b11', ingredientId: 'i12', lotNo: 'PKG-2610B', qty: 1400, receivedAt: ago(28), expiresAt: ahead(700) },
]

const mv = (id: string, ingredientId: string, type: StockMovement['type'], qty: number, unitCost: number, note: string, daysAgo: number): StockMovement =>
  ({ id, ingredientId, type, qty, unitCost, note, at: ago(daysAgo), by: 'Store Manager' })

export const movements: StockMovement[] = [
  mv('m1', 'i1', 'purchase', 250, 38, 'PO-1001 received', 20),
  mv('m2', 'i1', 'production', -70, 38, 'Batch RV-0412 · Red Velvet cups', 10),
  mv('m3', 'i3', 'purchase', 60, 520, 'PO-1002 received', 12),
  mv('m4', 'i3', 'production', -36, 520, 'Batch CK-0421 · cookies', 6),
  mv('m5', 'i5', 'production', -22, 310, 'Batch BF-0415 · Black Forest cups', 5),
  mv('m6', 'i7', 'wastage', -4, 780, 'Melted in transit', 3),
  mv('m7', 'i7', 'production', -11, 780, 'Batch CK-0423 · cookies', 2),
  mv('m8', 'i9', 'adjustment', -1, 410, 'Cycle count correction', 1),
]

export const purchaseOrders: PurchaseOrder[] = [
  { id: 'p1', number: 'PO-1001', supplierId: 's1', status: 'received', items: [{ ingredientId: 'i1', qty: 250, unitCost: 38 }], createdAt: ago(24), expectedAt: ago(20), receivedAt: ago(20) },
  { id: 'p2', number: 'PO-1003', supplierId: 's2', status: 'approved', items: [{ ingredientId: 'i3', qty: 80, unitCost: 520 }, { ingredientId: 'i5', qty: 60, unitCost: 310 }], createdAt: ago(2), expectedAt: ahead(1) },
  { id: 'p3', number: 'PO-1004', supplierId: 's4', status: 'draft', items: [{ ingredientId: 'i12', qty: 6000, unitCost: 1.6 }], createdAt: ago(1), expectedAt: ahead(5) },
]

export const finishedProducts: FinishedProduct[] = [
  { id: 'f1', sku: 'VB-RV-01', name: 'Red Velvet Cream Cheese Cake', tagline: 'Layers of red velvet & silky cream cheese frosting', unitsInStock: 320, bestBefore: ahead(40), wholesalePrice: 95 },
  { id: 'f2', sku: 'VB-BF-01', name: 'Black Forest', tagline: 'Chocolate sponge · coffee syrup · cherry compote', unitsInStock: 410, bestBefore: ahead(38), wholesalePrice: 92 },
  { id: 'f3', sku: 'VB-TM-01', name: 'Tiramisu', tagline: 'Coffee-soaked layers, mascarpone cream', unitsInStock: 85, bestBefore: ahead(30), wholesalePrice: 105 },
  { id: 'f4', sku: 'VB-CK-01', name: 'The OG Vintage Cookie', tagline: 'Gooey centre, dark chocolate pools', unitsInStock: 640, bestBefore: ahead(12), wholesalePrice: 48 },
]
