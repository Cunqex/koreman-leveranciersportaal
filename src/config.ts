// Company details shown on packing lists and invoices (consignee / bill-to).
// Fill in the full address before using the documents for customs.
export const KOREMAN = {
  name: 'Koreman Exclusive Carpets',
  addressLines: ['Maastricht', 'The Netherlands'],
  vat: '',
}

// Shared database: the Supabase project of the Koreman stock system (voorraadsysteem).
// Purchase orders sent from the stock system show up here; supplier updates go back to them.
// The publishable key may be public: suppliers only reach their own data through the lp_* database functions.
// Leave `url` empty (or open the portal with ?local in the address) to use the local test version in the browser.
export const SUPABASE = {
  url: 'https://tdhzdnbfnypmendnfmso.supabase.co',
  anonKey: 'sb_publishable_Kglx9YK206RBq9gB4VT2Uw_IXTSYNYC',
}

export const REMOTE = !!SUPABASE.url && !/[?&]local\b/.test(window.location.search)
