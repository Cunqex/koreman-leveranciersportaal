/*
 * Data store facade. Pages read through `useData()` and write through `api.*`.
 *
 * - remote.ts: the shared Supabase database of the Koreman stock system (normal use)
 * - local.ts:  browser localStorage with demo data (test version, open the portal with ?local)
 */
import { REMOTE } from '../config'
import * as local from './local'
import * as remote from './remote'

export type { Scoped } from './local'

const m = REMOTE ? remote : local

export const initStore = m.initStore
export const useData = m.useData
export const api: typeof local.api = m.api
export const suggestOrderNumber = m.suggestOrderNumber
export const suggestShipmentReference = m.suggestShipmentReference
export const IS_REMOTE = REMOTE
