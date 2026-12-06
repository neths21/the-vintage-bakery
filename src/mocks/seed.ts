import { addDays, formatISO, subDays } from 'date-fns'
import type {
  User,
  Customer, SalesOrder,
  ProductionRun,
  Recipe,
  Batch, Category, Equipment, FinishedProduct, Ingredient, MaintenanceLog, PurchaseOrder, StockMovement, Supplier,
} from '../types'

const today = new Date()
const iso = (d: Date) => formatISO(d, { representation: 'date' })
const ago = (n: number) => iso(subDays(today, n))
const ahead = (n: number) => iso(addDays(today, n))

export const categories: Category[] = [
  { id: 'c1', name: 'Flour & Dry Goods', description: 'Maida, sugar, leaveners', code: 'DRY', scope: 'ingredient' },
  { id: 'c2', name: 'Dairy & Fats', description: 'Butter, cream cheese, cream', code: 'DAI', scope: 'ingredient' },
  { id: 'c3', name: 'Chocolate & Cocoa', description: 'Couverture, cocoa, chips', code: 'CHO', scope: 'ingredient' },
  { id: 'c4', name: 'Flavours & Fillings', description: 'Coffee, cherries, colours', code: 'FLV', scope: 'ingredient' },
  { id: 'c5', name: 'Packaging', description: 'Cans, cups, lids, labels', code: 'PKG', scope: 'ingredient' },
  { id: 'c6', name: 'Cake cups', description: 'Cake desserts in cups', code: 'CKC', scope: 'product' },
  { id: 'c7', name: 'Tiramisu cups', description: 'Tiramisu and layered desserts', code: 'TIR', scope: 'product' },
  { id: 'c8', name: 'Cookies', description: 'Baked cookies', code: 'COK', scope: 'product' },
  { id: 'c9', name: 'Ovens', description: 'Deck and convection ovens', code: 'OVN', scope: 'equipment' },
  { id: 'c10', name: 'Mixers', description: 'Planetary and spiral mixers', code: 'MIX', scope: 'equipment' },
  { id: 'c11', name: 'Chillers', description: 'Blast chillers and cold rooms', code: 'CHL', scope: 'equipment' },
  { id: 'c12', name: 'Sealers', description: 'Cup and can sealing machines', code: 'SEA', scope: 'equipment' },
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
  ing('i1', 'DRY-001', 'Maida (refined flour)', 'c1', 's1', 'kg', 180, 100, 250, 38, 'ambient', 180),
  ing('i2', 'DRY-002', 'Caster sugar', 'c1', 's1', 'kg', 90, 60, 150, 52, 'ambient', 365),
  ing('i3', 'DAI-001', 'Unsalted butter', 'c2', 's2', 'kg', 24, 40, 80, 520, 'chilled', 45),
  ing('i4', 'DAI-002', 'Cream cheese', 'c2', 's2', 'kg', 35, 25, 60, 480, 'chilled', 30),
  ing('i5', 'DAI-003', 'Whipping cream', 'c2', 's2', 'l', 18, 30, 60, 310, 'chilled', 21),
  ing('i6', 'CHO-001', 'Cocoa powder', 'c3', 's3', 'kg', 42, 20, 50, 640, 'ambient', 365),
  ing('i7', 'CHO-002', 'Dark couverture 54%', 'c3', 's3', 'kg', 0, 15, 40, 780, 'ambient', 270),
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
  { id: 'f1', sku: 'CKC-001', categoryId: 'c6', name: 'Red Velvet Cream Cheese Cake', tagline: 'Layers of red velvet & silky cream cheese frosting', unitsInStock: 320, bestBefore: ahead(40), wholesalePrice: 95 },
  { id: 'f2', sku: 'CKC-002', categoryId: 'c6', name: 'Black Forest', tagline: 'Chocolate sponge · coffee syrup · cherry compote', unitsInStock: 410, bestBefore: ahead(38), wholesalePrice: 92 },
  { id: 'f3', sku: 'TIR-001', categoryId: 'c7', name: 'Tiramisu', tagline: 'Coffee-soaked layers, mascarpone cream', unitsInStock: 85, bestBefore: ahead(30), wholesalePrice: 105 },
  { id: 'f4', sku: 'COK-001', categoryId: 'c8', name: 'The OG Vintage Cookie', tagline: 'Gooey centre, dark chocolate pools', unitsInStock: 640, bestBefore: ahead(12), wholesalePrice: 48 },
  { id: 'f5', sku: 'TIR-002', categoryId: 'c7', name: 'Dubai Kunafa Tiramisu', tagline: 'A little indulgence in every layer', unitsInStock: 120, bestBefore: ahead(28), wholesalePrice: 125, imageUrl: '/images/dubai-kunafa-tiramisu.jpg' },
]

const lines = (...l: [string, number][]) => l.map(([ingredientId, qty]) => ({ ingredientId, qty }))
/** Quantities per batch of 100 cups. Cups (i11) and lids (i12) are one per cup. */
export const recipes: Recipe[] = [
  { id: 'r1', productId: 'f1', yieldUnits: 100, method: 'Bake red velvet sponge, crumble, layer with cream cheese frosting in cups, lid and chill.',
    lines: lines(['i1', 4], ['i2', 3], ['i3', 2], ['i4', 5], ['i5', 3], ['i6', 0.3], ['i8', 0.2], ['i11', 100], ['i12', 100]) },
  { id: 'r2', productId: 'f2', yieldUnits: 100, method: 'Bake chocolate sponge, soak with coffee syrup, layer with whipped cream and cherry compote.',
    lines: lines(['i1', 3.5], ['i2', 3], ['i6', 0.8], ['i7', 1.5], ['i5', 6], ['i9', 4], ['i10', 1.5], ['i11', 100], ['i12', 100]) },
  { id: 'r3', productId: 'f3', yieldUnits: 100, method: 'Soak sponge fingers in coffee syrup, layer with mascarpone style cream, dust with cocoa.',
    lines: lines(['i1', 2], ['i2', 2], ['i4', 6], ['i5', 4], ['i6', 0.4], ['i10', 3], ['i11', 100], ['i12', 100]) },
  { id: 'r4', productId: 'f4', yieldUnits: 100, method: 'Cream butter and sugar, fold in flour and chopped couverture, portion and bake until the centre stays gooey.',
    lines: lines(['i1', 6], ['i2', 3], ['i3', 3], ['i6', 0.2], ['i7', 3], ['i11', 100], ['i12', 100]) },
  { id: 'r5', productId: 'f5', yieldUnits: 100, method: 'Toast kunafa in butter, layer with cream cheese cream and coffee soaked sponge, finish with melted couverture.',
    lines: lines(['i2', 2], ['i3', 2], ['i4', 4], ['i5', 4], ['i7', 1], ['i10', 2], ['i11', 100], ['i12', 100]) },
]

export const productionRuns: ProductionRun[] = [
  { id: 'pr1', number: 'PRD-2001', productId: 'f1', batches: 2, units: 200, status: 'completed', plannedFor: ago(3), completedAt: ago(3), completedBy: 'Meena (Kitchen)', totalCost: 11280 },
  { id: 'pr2', number: 'PRD-2002', productId: 'f4', batches: 1, units: 100, status: 'planned', plannedFor: ahead(1) },
]

export const customers: Customer[] = [
  { id: 'cu1', name: 'Brew & Beans Cafe', contact: 'Demo Buyer One', phone: '+91 90000 00001', email: 'buyer1@example.com', city: 'Bengaluru', creditDays: 15 },
  { id: 'cu2', name: 'Saffron Table Restaurant', contact: 'Demo Buyer Two', phone: '+91 90000 00002', email: 'buyer2@example.com', city: 'Hyderabad', creditDays: 30 },
  { id: 'cu3', name: 'Corner Pantry Stores', contact: 'Demo Buyer Three', phone: '+91 90000 00003', email: 'buyer3@example.com', city: 'Chennai', creditDays: 7 },
]
export const salesOrders: SalesOrder[] = [
  { id: 'so1', number: 'SO-3001', customerId: 'cu1', status: 'delivered', createdAt: ago(8), deliverBy: ago(5), deliveredAt: ago(5),
    items: [{ productId: 'f1', qty: 60, unitPrice: 95 }, { productId: 'f4', qty: 100, unitPrice: 48 }] },
  { id: 'so2', number: 'SO-3002', customerId: 'cu2', status: 'confirmed', createdAt: ago(2), deliverBy: ahead(2),
    items: [{ productId: 'f3', qty: 40, unitPrice: 105 }, { productId: 'f5', qty: 50, unitPrice: 125 }] },
  { id: 'so3', number: 'SO-3003', customerId: 'cu3', status: 'draft', createdAt: ago(0), deliverBy: ahead(5),
    items: [{ productId: 'f2', qty: 80, unitPrice: 92 }] },
]

export const users: User[] = [
  { id: 'u1', name: 'Asha (Owner)', role: 'owner', active: true },
  { id: 'u2', name: 'Ravi (Store)', role: 'store', active: true },
  { id: 'u3', name: 'Meena (Kitchen)', role: 'kitchen', active: true },
  { id: 'u4', name: 'Karthik (Sales)', role: 'sales', active: true },
  { id: 'u5', name: 'Guest', role: 'viewer', active: true },
]

export const equipment: Equipment[] = [
  { id: 'e1', code: 'MCH-001', name: 'Deck oven, 3 deck', categoryId: 'c9', location: 'Main kitchen', status: 'running', supplierId: 's4', purchasedAt: ago(700), purchaseCost: 285000, serviceEveryDays: 90, lastServiceAt: ago(40) },
  { id: 'e2', code: 'MCH-002', name: 'Convection oven', categoryId: 'c9', location: 'Cookie station', status: 'running', supplierId: 's4', purchasedAt: ago(420), purchaseCost: 145000, serviceEveryDays: 60, lastServiceAt: ago(55) },
  { id: 'e3', code: 'MCH-003', name: 'Planetary mixer, 40 litre', categoryId: 'c10', location: 'Main kitchen', status: 'running', supplierId: 's4', purchasedAt: ago(520), purchaseCost: 96000, serviceEveryDays: 120, lastServiceAt: ago(30) },
  { id: 'e4', code: 'MCH-004', name: 'Blast chiller', categoryId: 'c11', location: 'Cold room', status: 'maintenance', supplierId: 's4', purchasedAt: ago(300), purchaseCost: 210000, serviceEveryDays: 90, lastServiceAt: ago(95) },
  { id: 'e5', code: 'MCH-005', name: 'Cup sealing machine', categoryId: 'c12', location: 'Packing', status: 'running', supplierId: 's4', purchasedAt: ago(250), purchaseCost: 78000, serviceEveryDays: 45, lastServiceAt: ago(20) },
  { id: 'e6', code: 'MCH-006', name: 'Spiral dough mixer', categoryId: 'c10', location: 'Cookie station', status: 'out_of_service', supplierId: 's4', purchasedAt: ago(900), purchaseCost: 120000, serviceEveryDays: 120, lastServiceAt: ago(210) },
]

export const maintenanceLogs: MaintenanceLog[] = [
  { id: 'm1', equipmentId: 'e1', kind: 'service', at: ago(40), cost: 6500, note: 'Burner clean and thermostat check', by: 'Ravi (Store)' },
  { id: 'm2', equipmentId: 'e1', kind: 'service', at: ago(130), cost: 6000, note: 'Routine service', by: 'Ravi (Store)' },
  { id: 'm3', equipmentId: 'e2', kind: 'repair', at: ago(80), cost: 3200, note: 'Replaced door gasket', by: 'Ravi (Store)' },
  { id: 'm4', equipmentId: 'e2', kind: 'service', at: ago(55), cost: 4500, note: 'Fan and element check', by: 'Ravi (Store)' },
  { id: 'm5', equipmentId: 'e3', kind: 'service', at: ago(30), cost: 3800, note: 'Gearbox oil change', by: 'Ravi (Store)' },
  { id: 'm6', equipmentId: 'e4', kind: 'service', at: ago(95), cost: 8200, note: 'Compressor service', by: 'Ravi (Store)' },
  { id: 'm7', equipmentId: 'e4', kind: 'inspection', at: ago(3), cost: 0, note: 'Temperature not holding, technician called', by: 'Meena (Kitchen)' },
  { id: 'm8', equipmentId: 'e6', kind: 'repair', at: ago(210), cost: 14500, note: 'Motor burnt out, awaiting replacement', by: 'Ravi (Store)' },
]
