/** Body of POST /auth/signup, as RegisterView sends it. */
export interface RegisterViewProps {
  firstName: string
  lastName: string
  email: string
  // The API's field name (sic).
  usernName: string
  password: string
  /** The backend rejects the signup (400) unless it's `true`. */
  acceptTerms: true
}
