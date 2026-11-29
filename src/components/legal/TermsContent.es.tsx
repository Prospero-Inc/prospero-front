import NextLink from 'next/link'

import { ExtLink } from './LegalDoc'

// docs/architecture/legal-y-eliminar-cuenta.md §11. Bump LEGAL_VERSION when
// changing it.
export const TermsContentEs = () => (
  <ol>
    <li>
      <b>Qué es.</b> Prospero es una herramienta personal y gratuita para
      organizar tu presupuesto según tus fechas de pago. Al crear una cuenta o
      usarla aceptás estos términos y la{' '}
      <NextLink href="/privacidad">Política de privacidad</NextLink>.
    </li>
    <li>
      <b>No es asesoría financiera.</b> Los cálculos, porcentajes, saldos
      esperados y sugerencias son informativos. No son consejo financiero,
      contable, legal ni tributario. Las decisiones sobre tu dinero son tuyas.
      Prospero no es un banco, no mueve dinero ni se conecta a tus cuentas.
    </li>
    <li>
      <b>Exactitud.</b> Los movimientos detectados de Gmail o del Atajo pueden
      tener errores, faltar o estar duplicados. Revisalos. El saldo real es el
      de tu banco.
    </li>
    <li>
      <b>Servicio &quot;tal cual&quot;.</b> Prospero se ofrece{' '}
      <b>tal como está y según disponibilidad</b>, sin garantías de ningún tipo.
      Puede tener fallas, cambiar, quedar sin acceso o <b>dejar de funcionar</b>{' '}
      en cualquier momento, con o sin aviso. Si vamos a cerrarla, intentaremos
      avisarte con tiempo para que guardes lo que necesites.
    </li>
    <li>
      <b>Tu cuenta.</b> Sos responsable de mantener tu contraseña segura y de lo
      que se haga con tu cuenta. Recomendamos activar la verificación en dos
      pasos. Podés eliminar tu cuenta cuando quieras.
    </li>
    <li>
      <b>Uso aceptable.</b> No podés usar Prospero para algo ilegal, intentar
      acceder a cuentas o datos de otros, atacar o sobrecargar el servicio,
      automatizar el acceso fuera de las funciones previstas (como el Atajo) ni
      revender el servicio. Podemos suspender o eliminar cuentas que incumplan
      esto.
    </li>
    <li>
      <b>Responsabilidad limitada.</b> En la medida que lo permita la ley, no
      respondemos por pérdidas, daños indirectos, decisiones financieras tomadas
      con base en la app, pérdida de datos ni interrupciones del servicio. Como
      es gratuito, nuestra responsabilidad total no supera <b>US$0</b>.
    </li>
    <li>
      <b>Servicios de terceros.</b> Gmail, Apple Wallet y los Atajos de iPhone
      tienen sus propios términos. Prospero no responde por ellos.
    </li>
    <li>
      <b>Cambios.</b> Podemos actualizar estos términos; te pediremos aceptarlos
      de nuevo en la app.
    </li>
    <li>
      <b>Ley aplicable.</b> Se rigen por las leyes de El Salvador. Contacto:{' '}
      <ExtLink href="mailto:scottrodriguez2k@gmail.com">
        scottrodriguez2k@gmail.com
      </ExtLink>
      .
    </li>
  </ol>
)
