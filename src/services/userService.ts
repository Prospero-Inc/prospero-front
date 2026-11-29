import { HttpMethod } from '@/enums'
import { RegisterViewProps } from '@/interfaces'
import { externalApiService } from '@/lib/apiService'
import { Params } from '@/types'
import { User } from 'next-auth'

const registerUser = async (user: RegisterViewProps): Promise<User> => {
  const response = await externalApiService.request<User>({
    method: HttpMethod.POST,
    endPoint: '/auth/signup',
    data: user
  })
  return response
}

const forgotPassword = async (
  {
    email
  }: {
    email: string
  },
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  ..._: unknown[]
): Promise<unknown> => {
  return await externalApiService.request({
    method: HttpMethod.PATCH,
    endPoint: 'auth/request-reset-password',
    data: { email }
  })
}
/** Sets the new password with the emailed reset link's token (single use,
 * 60 min). */
const resetPassword = async (
  data: { password: string; confirmPassword: string },
  params: Params | unknown
): Promise<unknown> => {
  const { lang, token } = params as Params & { token: string }
  return await externalApiService.request({
    method: HttpMethod.POST,
    endPoint: `/auth/reset-password/${encodeURIComponent(token)}`,
    data,
    headers: { 'x-lang': `${lang}` }
  })
}

const activateAccount = async (
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _: unknown,
  ...params: unknown[]
): Promise<unknown> => {
  // createHandler passes the request's query string as the 2nd argument.
  const { id, code } = (params[0] ?? {}) as { id?: string; code?: string }
  return await externalApiService.request({
    method: HttpMethod.GET,
    endPoint: 'auth/activate-account',
    query: { id: String(id ?? ''), code: String(code ?? '') }
  })
}

const resendVerification = async (
  { email }: { email: string },
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  ..._: unknown[]
): Promise<unknown> => {
  return await externalApiService.request({
    method: HttpMethod.POST,
    endPoint: 'auth/resend-verification',
    data: { email }
  })
}

/** Records that the signed-in user accepted the current legal version
 * (the backend picks the version). 204, idempotent. */
const acceptTerms = async (_ignore: unknown, params: Params | unknown) => {
  const { lang, authorization } = params as Params
  return await externalApiService.request({
    method: HttpMethod.POST,
    endPoint: '/auth/accept-terms',
    headers: { 'x-lang': `${lang}`, Authorization: authorization }
  })
}

/** Deletes the signed-in user and everything of theirs (204). `token` is
 * the TOTP code when 2FA is on, else `password`. */
const deleteAccount = async (
  data: { password?: string; token?: string },
  params: Params | unknown
) => {
  const { lang, authorization } = params as Params
  // Only the two known fields: the backend rejects anything else (400).
  const body =
    typeof data?.token === 'string'
      ? { token: data.token }
      : { password: data?.password }
  return await externalApiService.request({
    method: HttpMethod.POST,
    endPoint: '/auth/delete-account',
    data: body,
    headers: { 'x-lang': `${lang}`, Authorization: authorization }
  })
}

export {
  acceptTerms,
  deleteAccount,
  registerUser,
  forgotPassword,
  resetPassword,
  activateAccount,
  resendVerification
}
