import { HttpMethod } from '@/enums'
import createHandler from '@/lib/createHandler'
import { acceptTerms } from '@/services'

export default createHandler(HttpMethod.POST, acceptTerms)
