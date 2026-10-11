import Link from "next/link";
import { CONTACT_EMAIL, LegalPage, List, Section } from "@/components/LegalPage";

export const metadata = { title: "Terms and conditions | TargetTrace", description: "The rules for using TargetTrace as a customer or a worker." };

export default function Terms() {
  return (
    <LegalPage
      title="Terms and conditions"
      intro="These terms apply when you use the TargetTrace website, whether you are a customer looking for a worker or a worker listing your services. By using the site you agree to them."
    >
      <Section n={1} title="What TargetTrace is">
        <p>
          TargetTrace is a website that helps customers find construction workers and helps workers present their qualifications. We are not the employer, agent or contractor of any worker, and we do not carry out building work ourselves. Any work is agreed and carried out between the customer and the worker.
        </p>
      </Section>

      <Section n={2} title="Accounts">
        <List
          items={[
            "You must be at least 18 and give accurate information.",
            "You are responsible for your password and for what happens on your account. Tell us if you think someone else has used it.",
            "You may only upload documents that are genuine and that you have the right to share.",
          ]}
        />
      </Section>

      <Section n={3} title="Verification">
        <p>
          A &quot;verified&quot; label means our team reviewed the documents a worker submitted and found them acceptable at the time. It is not a guarantee of the quality, safety, licensing or reliability of any worker or their work. Customers should check a worker&apos;s credentials and references themselves before hiring. We may remove the verified label, or the profile, if we find a problem.
        </p>
      </Section>

      <Section n={4} title="Work, prices and payment between customers and workers">
        <List
          items={[
            "The scope of work, the price and how it is paid are agreed directly between the customer and the worker.",
            "Prices shown on the site, such as a starting price, are the worker's own and are not a quote or an offer from us.",
            "We are not responsible for disputes between a customer and a worker, but we will try to help if you contact us.",
          ]}
        />
      </Section>

      <Section n={5} title="Worker plans and fees">
        <p>
          Workers can register on the Free, Professional or Business plan. Prices for paid plans have not been set yet. If a charge applies to your plan, we will tell you the amount before you are charged, and the terms of that charge will be shown at that time.
        </p>
      </Section>

      <Section n={6} title="What you must not do">
        <List
          items={[
            "Give false information or upload fake or altered documents.",
            "Pretend to be another person or business.",
            "Use the site to harass, threaten or cheat anyone.",
            "Try to break into the site, overload it, or collect other people's information from it.",
            "Use the site for anything unlawful.",
          ]}
        />
      </Section>

      <Section n={7} title="Our right to suspend or remove">
        <p>
          We may refuse a registration, remove a listing, or suspend or close an account if these terms are broken, if information turns out to be false, or if we reasonably think it is needed to protect other people or the site.
        </p>
      </Section>

      <Section n={8} title="Chat assistant">
        <p>
          The chat can answer common questions and find workers for you. It is an automated assistant, and a member of our team can take over a conversation. Its answers are for information only and are not professional or legal advice.
        </p>
      </Section>

      <Section n={9} title="Availability and liability">
        <p>
          We try to keep the site working, but we do not promise it will always be available or free of errors. To the extent the law allows, we are not responsible for losses that come from work done by a worker, from a customer and worker failing to agree, or from the site being unavailable. Nothing in these terms limits any right you have under California or other applicable law that cannot be limited.
        </p>
      </Section>

      <Section n={10} title="Your information">
        <p>
          How we handle personal information is explained in our <Link className="text-brand-text underline underline-offset-4" href="/privacy">privacy policy</Link>.
        </p>
      </Section>

      <Section n={11} title="Changes and governing law">
        <p>
          We may change these terms and will update the date at the top when we do. Continuing to use the site after a change means you accept it. These terms are governed by the laws of the State of California, United States.
        </p>
      </Section>

      <Section n={12} title="Contact">
        <p>
          Questions about these terms: <a className="text-brand-text underline underline-offset-4" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </Section>
    </LegalPage>
  );
}
