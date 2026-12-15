import type { Item } from '../types'
import { KIND_LABEL, areaM2, itemAmount, money } from '../lib/format'
import { Field } from './ui'

export type ItemDraft = Partial<Item>

export const emptyDraft = (): ItemDraft => ({ kind: 'rug', quantity: 1, pricingUnit: 'm2', shape: 'rectangle', design: '' })

/** Form fields for one rug / sample. Used when creating orders and editing items. */
export function ItemEditor({ value, onChange, currency = 'EUR', admin = true }: { value: ItemDraft; onChange: (v: ItemDraft) => void; currency?: string; admin?: boolean }) {
  const set = <K extends keyof Item>(k: K, v: Item[K] | undefined) => onChange({ ...value, [k]: v })
  const numVal = (s: string) => (s === '' ? undefined : Number(s.replace(',', '.')))
  const area = areaM2(value)
  return (
    <div className="item-editor">
      <Field label="Type">
        <select value={value.kind} onChange={(e) => set('kind', e.target.value as Item['kind'])}>
          {Object.entries(KIND_LABEL).map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Design / name *">
        <input value={value.design ?? ''} onChange={(e) => set('design', e.target.value)} required placeholder="e.g. Sahara" />
      </Field>
      <Field label="Quality">
        <input value={value.quality ?? ''} onChange={(e) => set('quality', e.target.value || undefined)} placeholder="e.g. Hand knotted wool/silk" />
      </Field>
      <Field label="Colour">
        <input value={value.color ?? ''} onChange={(e) => set('color', e.target.value || undefined)} />
      </Field>
      <Field label="Shape">
        <select value={value.shape ?? 'rectangle'} onChange={(e) => set('shape', e.target.value as Item['shape'])}>
          <option value="rectangle">Rectangle</option>
          <option value="round">Round</option>
          <option value="oval">Oval</option>
          <option value="custom">Custom shape</option>
        </select>
      </Field>
      <Field label={value.shape === 'round' ? 'Diameter (cm)' : 'Width (cm)'}>
        <input
          inputMode="decimal"
          value={value.widthCm ?? ''}
          onChange={(e) => {
            const w = numVal(e.target.value)
            onChange({ ...value, widthCm: w, ...(value.shape === 'round' ? { lengthCm: w } : {}) })
          }}
        />
      </Field>
      {value.shape !== 'round' && (
        <Field label="Length (cm)">
          <input inputMode="decimal" value={value.lengthCm ?? ''} onChange={(e) => set('lengthCm', numVal(e.target.value))} />
        </Field>
      )}
      <Field label="Quantity">
        <input inputMode="numeric" value={value.quantity ?? 1} onChange={(e) => set('quantity', numVal(e.target.value) ?? 1)} />
      </Field>
      <Field label="Price per">
        <select value={value.pricingUnit ?? 'm2'} onChange={(e) => set('pricingUnit', e.target.value as Item['pricingUnit'])}>
          <option value="m2">m²</option>
          <option value="piece">piece</option>
        </select>
      </Field>
      <Field label={`Price (${currency})`} hint={value.unitPrice ? `${area ? area + ' m² · ' : ''}line ${money(itemAmount({ quantity: 1, pricingUnit: 'm2', ...value } as Item), currency)}` : undefined}>
        <input inputMode="decimal" value={value.unitPrice ?? ''} onChange={(e) => set('unitPrice', numVal(e.target.value))} />
      </Field>
      <Field label="Customer reference" hint={admin ? 'Who is this rug for (visible to supplier)' : undefined}>
        <input value={value.customerReference ?? ''} onChange={(e) => set('customerReference', e.target.value || undefined)} />
      </Field>
      <Field label="Expected ready date">
        <input type="date" value={value.expectedReadyDate ?? ''} onChange={(e) => set('expectedReadyDate', e.target.value || undefined)} />
      </Field>
      {!admin && (
        <Field label="Note for Koreman" wide>
          <input value={value.supplierNote ?? ''} onChange={(e) => set('supplierNote', e.target.value || undefined)} placeholder="e.g. new design discussed on WhatsApp, colour from sample 3" />
        </Field>
      )}
      {admin && (
        <Field label="Instructions for supplier" wide>
          <input value={value.koremanNote ?? ''} onChange={(e) => set('koremanNote', e.target.value || undefined)} placeholder="e.g. follow colour sample 3, extra dense" />
        </Field>
      )}
    </div>
  )
}
