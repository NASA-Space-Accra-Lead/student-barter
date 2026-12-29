import type { ReactNode } from "react";
import Link from "next/link";
import { Shell } from "@/components/shell";

/**
 * Terms of Service — the contract between Barter Hall and each student.
 * Written for Ghana: electronic acceptance under the Electronic
 * Transactions Act, 2008 (Act 772), liability wording kept inside what
 * the Consumer Protection Act, 2014 (Act 851) permits to be limited,
 * and personal-data handling deferred to the Privacy Policy (Act 843).
 *
 * TODO(operator): replace SUPPORT_EMAIL with the monitored inbox on the
 * Data Protection Commission registration, and add the registered
 * postal address of the operator in Entry 16.
 */
const SUPPORT_EMAIL = "support@barterhall.app";
const LAST_UPDATED = "29 December 2026";

export default function TermsPage() {
  return (
    <Shell>
      <div className="mx-auto max-w-[1100px] px-4 py-10 sm:px-6">
        {/* ------------------------------------------------------------ header */}
        <p className="num text-[0.66rem] uppercase tracking-[0.2em] text-green">
          Barter Hall · The Ledger
        </p>
        <h1 className="display mt-2 text-[clamp(2.2rem,6vw,3.6rem)] uppercase">
          Terms of Service
        </h1>
        <p className="num mt-3 text-[0.72rem] uppercase tracking-[0.16em] text-warm">
          Last updated {LAST_UPDATED} · Ghana law applies
        </p>
        <p className="mt-4 max-w-3xl text-[0.95rem] leading-relaxed text-ink/80">
          These terms are the agreement between you and Barter Hall. By
          creating an account, posting a listing, or using the service in
          any way, you agree to them. If you do not agree, please do not
          use Barter Hall. Our{" "}
          <Link
            href="/privacy"
            className="font-semibold text-green underline underline-offset-4"
          >
            Privacy Policy
          </Link>{" "}
          explains how we handle your personal data under Ghana’s Data
          Protection Act, 2012 (Act 843) and forms part of this agreement.
        </p>

        {/* --------------------------------------------------- contents ledger */}
        <nav
          aria-label="Terms sections"
          className="keyline-thin mt-8 grid grid-cols-1 gap-x-8 gap-y-1.5 bg-panel p-4 sm:grid-cols-2 sm:p-5"
        >
          {CONTENTS.map((c) => (
            <a
              key={c.id}
              href={`#${c.id}`}
              className="num flex items-baseline gap-2 text-[0.74rem] uppercase tracking-[0.12em] text-ink/80 hover:text-green"
            >
              <span className="font-bold text-green">{c.n}</span>
              {c.title}
            </a>
          ))}
        </nav>

        {/* ------------------------------------------------------------ entries */}
        <article className="keyline stamp-shadow mt-8 bg-receipt p-5 sm:p-8">
          <Entry n="01" id="agreement" title="The agreement — who we are">
            <P>
              Barter Hall is a campus exchange service operated by the
              Barter Hall team in Ghana. In these terms, “Barter Hall”,
              “we” and “us” mean that team, and “you” means the student
              using the service.
            </P>
            <P>
              Ghana’s Electronic Transactions Act, 2008 (Act 772) recognises
              contracts formed electronically, so agreeing to these terms
              at sign-up creates a binding agreement between you and us —
              the same legal effect as signing a paper contract. Keep a
              copy of this page for your records; we can send you one by
              e-mail on request.
            </P>
          </Entry>

          <Entry n="02" id="accounts" title="Eligibility & your account">
            <List>
              <li>
                Barter Hall is for <b>students</b>. You need an account to
                post, propose or message, and you must use accurate details
                — including a school e-mail address where we ask for one.
                A “verified” badge means your account passed our student
                check when it was granted; it is a trust signal, not a
                guarantee about any particular swap.
              </li>
              <li>
                If you are <b>under 18</b>, use Barter Hall only with a
                parent or guardian’s consent.
              </li>
              <li>
                <b>One account per person.</b> Do not register with false
                details, impersonate anyone, or let someone else use your
                account.
              </li>
              <li>
                Keep your password to yourself and choose a strong one.
                You are responsible for activity under your account. If
                you suspect someone else has your password, change it and
                contact us immediately at <b>{SUPPORT_EMAIL}</b>.
              </li>
              <li>
                Keep your profile accurate — campus, hall area and bio —
                so other students can judge swaps fairly.
              </li>
            </List>
          </Entry>

          <Entry
            n="03"
            id="listings"
            title="Listings — what you can post"
          >
            <P>
              Only post items you own (or are authorised to swap) and
              describe them honestly: accurate title, description,
              condition, category and what you want in return. Update or
              remove a listing as soon as the item is gone, reserved or
              its details change.
            </P>
            <P>You must not post:</P>
            <List>
              <li>Anything illegal, or anything you have no right to swap;</li>
              <li>Drugs or other controlled substances, or items whose sale or possession is restricted by law;</li>
              <li>Weapons, counterfeit or fake-branded goods, or stolen property;</li>
              <li>Exam questions or answers, essays, or services designed to help someone cheat academically;</li>
              <li>Live animals;</li>
              <li>Content that infringes someone else’s intellectual property (for example, photos that are not yours);</li>
              <li>Anyone else’s personal data — phone numbers, e-mail addresses, account handles or private details of any kind;</li>
              <li>Anything unsafe, abusive, or intended to deceive, offend or harass.</li>
            </List>
            <P>
              We may remove any listing that breaks these terms or the
              law, whether or not anyone reports it.
            </P>
          </Entry>

          <Entry n="04" id="swaps" title="Swaps — and our role">
            <P>
              Barter Hall is the <b>noticeboard and message room</b>, not a
              party to your swaps. Proposing, accepting and settling an
              exchange are agreements between the two students involved.
            </P>
            <List>
              <li>We do not own, inspect, store, ship or deliver any item, and we do not set or guarantee its value.</li>
              <li>The match score on the board only ranks listings to help you browse; it is not a valuation and not a promise that a swap is available, fair or safe.</li>
              <li>Look at the item before you settle a swap in the app. Settling records that you and the other student consider the exchange complete.</li>
              <li>Any arrangement about money, delivery or timing that you make outside these terms is entirely between you and the other student.</li>
              <li>If a swap goes wrong, try to resolve it with the other student first, and report fraud or abuse to us so we can act on the account.</li>
            </List>
          </Entry>

          <Entry n="05" id="on-platform" title="Keep conversations on Barter Hall">
            <P>
              Messages and proposal notes on Barter Hall must stay on
              Barter Hall. Do not share phone numbers, e-mail addresses,
              social-media or messaging-app handles, or links to outside
              services or websites — in messages, proposal notes, bios or
              listings. The service automatically blocks and rejects
              contact details and external links in messages and proposal
              notes, and trying to disguise them (spelling them out,
              splitting them across messages, and similar tricks) breaks
              these terms just as much as typing them plainly.
            </P>
            <P>
              Keeping the conversation here protects you: it stops
              off-platform scams, keeps a record if a swap is disputed,
              and means we can step in when someone misbehaves. Repeated
              attempts to move off-platform may lead to suspension.
            </P>
          </Entry>

          <Entry n="06" id="anonymity" title="Anonymity, nicknames & location">
            <P>
              You may choose to post under a nickname instead of your real
              name. Other students then see your nickname until a swap is
              agreed, at which point your real name is shown to the other
              party so the exchange can happen. Be honest with us:{" "}
              <b>Barter Hall administrators can see the real identity behind
              a nickname</b> — a small, named allowlist of operator
              accounts — so that disputes and abuse can be handled.
              Anonymity here means privacy from other students, not from
              Barter Hall.
            </P>
            <P>
              Location sharing is optional. If you switch it on, we store
              only rounded coordinates (about a 1 km grid) and show other
              students only a broad distance band, never your exact
              position. Your hall/hostel area is likewise your choice.
              How this data is handled is set out in our{" "}
              <Link
                href="/privacy"
                className="font-semibold text-green underline underline-offset-4"
              >
                Privacy Policy
              </Link>
              .
            </P>
          </Entry>

          <Entry n="07" id="ratings" title="Ratings, vouches & trust signals">
            <P>
             Ratings and vouches must reflect genuine swaps. Do not rate
              swaps that did not happen, exchange favourable ratings as a
              favour, ask others to inflate your signals, or use ratings
              to retaliate. Ratings are other students’ opinions, not
              findings by Barter Hall, and we may remove signals we
              reasonably believe are manipulated.
            </P>
          </Entry>

          <Entry n="08" id="safety" title="Meeting safely">
            <P>
              Most swaps end with meeting in person. Meet in a{" "}
              <b>public, busy place on campus</b>, preferably in daylight,
              and consider bringing a friend. Inspect the item before you
              settle, trust your instincts if something feels wrong, and
              never share your home address, bank or mobile-money details,
              or passwords with another student. If anything goes wrong,
              leave, and report it to us and — where appropriate — to your
              campus security or the police.
            </P>
          </Entry>

          <Entry n="09" id="acceptable-use" title="Acceptable use">
            <P>You must not use Barter Hall to:</P>
            <List>
              <li>Commit fraud, run scams, or misrepresent who you are or what you are swapping;</li>
              <li>Harass, threaten, bully or discriminate against anyone, or post abusive or unlawful content;</li>
              <li>Facilitate academic dishonesty (see Entry 03);</li>
              <li>Access, or try to access, another person’s account or data, or bypass the service’s safeguards;</li>
              <li>Scrape, copy or harvest listings or user data with bots or automated tools, other than through the features we provide;</li>
              <li>Disrupt, overload or damage the service, or interfere with other students’ use of it;</li>
              <li>Break any Ghanaian law, or any law that applies where you use the service.</li>
            </List>
          </Entry>

          <Entry n="10" id="fees" title="Fees">
            <P>
              Barter Hall is currently <b>free to use</b> — there may
              never be a charge for the core service. If we do introduce
              fees in future, we will announce them in the app and give
              reasonable notice before any charge applies, and no fee will
              ever be applied retroactively to swaps already settled.
            </P>
          </Entry>

          <Entry n="11" id="content-ip" title="Your content & intellectual property">
            <P>
              What you post — listing text, photos, your bio — remains
              yours. To run the service, you give Barter Hall a
              non-exclusive, royalty-free licence to display, copy and
              store that content for the purpose of operating Barter Hall
              (showing your listing to other students, keeping swap
              records, backups and the like). The licence ends when you
              delete the content or your account, except for copies that
              form part of the swap record between you and another student
              or sit in backups for a limited period, as described in the
              Privacy Policy.
            </P>
            <P>
              Do not post anything that is not yours to post, and do not
              use other students’ listings or photos for your own
              purposes. The Barter Hall name, logo, design and software
              belong to us; these terms do not transfer any of them to
              you. If you believe something on Barter Hall infringes your
              rights, contact us at <b>{SUPPORT_EMAIL}</b> and we will
              investigate.
            </P>
          </Entry>

          <Entry n="12" id="liability" title="Disclaimers & limitation of liability">
            <P>
              The service is provided <b>“as is” and “as available”</b>.
              We do not promise that listings are accurate, lawful, safe
              or available; that any swap will take place; or that the
              service will always be uninterrupted or error-free. Match
              scores, distance bands and ratings are aids to judgement,
              not guarantees.
            </P>
            <P>
              To the maximum extent permitted by Ghanaian law, including
              the Consumer Protection Act, 2014 (Act 851), Barter Hall is
              not liable for indirect or consequential loss, lost profits,
              or losses arising from swaps, meetups or communications
              between users.
            </P>
            <P>
              Nothing in these terms limits or excludes liability for
              death or personal injury caused by negligence, for fraud, or
              for any other liability that cannot lawfully be limited or
              excluded under Ghanaian law.
            </P>
          </Entry>

          <Entry n="13" id="moderation" title="Moderation, suspension & termination">
            <P>
              We may remove listings or other content, warn you, suspend
              your account, or terminate it if you break these terms, the
              law, or put other students’ safety at risk. Where it is
              safe and practical we will tell you first, but we may act
              immediately where there is urgency, fraud, abuse or a legal
              requirement.
            </P>
            <P>
              You may stop using Barter Hall at any time and ask us to
              delete your account and personal data, as described in the
              Privacy Policy. Ending your account does not cancel swaps
              already agreed, and the parts of these terms that by nature
              should survive — liability, intellectual property and
              governing law — continue after termination.
            </P>
          </Entry>

          <Entry n="14" id="privacy-terms" title="Privacy">
            <P>
              How we collect and use personal data is governed by our{" "}
              <Link
                href="/privacy"
                className="font-semibold text-green underline underline-offset-4"
              >
                Privacy Policy
              </Link>
              , written under Ghana’s Data Protection Act, 2012 (Act 843).
              If anything in these terms conflicts with the Privacy Policy
              on a data-protection question, the Privacy Policy prevails.
            </P>
          </Entry>

          <Entry n="15" id="changes-law" title="Changes, governing law & disputes">
            <P>
              We may update these terms now and then. We will revise the
              “Last updated” date above and announce material changes in
              the app before they take effect. Continuing to use Barter
              Hall after a change takes effect means you accept the new
              terms; if you do not accept them, please stop using the
              service.
            </P>
            <P>
              These terms are governed by the <b>laws of Ghana</b>. If a
              dispute arises, please contact us first at{" "}
              <b>{SUPPORT_EMAIL}</b> and give us a fair chance to resolve
              it in good faith. If we cannot, the dispute may be taken to
              mediation, and ultimately to the competent courts of Ghana.
              If any part of these terms is found unenforceable, the rest
              continues to apply.
            </P>
          </Entry>

          <Entry n="16" id="contact" title="Contact us">
            <P>
              Questions about these terms, a listing, a swap or an
              account decision:
              <br />
              <span className="num text-[0.88rem]">
                Barter Hall Team · Accra, Ghana ·{" "}
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="font-semibold text-green underline underline-offset-4"
                >
                  {SUPPORT_EMAIL}
                </a>
              </span>
            </P>
            <P className="num mt-6 border-t border-dashed border-ink/40 pt-3 text-[0.66rem] uppercase tracking-[0.14em] text-warm">
              Barter Hall · Campus Exchange Ledger · Terms of Service ·{" "}
              {LAST_UPDATED}
            </P>
          </Entry>
        </article>
      </div>
    </Shell>
  );
}

/* ------------------------------------------------------------------ bits */

const CONTENTS: { n: string; id: string; title: string }[] = [
  { n: "01", id: "agreement", title: "The agreement" },
  { n: "02", id: "accounts", title: "Eligibility & accounts" },
  { n: "03", id: "listings", title: "Listings & prohibited items" },
  { n: "04", id: "swaps", title: "Swaps & our role" },
  { n: "05", id: "on-platform", title: "Keep conversations here" },
  { n: "06", id: "anonymity", title: "Anonymity & location" },
  { n: "07", id: "ratings", title: "Ratings & vouches" },
  { n: "08", id: "safety", title: "Meeting safely" },
  { n: "09", id: "acceptable-use", title: "Acceptable use" },
  { n: "10", id: "fees", title: "Fees" },
  { n: "11", id: "content-ip", title: "Content & IP" },
  { n: "12", id: "liability", title: "Disclaimers & liability" },
  { n: "13", id: "moderation", title: "Moderation & termination" },
  { n: "14", id: "privacy-terms", title: "Privacy" },
  { n: "15", id: "changes-law", title: "Changes, law & disputes" },
  { n: "16", id: "contact", title: "Contact us" },
];

function Entry({
  n,
  id,
  title,
  children,
}: {
  n: string;
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="rule-b scroll-mt-24 py-6 first:pt-0 last:border-b-0 last:pb-0">
      <header className="flex items-baseline gap-3">
        <span className="num text-[0.72rem] font-bold tracking-[0.14em] text-green">
          ENTRY {n}
        </span>
        <span className="h-px flex-1 bg-ink/25" />
      </header>
      <h2 className="display mt-2 text-[1.3rem] uppercase">{title}</h2>
      {children}
    </section>
  );
}

function P({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <p className={`mt-3 text-[0.95rem] leading-relaxed text-ink/85 ${className}`}>
      {children}
    </p>
  );
}

function List({ children }: { children: ReactNode }) {
  return (
    <ul className="mt-3 space-y-2.5 text-[0.95rem] leading-relaxed text-ink/85">
      {children}
    </ul>
  );
}
