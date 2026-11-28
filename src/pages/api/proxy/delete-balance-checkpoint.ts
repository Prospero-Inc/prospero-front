import { HttpMethod } from '@/enums'
import createHandler from '@/lib/createHandler'
import { deleteBalanceCheckpoint } from '@/services/reconciliation'

export default createHandler(HttpMethod.DELETE, deleteBalanceCheckpoint)
