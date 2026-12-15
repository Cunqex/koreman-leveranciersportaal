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

## Default accounts (local mode)

| Role | Username | Password |
|---|---|---|
| Admin | `koreman` | `Koreman2026!` |
| Supplier | `rajeev` | `Rajeev2026!` |

Change these under **My account** after the first login.

## Local database (for now)

Data is stored in the browser (`localStorage`) through `src/data/store.ts`. This means:

- every browser has its own copy; a supplier's updates on their computer are **not** visible to Koreman yet;
- use **Data & backup** to export/import a JSON backup;
- the login is a convenience, not real security (anyone can read browser storage).

This is meant for testing the screens and flows. Real use by suppliers needs the Supabase step below.

## Photos

Suppliers (and Koreman) can add photos per rug/sample on the item page or while updating the status. In local mode photos are shrunk to ~1000 px JPEG and stored in the browser (a few MB limit); with Supabase they should go to Supabase Storage.

## Switching to Supabase

1. Create a Supabase project and run `supabase/schema.sql` in the SQL editor.
2. Create users in Supabase Auth and a matching row in `profiles` (role + supplier).
3. Replace the bodies in `src/data/store.ts` with Supabase calls (`@supabase/supabase-js`):
   `initStore` loads the rows visible to the logged-in user (RLS does the filtering),
   each `api.*` write becomes an insert/update, and `login` uses `supabase.auth.signInWithPassword`.
   The pages only use `useData()` and `api.*`, so they don't change.

## Development

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # output in dist/
```

Company details for packing lists and invoices are in `src/config.ts`.

## Hosting

Pushed to `main` → GitHub Actions builds and deploys to GitHub Pages (`.github/workflows/deploy.yml`).
The app uses hash routing (`#/orders`), so it works on Pages without extra config.
