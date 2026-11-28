import { HttpMethod } from '@/enums'
import createHandler from '@/lib/createHandler'
import { createBalanceCheckpoints } from '@/services/reconciliation'

export default createHandler(HttpMethod.POST, createBalanceCheckpoints)
