# Koreman Supplier Portal

Portal where Koreman Exclusive Carpets' suppliers keep the status of every rug and sample up to date:
confirmed, in production (with an expected ready date), ready, shipped and delivered. Suppliers also
group items into shipments, generate packing lists, create invoices and see what Koreman still has to pay.

## Roles

| | Koreman admin | Supplier (e.g. Rajeev) |
|---|---|---|
| Create orders with rugs/samples | ✓ | ✓ (needs Koreman approval) |
| Propose new designs | – | ✓ (needs Koreman approval) |
| Approve / reject supplier items | ✓ | – |
| See orders | all suppliers | only their own |
| Update status, expected ready date, notes | ✓ | ✓ |
| Create shipments, packing lists | ✓ | ✓ |
| Create invoices | ✓ | ✓ |
| Record payments | ✓ | sees them |
| Manage suppliers and logins | ✓ | – |

Item status flow: **Awaiting confirmation → Confirmed → In production → Ready → Shipped → Delivered**
(plus *On hold* and *Cancelled*). *Shipped* and *Delivered* follow automatically from the shipment.

## Linked to the Koreman stock system (voorraadsysteem)

The portal uses the same Supabase database as the stock system
([Nieuw-voorraadsysteem-koreman](https://github.com/Cunqex/Nieuw-voorraadsysteem-koreman)), set in `src/config.ts`.

| In the stock system | In the portal |
|---|---|
| Purchase order (inkooporder) that has been sent | Order of that supplier, visible right away |
| Purchase order line | Rug / sample whose status the supplier keeps up to date |
| Status, *bevestigd op*, *productie verwacht op*, *productie klaar op*, *verzonden op* | Filled in from what the supplier does in the portal (only moves forward) |
| *Updates* on the purchase order | Every status change, note, photo and shipment update from the portal |
| Receiving goods (ontvangen) | Item shows as *Delivered* |
| Concept purchase order with source `leveranciersportaal` | Order the supplier entered (from mail/WhatsApp); after Koreman approves all lines it becomes *bevestigd* |

Shipments, packing lists, supplier invoices and payments live in the `lp_*` tables of the same database.
Purchase orders received more than 120 days ago are no longer shown.

**Logins**

- Suppliers: a portal username and password, created by Koreman under *Suppliers & accounts*.
  Suppliers only ever see their own purchase orders (checked in the database functions `lp_login` / `lp_api`).
- Koreman staff: their normal stock-system e-mail address and password.

**Photos** go to the private `media` bucket (folder `leveranciersportaal/`) through the edge function
`leveranciersportaal`. The design photo of a purchase order line is shown to the supplier as well.

The database part (tables, functions, edge function) is in the stock-system repository:
`supabase/migraties/2026-12-16_leveranciersportaal.sql` and `supabase/functions/leveranciersportaal/`.

## Local test version

Open the portal with `?local` in the address (for example `http://localhost:5173/?local`) to use the old
test version with demo data stored in the browser (`src/data/local.ts`). Default accounts there:
admin `koreman` / `Koreman2026!`, supplier `rajeev` / `Rajeev2026!`.

## Development

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # output in dist/
```

Company details for packing lists and invoices, and the Supabase project, are in `src/config.ts`.

## Hosting

Pushed to `main` → GitHub Actions builds and deploys to GitHub Pages (`.github/workflows/deploy.yml`).
The app uses hash routing (`#/orders`), so it works on Pages without extra config.
