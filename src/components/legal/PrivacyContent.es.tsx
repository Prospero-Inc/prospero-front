import { ExtLink, LIMITED_USE_URL } from './LegalDoc'

// The Spanish text is the one that prevails (docs/architecture/
// legal-y-eliminar-cuenta.md §10). Bump LEGAL_VERSION when changing it.
export const PrivacyContentEs = () => (
  <>
    <h2>1. Quién es responsable</h2>
    <p>
      Prospero es una app personal de presupuesto, gratuita y hecha por Michael
      Scott Lovo Rodriguez, persona natural con domicilio en El Salvador
      (&quot;nosotros&quot;). Responde por el tratamiento de tus datos según la
      Ley para la Protección de Datos Personales de El Salvador. Contacto:{' '}
      <ExtLink href="mailto:scottrodriguez2k@gmail.com">
        scottrodriguez2k@gmail.com
      </ExtLink>
      .
    </p>

    <h2>2. Qué datos guardamos</h2>
    <ul>
      <li>
        <b>Cuenta:</b> nombre, apellido, correo, nombre de usuario y contraseña
        (guardamos solo un hash bcrypt, nunca la contraseña). Si activás la
        verificación en dos pasos, el secreto de tu app de autenticación. Fechas
        de creación y de aceptación de estos términos.
      </li>
      <li>
        <b>Presupuesto:</b> frecuencia de pago y porcentajes
        (Necesidades/Deseos/Ahorro); tus ingresos (monto, fecha, tipo,
        descripción); tus gastos (monto, fecha, categoría, descripción,
        comercio); gastos fijos; saldos que escribís al cuadrar con el banco;
        reglas &quot;este comercio es siempre X&quot;.
      </li>
      <li>
        <b>Bancos y tarjetas:</b> nombres de las instituciones y correos
        remitentes que configurás; nombres de tus tarjetas de Apple Wallet si
        usás el Atajo de iPhone.
      </li>
      <li>
        <b>Gmail (si lo conectás):</b> ver la sección 3.
      </li>
      <li>
        <b>Notificaciones:</b> tus preferencias, la dirección de suscripción
        push de cada navegador o dispositivo que la active, y un registro de los
        avisos enviados (tipo, asunto, fecha).
      </li>
      <li>
        <b>Seguridad:</b> sesiones activas (solo un hash de cada token), tokens
        del Atajo (solo un hash) y registros técnicos del servidor con tu
        identificador numérico.
      </li>
      <li>
        No usamos cookies de publicidad ni de analítica. Solo hay cookies
        técnicas: la de sesión y la del idioma.
      </li>
    </ul>

    <h2>3. Gmail</h2>
    <p>
      Si conectás Gmail, Google nos da acceso de <b>solo lectura</b> (
      <code>gmail.readonly</code>). Lo usamos únicamente para:
    </p>
    <ul>
      <li>
        buscar los correos de los{' '}
        <b>remitentes de bancos que vos configuraste</b> (por ejemplo, los
        avisos de compra de tu banco), una vez por hora o cuando tocás
        &quot;Sincronizar ahora&quot;;
      </li>
      <li>
        extraer de cada aviso el monto, la fecha, el comercio y el remitente, y
        crear un movimiento pendiente de que lo confirmes.
      </li>
    </ul>
    <p>
      No leemos, guardamos ni analizamos otros correos. Del correo procesado
      guardamos su identificador de Gmail, el remitente, el resultado y los
      datos extraídos; el cuerpo completo no se guarda. Ninguna persona lee tus
      correos, salvo que nos lo pidas para resolver un problema y nos des tu
      permiso, o que la ley lo exija. Los permisos de acceso a Gmail se guardan{' '}
      <b>cifrados con AES-256-GCM</b>. Podés desconectar Gmail cuando quieras
      desde la app (revocamos el permiso en Google y borramos esos permisos) o
      desde{' '}
      <ExtLink href="https://myaccount.google.com/permissions">
        myaccount.google.com/permissions
      </ExtLink>
      .
    </p>
    <p>
      <b>Uso limitado (Limited Use).</b> El uso que hace Prospero de la
      información recibida de las API de Google, y su transferencia a cualquier
      otra app, se ajusta a la{' '}
      <ExtLink href={LIMITED_USE_URL}>
        Política de Datos de Usuario de los Servicios de API de Google
      </ExtLink>
      , incluidos los requisitos de Uso Limitado. En concreto: usamos esos datos
      solo para darte las funciones de la app que ves; no los transferimos a
      terceros salvo a los proveedores que hacen funcionar el servicio (sección
      5), cuando la ley lo exija o en una venta del servicio con aviso previo;
      no los usamos para publicidad; no los vendemos; y no los usamos para
      entrenar modelos de inteligencia artificial generales.
    </p>
    <p lang="en">
      <i>
        Prospero&apos;s use and transfer to any other app of information
        received from Google APIs will adhere to{' '}
        <ExtLink href={LIMITED_USE_URL}>
          Google API Services User Data Policy
        </ExtLink>
        , including the Limited Use requirements.
      </i>
    </p>

    <h2>4. Para qué los usamos y con qué base</h2>
    <p>
      Solo para que la app funcione: calcular tus períodos y tu presupuesto,
      mostrarte tus movimientos, detectar gastos de tus avisos bancarios,
      enviarte avisos (correo o push) y proteger tu cuenta. La base es tu{' '}
      <b>consentimiento</b>, que das al crear la cuenta o al aceptar estos
      términos, y por separado al conectar Gmail. No hacemos perfiles para
      terceros ni tomamos decisiones automáticas con efectos legales sobre vos.
    </p>

    <h2>5. Con quién se comparten (proveedores)</h2>
    <ul>
      <li>
        <b>Contabo</b> (servidor donde corre la app, en la Unión Europea).
      </li>
      <li>
        <b>Supabase</b> (base de datos PostgreSQL, alojada en Amazon Web
        Services, región Canadá).
      </li>
      <li>
        <b>Doppler</b> (guarda las claves de configuración del servidor; no
        guarda tus datos).
      </li>
      <li>
        <b>Un proveedor de envío de correo (SMTP)</b>, que envía los correos de
        verificación, restablecimiento y avisos.
      </li>
      <li>
        <b>Servicios push del navegador</b> (Apple, Google o Mozilla, según tu
        dispositivo): reciben el aviso cifrado de punta a punta y no pueden leer
        su contenido.
      </li>
      <li>
        <b>Google</b>, solo si conectás Gmail.
      </li>
    </ul>
    <p>
      Tus datos se guardan fuera de El Salvador (Canadá y la Unión Europea). Al
      aceptar esta política consentís esa transferencia. No vendemos ni
      alquilamos tus datos.
    </p>

    <h2>6. Cuánto tiempo los guardamos</h2>
    <p>
      Mientras tengas la cuenta. Al eliminarla, se borran de inmediato de la
      base de datos. Pueden quedar por un tiempo limitado en las copias de
      seguridad automáticas del proveedor de la base de datos, que se reemplazan
      solas, y en los registros técnicos del servidor (que solo tienen tu
      identificador numérico) hasta que se rotan. Las sesiones vencidas se
      borran solas a los 30 días.
    </p>

    <h2>7. Tus derechos</h2>
    <p>Podés:</p>
    <ul>
      <li>
        <b>acceder</b> a tus datos: los ves en la app y podés pedir una copia
        completa por correo;
      </li>
      <li>
        <b>rectificarlos:</b> editás tu perfil y tus movimientos en la app;
      </li>
      <li>
        <b>suprimirlos:</b> Más → Seguridad y 2FA → Eliminar cuenta, o
        pidiéndolo por correo;
      </li>
      <li>
        <b>oponerte</b> o <b>retirar tu consentimiento:</b> desconectar Gmail,
        apagar avisos o eliminar la cuenta.
      </li>
    </ul>
    <p>
      Respondemos los pedidos por correo dentro del plazo que fija la ley. Si no
      estás conforme, podés acudir a la autoridad de protección de datos de El
      Salvador.
    </p>

    <h2>8. Seguridad</h2>
    <p>
      Conexión cifrada (HTTPS), contraseñas con hash bcrypt, permisos de Gmail
      cifrados, verificación en dos pasos opcional y acceso a la base limitado
      al servidor. Ningún sistema es 100 % seguro: si ocurre un incidente que
      afecte tus datos, te avisamos por correo.
    </p>

    <h2>9. Menores</h2>
    <p>Prospero no está pensada para menores de 18 años.</p>

    <h2>10. Cambios</h2>
    <p>
      Si cambiamos esta política, te lo pedimos aceptar de nuevo en la app antes
      de seguir usándola.
    </p>
  </>
)
