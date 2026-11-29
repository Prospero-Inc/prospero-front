import { HttpMethod } from '@/enums'
import createHandler from '@/lib/createHandler'
import { deleteAccount } from '@/services'

export default createHandler<{ password?: string; token?: string }, unknown>(
  HttpMethod.POST,
  deleteAccount
)
