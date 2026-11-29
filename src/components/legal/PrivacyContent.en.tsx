import { ExtLink, LIMITED_USE_URL } from './LegalDoc'

// Translation of PrivacyContent.es.tsx; the Spanish version prevails.
export const PrivacyContentEn = () => (
  <>
    <h2>1. Who is responsible</h2>
    <p>
      Prospero is a free personal budgeting app made by Michael Scott Lovo
      Rodriguez, an individual domiciled in El Salvador (&quot;we&quot;), who is
      responsible for processing your data under El Salvador&apos;s Personal
      Data Protection Law. Contact:{' '}
      <ExtLink href="mailto:scottrodriguez2k@gmail.com">
        scottrodriguez2k@gmail.com
      </ExtLink>
      .
    </p>

    <h2>2. What data we keep</h2>
    <ul>
      <li>
        <b>Account:</b> first name, last name, email, username and password (we
        only keep a bcrypt hash, never the password). If you turn on two-step
        verification, your authenticator app&apos;s secret. When the account was
        created and when you accepted these terms.
      </li>
      <li>
        <b>Budget:</b> pay frequency and percentages (Needs/Wants/Savings); your
        income (amount, date, type, description); your expenses (amount, date,
        category, description, merchant); fixed expenses; balances you type when
        reconciling with your bank; &quot;this merchant is always X&quot; rules.
      </li>
      <li>
        <b>Banks and cards:</b> names of the institutions and sender addresses
        you set up; names of your Apple Wallet cards if you use the iPhone
        Shortcut.
      </li>
      <li>
        <b>Gmail (if you connect it):</b> see section 3.
      </li>
      <li>
        <b>Notifications:</b> your preferences, the push subscription address of
        each browser or device that turns it on, and a log of the alerts sent
        (type, subject, date).
      </li>
      <li>
        <b>Security:</b> active sessions (only a hash of each token), Shortcut
        tokens (only a hash) and server technical logs with your numeric id.
      </li>
      <li>
        We use no advertising or analytics cookies. There are only technical
        cookies: the session one and the language one.
      </li>
    </ul>

    <h2>3. Gmail</h2>
    <p>
      If you connect Gmail, Google gives us <b>read-only</b> access (
      <code>gmail.readonly</code>). We use it only to:
    </p>
    <ul>
      <li>
        search the emails from the <b>bank senders you set up</b> (for example,
        your bank&apos;s purchase alerts), once an hour or when you tap
        &quot;Sync now&quot;;
      </li>
      <li>
        take the amount, date, merchant and sender out of each alert, and create
        a movement waiting for you to confirm it.
      </li>
    </ul>
    <p>
      We don&apos;t read, keep or analyze any other email. Of each processed
      email we keep its Gmail id, the sender, the result and the extracted data;
      the full body is not kept. No person reads your email unless you ask us to
      in order to solve a problem and give us your permission, or the law
      requires it. Gmail access permissions are stored{' '}
      <b>encrypted with AES-256-GCM</b>. You can disconnect Gmail whenever you
      want from the app (we revoke the permission at Google and delete it) or
      from{' '}
      <ExtLink href="https://myaccount.google.com/permissions">
        myaccount.google.com/permissions
      </ExtLink>
      .
    </p>
    <p>
      <b>Limited Use.</b> Prospero&apos;s use and transfer to any other app of
      information received from Google APIs will adhere to{' '}
      <ExtLink href={LIMITED_USE_URL}>
        Google API Services User Data Policy
      </ExtLink>
      , including the Limited Use requirements. In particular: we use that data
      only to provide the app features you see; we don&apos;t transfer it to
      third parties except the providers that run the service (section 5), when
      the law requires it, or in a sale of the service with prior notice; we
      don&apos;t use it for advertising; we don&apos;t sell it; and we
      don&apos;t use it to train general artificial intelligence models.
    </p>

    <h2>4. What we use it for, and on what basis</h2>
    <p>
      Only to make the app work: work out your periods and budget, show your
      movements, detect expenses from your bank alerts, send you alerts (email
      or push) and protect your account. The basis is your <b>consent</b>, given
      when you create the account or accept these terms, and separately when you
      connect Gmail. We don&apos;t build profiles for third parties or make
      automated decisions with legal effects on you.
    </p>

    <h2>5. Who it is shared with (providers)</h2>
    <ul>
      <li>
        <b>Contabo</b> (the server the app runs on, in the European Union).
      </li>
      <li>
        <b>Supabase</b> (PostgreSQL database, hosted on Amazon Web Services,
        Canada region).
      </li>
      <li>
        <b>Doppler</b> (keeps the server&apos;s configuration keys; it
        doesn&apos;t keep your data).
      </li>
      <li>
        <b>An email delivery (SMTP) provider</b>, which sends the verification,
        reset and alert emails.
      </li>
      <li>
        <b>Browser push services</b> (Apple, Google or Mozilla, depending on
        your device): they get the end-to-end encrypted alert and can&apos;t
        read it.
      </li>
      <li>
        <b>Google</b>, only if you connect Gmail.
      </li>
    </ul>
    <p>
      Your data is stored outside El Salvador (Canada and the European Union).
      By accepting this policy you consent to that transfer. We don&apos;t sell
      or rent your data.
    </p>

    <h2>6. How long we keep it</h2>
    <p>
      For as long as you have the account. When you delete it, it is erased from
      the database right away. It may remain for a limited time in the database
      provider&apos;s automatic backups, which replace themselves, and in the
      server&apos;s technical logs (which only carry your numeric id) until they
      rotate. Expired sessions are deleted automatically after 30 days.
    </p>

    <h2>7. Your rights</h2>
    <p>You can:</p>
    <ul>
      <li>
        <b>access</b> your data: you see it in the app and can ask for a full
        copy by email;
      </li>
      <li>
        <b>correct it:</b> edit your profile and movements in the app;
      </li>
      <li>
        <b>erase it:</b> More → Security &amp; 2FA → Delete account, or by
        asking by email;
      </li>
      <li>
        <b>object</b> or <b>withdraw your consent:</b> disconnect Gmail, turn
        off alerts or delete the account.
      </li>
    </ul>
    <p>
      We answer requests by email within the period the law sets. If you&apos;re
      not satisfied, you can go to El Salvador&apos;s data protection authority.
    </p>

    <h2>8. Security</h2>
    <p>
      Encrypted connection (HTTPS), bcrypt-hashed passwords, encrypted Gmail
      permissions, optional two-step verification and database access limited to
      the server. No system is 100% secure: if an incident affects your data,
      we&apos;ll let you know by email.
    </p>

    <h2>9. Minors</h2>
    <p>Prospero is not meant for people under 18.</p>

    <h2>10. Changes</h2>
    <p>
      If we change this policy, we&apos;ll ask you to accept it again in the app
      before you keep using it.
    </p>
    <p>
      <i>In case of discrepancy, the Spanish version prevails.</i>
    </p>
  </>
)
