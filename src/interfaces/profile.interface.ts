export type PayFrequency = 'Biweekly' | 'Monthly'

export interface Profile {
  id: number
  username: string
  isActive: boolean
  isGoogleAccount: boolean
  enable2FA: boolean
  email: string
  lastName: string
  firstName: string
  createdAt: string
  payFrequency: PayFrequency
  needsPercent: number
  wantsPercent: number
  savingsPercent: number
  /** The backend's LEGAL_VERSION differs from the one this user accepted:
   * TermsGate asks again before the app. */
  needsTermsAcceptance: boolean
}

export interface UpdateProfileData {
  firstName?: string
  lastName?: string
  username?: string
  payFrequency?: PayFrequency
  needsPercent?: number
  wantsPercent?: number
  savingsPercent?: number
}
