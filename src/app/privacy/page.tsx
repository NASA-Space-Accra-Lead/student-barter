import type { ReactNode } from "react";
import { Shell } from "@/components/shell";

/**
 * Privacy Policy — written to meet the notice and transparency duties of
 * Ghana's Data Protection Act, 2012 (Act 843), notably the s.17 data
 * protection principles, the s.20 consent rules, the s.27 collection
 * notice and registration duties, the ss.32–44 data-subject rights, and
 * the s.31 security-compromise notification duty.
 *
 * TODO(operator): replace PRIVACY_EMAIL with the monitored inbox that is
 * on the Data Protection Commission registration, and add the registered
 * postal address of the data controller in Entry 01.
 */
const PRIVACY_EMAIL = "privacy@barterhall.app";
const LAST_UPDATED = "29 December 2026";

export default function PrivacyPage() {
  return (
    <Shell>
      <div className="mx-auto max-w-[1100px] px-4 py-10 sm:px-6">
        {/* ------------------------------------------------------------ header */}
        <p className="num text-[0.66rem] uppercase tracking-[0.2em] text-green">
          Barter Hall · The Ledger
        </p>
        <h1 className="display mt-2 text-[clamp(2.2rem,6vw,3.6rem)] uppercase">
          Privacy Policy
        </h1>
        <p className="num mt-3 text-[0.72rem] uppercase tracking-[0.16em] text-warm">
          Last updated {LAST_UPDATED} · Written under Ghana’s Data Protection
          Act, 2012 (Act 843)
        </p>
        <p className="mt-4 max-w-3xl text-[0.95rem] leading-relaxed text-ink/80">
          This policy explains what personal data Barter Hall collects, why,
          who can see it, how long we keep it, and the rights you have under
          Act 843. Please read it before creating an account or posting a
          listing. If anything is unclear, contact us at{" "}
          <a
            href={`mailto:${PRIVACY_EMAIL}`}
            className="font-semibold text-green underline underline-offset-4"
          >
            {PRIVACY_EMAIL}
          </a>
          .
        </p>

        {/* --------------------------------------------------- contents ledger */}
        <nav
          aria-label="Policy sections"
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
          <Entry n="01" id="who-we-are" title="Who we are — the data controller">
            <P>
              Barter Hall is a campus exchange service operated by the Barter
              Hall team in Ghana. For the personal data described in this
              policy, Barter Hall determines why the data is processed and
              how, so we are the <b>data controller</b> under Act 843.
            </P>
            <P>
              Section 27 of the Act requires a data controller that intends
              to process personal data to register with the Data Protection
              Commission (the “Commission”) and to renew that registration
              every two years (s.50). Our registration details will be
              published in the Commission’s public register, and we will add
              our registration number to this page once issued.
            </P>
            <P>
              Questions or requests about this policy or your personal data:
              <br />
              <span className="num text-[0.88rem]">
                Barter Hall Team (Data Controller) · Accra, Ghana ·{" "}
                <a
                  href={`mailto:${PRIVACY_EMAIL}`}
                  className="font-semibold text-green underline underline-offset-4"
                >
                  {PRIVACY_EMAIL}
                </a>
              </span>
            </P>
          </Entry>

          <Entry n="02" id="what-we-collect" title="What personal data we collect">
            <P>
              We collect only what the service needs to work (Act 843, s.17:
              specification of purpose and data minimisation). In detail:
            </P>
            <List>
              <li>
                <b>Account details (required to register):</b> your name,
                school e-mail address, university/campus and a password.
                Without these we cannot create your account. Passwords are
                stored hashed (scrypt) for accounts held in our own
                database; where Supabase Auth is enabled, credentials are
                managed by Supabase and we never store your password.
              </li>
              <li>
                <b>Profile details (mostly optional):</b> level/programme,
                a short introduction (“bio”), and the category you are
                hunting for.
              </li>
              <li>
                <b>Listing content:</b> what you post for swap — title,
                description, quantity, category, condition, campus, and
                what you want in return.
              </li>
              <li>
                <b>Swaps and messages:</b> proposals, their notes, agreed
                and settled status, and the message threads attached to
                them. Message and note text is screened to block phone
                numbers, external links, e-mail addresses and social
                handles; blocked text is rejected and <b>not stored</b>.
              </li>
              <li>
                <b>Trust signals:</b> your verified-student badge, rating,
                number of vouches and settled swaps.
              </li>
              <li>
                <b>Privacy settings:</b> your nickname and pseudonym
                (anonymous posting) setting, and your hall/hostel area if
                you choose to add one.
              </li>
              <li>
                <b>Approximate location (optional, consent-based):</b> if
                you share your location, we store coordinates rounded to
                about a 1 km grid and show other students only a broad
                distance band (e.g. “Within 2 km”), never your exact
                position. You can update or delete it at any time.
              </li>
              <li>
                <b>Technical data:</b> an essential session cookie that
                keeps you signed in, plus basic server logs (such as IP
                address, browser and timestamps) processed by our hosting
                providers when you use the service.
              </li>
            </List>
            <P>
              We do <b>not</b> ask for Ghana Card numbers, bank or
              mobile-money details, or passwords/PINs of any other service —
              never share those with anyone claiming to be Barter Hall. We
              also do not intentionally collect <i>special personal data</i>{" "}
              (for example information about health, biometrics, religion or
              political opinions, which Act 843 protects more strictly under
              s.37); please do not post such information in listings,
              bios or messages.
            </P>
          </Entry>

          <Entry n="03" id="why-we-process" title="Why we process your data — lawful bases">
            <P>
              Under s.20 of Act 843 we process personal data with your prior
              consent, or where processing is necessary for the contract you
              have with us, required by law, or needed to pursue our
              legitimate interests. Concretely:
            </P>
            <List>
              <li>
                <b>To run your account and the board</b> — sign-in,
                listings, campus/category filtering, and the match score
                (contract with you; s.20(1)(a)).
              </li>
              <li>
                <b>To let you swap and message</b> — proposals, acceptance,
                settlement records and threads (contract; s.20(1)(a)).
              </li>
              <li>
                <b>Optional features you switch on</b> — pseudonym posting
                and approximate-location sharing (your consent; s.20(1)).
                You may withdraw this consent at any time by switching the
                feature off or deleting your location.
              </li>
              <li>
                <b>Trust, safety and moderation</b> — verification badges,
                ratings, blocking contact-sharing in messages, and
                administrator oversight of abuse and disputes (legitimate
                interests; s.20(1)(e)).
              </li>
              <li>
                <b>Security and service operation</b> — session handling,
                logs, and abuse prevention (legitimate interests; s.20(1)(e)).
              </li>
              <li>
                <b>Aggregate statistics</b> — the administrator dashboard
                uses totals and trends (students, listings, settled swaps)
                to evaluate the service (legitimate interests; s.20(1)(e)).
              </li>
              <li>
                <b>Legal compliance</b> — record-keeping and responding to
                lawful requests (s.20(1)(b) and (d)).
              </li>
            </List>
            <P>
              We do not use your personal data for direct marketing. Section
              40 of the Act requires prior written consent for direct
              marketing, and we do not send marketing messages — if that
              ever changes, we will ask for your consent first and honour
              every opt-out.
            </P>
          </Entry>

          <Entry n="04" id="automated-matching" title="Match scores and automated decisions">
            <P>
              The board’s match score (12–99) ranks listings using category
              reciprocity, campus and condition. It is a sorting aid only:
              every swap is proposed, accepted and settled by the students
              involved. We do not make decisions that significantly affect
              you based solely on automated processing without human
              involvement (see your rights under s.41 in Entry 09).
            </P>
          </Entry>

          <Entry n="05" id="who-sees" title="Who can see your data">
            <P>
              We never sell personal data. It is visible only to:
            </P>
            <List>
              <li>
                <b>Other signed-in students</b> — your listings, campus,
                verified badge, rating/vouches and settled-swap count. If
                you post anonymously, they see your nickname instead of
                your real name until a swap is agreed, after which your
                real name is shown to the other party. With location
                sharing on, they see only the broad distance band.
              </li>
              <li>
                <b>Your swap counterparties</b> — the other side of your
                proposals sees your display name (or nickname, per above),
                the items involved, your notes and your messages.
              </li>
              <li>
                <b>Barter Hall administrators</b> — a small, named allowlist
                of operator accounts who can view account details
                (including the real identity behind a nickname),
                listings, swaps and aggregate statistics. This access
                exists for moderation, dispute handling and safety, and it
                is the reason our profile copy tells you admins can still
                see your identity.
              </li>
              <li>
                <b>Service providers (processors)</b> — companies that host
                and operate the service on our behalf, such as Supabase
                (authentication/database, where enabled) and Vercel
                (hosting). They process data only on our instructions,
                under written contracts as Act 843 requires.
              </li>
              <li>
                <b>Authorities</b> — where disclosure is required by law or
                a lawful order.
              </li>
            </List>
          </Entry>

          <Entry n="06" id="transfers" title="Transfers outside Ghana">
            <P>
              Our hosting and database providers may store or process data
              on servers outside Ghana. We only use providers that offer
              contractual and technical safeguards for personal data, and
              any transfer relies on your consent or another lawful basis
              under Act 843 (including s.20 conditions). If you would like
              to know which countries currently host your data, contact us
              at <b>{PRIVACY_EMAIL}</b>.
            </P>
          </Entry>

          <Entry n="07" id="retention" title="How long we keep your data">
            <List>
              <li>
                <b>Account and profile data:</b> kept while your account is
                active, so the service can work for you and for students
                reviewing past swaps.
              </li>
              <li>
                <b>Listings:</b> kept until you delete them or they are
                settled and cleared from the active board.
              </li>
              <li>
                <b>Messages and swap records:</b> kept as the record of
                your swaps while your account is active; individual
                messages cannot be edited after sending, but you may ask
                us to delete your data (Entry 09).
              </li>
              <li>
                <b>Approximate location:</b> kept only until you update or
                delete it in your profile (Profile → Privacy &amp;
                location → Delete location). Deleting it removes the
                stored coordinates immediately.
              </li>
              <li>
                <b>Backups and logs:</b> our providers keep encrypted
                backups and technical logs for limited periods, after
                which they are overwritten or deleted.
              </li>
            </List>
            <P>
              If you ask us to delete your account, we will erase or
              anonymise your personal data without undue delay, except
              records we must keep to settle disputes, prevent abuse, or
              comply with the law. Blocked message attempts are never
              stored in the first place.
            </P>
          </Entry>

          <Entry n="08" id="security" title="How we protect your data">
            <P>
              Section 28 of Act 843 requires appropriate technical and
              organisational safeguards. Ours include:
            </P>
            <List>
              <li>Passwords hashed with a strong one-way function, or managed by our auth provider — never stored in plain text;</li>
              <li>Signed, httpOnly session cookies (not readable by page scripts);</li>
              <li>Encrypted connections (HTTPS/TLS) for all traffic;</li>
              <li>Restricted administrator access via a named e-mail allowlist;</li>
              <li>Server-side checks that messages stay on-platform and that users only access their own conversations.</li>
            </List>
            <P>
              No online service is perfectly secure. If you ever suspect
              your account has been compromised, change your password and
              contact us immediately at <b>{PRIVACY_EMAIL}</b>.
            </P>
          </Entry>

          <Entry n="09" id="your-rights" title="Your rights under Act 843">
            <P>
              As a data subject you have the rights in sections 32–44 of the
              Act, including:
            </P>
            <List>
              <li>
                <b>To be informed</b> — this policy is that notice: what we
                collect, why, who receives it, and your rights (s.27(2)).
              </li>
              <li>
                <b>Access</b> — to confirm whether we hold your personal
                data, see a description of it, and learn who has received
                it (s.32/s.35). We respond promptly and in any event within
                40 days of a verified request.
              </li>
              <li>
                <b>Rectification and erasure</b> — to have inaccurate,
                out-of-date or excessive data corrected or deleted (s.33).
                Most profile data can be corrected instantly in Profile →
                Edit profile.
              </li>
              <li>
                <b>Objection</b> — to object to processing that causes or
                is likely to cause unwarranted damage or distress; we
                respond within 21 days and stop the challenged processing
                unless a lawful ground overrides it (s.20(2)–(3), s.39).
              </li>
              <li>
                <b>Withdraw consent</b> — for consent-based features such
                as location sharing, at any time and without affecting
                processing that was lawful before withdrawal.
              </li>
              <li>
                <b>No direct marketing</b> — to require that we never
                process your data for direct marketing (s.40). We send
                none.
              </li>
              <li>
                <b>Automated decisions</b> — to require that a decision
                significantly affecting you not be based solely on
                automated processing (s.41).
              </li>
              <li>
                <b>Compensation</b> — to seek compensation where you
                suffer damage or distress through a contravention of the
                Act (s.43).
              </li>
            </List>
            <P>
              To exercise any right, e-mail <b>{PRIVACY_EMAIL}</b> from your
              account address (or prove your identity another way so we can
              protect your data from impersonators). Some rights are
              qualified by exemptions in the Act — for example where keeping
              a record is necessary for legal obligations or the safety of
              other students — and we will always explain any refusal.
            </P>
          </Entry>

          <Entry n="10" id="cookies" title="Cookies">
            <P>
              Barter Hall uses one essential cookie, <span className="num">barter_session</span>,
              which keeps you signed in between pages. It contains no
              advertising or tracking identifiers. We do not run
              third-party advertising or analytics trackers. Layers of our
              hosting stack may process ordinary technical logs (such as IP
              addresses) as described in Entry 02.
            </P>
          </Entry>

          <Entry n="11" id="breaches" title="If something goes wrong — breach notification">
            <P>
              If there are reasonable grounds to believe your personal data
              has been accessed or acquired by an unauthorised person, we
              will notify the Data Protection Commission and affected
              students as soon as reasonably practicable after discovery —
              in line with Commission guidance, without delay and, where
              feasible, within 72 hours (Act 843, s.31). Notifications will
              explain what happened, what data was involved, the likely
              consequences, and the steps you can take to protect yourself,
              and we will work to restore the integrity of our systems.
            </P>
          </Entry>

          <Entry n="12" id="young-students" title="Young students">
            <P>
              Barter Hall is built for university students. If you are under
              18, please use Barter Hall only with a parent or guardian’s
              consent, and take extra care before enabling location
              sharing or posting your hall/hostel. Never post sensitive
              personal information (Entry 02) in listings, bios or
              messages.
            </P>
          </Entry>

          <Entry n="13" id="changes-complaints" title="Changes to this policy — and complaints">
            <P>
              We will update this page when our processing changes and
              revise the “Last updated” date above. Material changes will
              be announced in the app. If a change is not compatible with
              the purpose for which you gave us your data (s.17
              compatibility principle), we will seek your consent before
              applying it to you.
            </P>
            <P>
              If you believe we have mishandled your personal data, please
              contact us first at <b>{PRIVACY_EMAIL}</b> so we can put it
              right. You also have the right to complain to Ghana’s Data
              Protection Commission (s.31–44 framework; Commission website:{" "}
              <span className="num">dpc.gov.gh</span>, e-mail{" "}
              <span className="num">info@dpc.gov.gh</span>).
            </P>
            <P className="num mt-6 border-t border-dashed border-ink/40 pt-3 text-[0.66rem] uppercase tracking-[0.14em] text-warm">
              Barter Hall · Campus Exchange Ledger · Privacy Policy ·{" "}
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
  { n: "01", id: "who-we-are", title: "Who we are" },
  { n: "02", id: "what-we-collect", title: "What we collect" },
  { n: "03", id: "why-we-process", title: "Why we process it" },
  { n: "04", id: "automated-matching", title: "Match scores" },
  { n: "05", id: "who-sees", title: "Who can see it" },
  { n: "06", id: "transfers", title: "Transfers abroad" },
  { n: "07", id: "retention", title: "Retention" },
  { n: "08", id: "security", title: "Security" },
  { n: "09", id: "your-rights", title: "Your rights" },
  { n: "10", id: "cookies", title: "Cookies" },
  { n: "11", id: "breaches", title: "Breach notification" },
  { n: "12", id: "young-students", title: "Young students" },
  { n: "13", id: "changes-complaints", title: "Changes & complaints" },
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
