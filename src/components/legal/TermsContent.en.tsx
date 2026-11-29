import NextLink from 'next/link'

import { ExtLink } from './LegalDoc'

// Translation of TermsContent.es.tsx; the Spanish version prevails.
export const TermsContentEn = () => (
  <>
    <ol>
      <li>
        <b>What it is.</b> Prospero is a free personal tool to organize your
        budget around your pay dates. By creating an account or using it you
        accept these terms and the{' '}
        <NextLink href="/privacidad">Privacy policy</NextLink>.
      </li>
      <li>
        <b>Not financial advice.</b> Calculations, percentages, expected
        balances and suggestions are for information only. They are not
        financial, accounting, legal or tax advice. Decisions about your money
        are yours. Prospero is not a bank, doesn&apos;t move money and
        doesn&apos;t connect to your accounts.
      </li>
      <li>
        <b>Accuracy.</b> Movements detected from Gmail or the Shortcut may be
        wrong, missing or duplicated. Check them. The real balance is your
        bank&apos;s.
      </li>
      <li>
        <b>&quot;As is&quot; service.</b> Prospero is provided{' '}
        <b>as is and as available</b>, without warranties of any kind. It may
        fail, change, become unavailable or <b>stop working</b> at any time,
        with or without notice. If we shut it down, we&apos;ll try to let you
        know in time to save what you need.
      </li>
      <li>
        <b>Your account.</b> You are responsible for keeping your password safe
        and for what is done with your account. We recommend turning on two-step
        verification. You can delete your account whenever you want.
      </li>
      <li>
        <b>Acceptable use.</b> You may not use Prospero for anything illegal,
        try to access other people&apos;s accounts or data, attack or overload
        the service, automate access outside the intended features (such as the
        Shortcut) or resell the service. We may suspend or delete accounts that
        break this.
      </li>
      <li>
        <b>Limited liability.</b> To the extent the law allows, we are not
        liable for losses, indirect damages, financial decisions made based on
        the app, data loss or service interruptions. Since it is free, our total
        liability does not exceed <b>US$0</b>.
      </li>
      <li>
        <b>Third-party services.</b> Gmail, Apple Wallet and iPhone Shortcuts
        have their own terms. Prospero is not responsible for them.
      </li>
      <li>
        <b>Changes.</b> We may update these terms; we&apos;ll ask you to accept
        them again in the app.
      </li>
      <li>
        <b>Governing law.</b> These terms are governed by the laws of El
        Salvador. Contact:{' '}
        <ExtLink href="mailto:scottrodriguez2k@gmail.com">
          scottrodriguez2k@gmail.com
        </ExtLink>
        .
      </li>
    </ol>
    <p>
      <i>In case of discrepancy, the Spanish version prevails.</i>
    </p>
  </>
)
