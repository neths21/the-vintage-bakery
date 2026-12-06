import type { EquipmentStatus, OrderStatus, RunStatus } from '../types'

type Tone = 'warn' | 'ok' | 'neutral' | 'bad'

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: Tone }> = {
  draft: { label: 'Draft', tone: 'neutral' }, confirmed: { label: 'Confirmed', tone: 'warn' },
  delivered: { label: 'Delivered', tone: 'ok' }, cancelled: { label: 'Cancelled', tone: 'bad' },
}

export const RUN_STATUS: Record<RunStatus, { label: string; tone: Tone }> = {
  planned: { label: 'Planned', tone: 'warn' }, completed: { label: 'Completed', tone: 'ok' }, cancelled: { label: 'Cancelled', tone: 'neutral' },
}

export const EQUIPMENT_STATUS: Record<EquipmentStatus, { label: string; tone: Tone }> = {
  running: { label: 'Running', tone: 'ok' }, maintenance: { label: 'Under maintenance', tone: 'warn' }, out_of_service: { label: 'Out of service', tone: 'bad' },
}
