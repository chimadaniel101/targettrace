import { CONTACT_EMAIL, LegalPage, List, Section } from "@/components/LegalPage";

export const metadata = { title: "Privacy policy | TargetTrace", description: "What personal information TargetTrace collects, why, and who can see it." };

export default function Privacy() {
  return (
    <LegalPage
      title="Privacy policy"
      intro="This page explains what personal information TargetTrace collects when you use this website, what we do with it, who we share it with and what choices you have."
    >
      <Section n={1} title="Who we are">
        <p>
          TargetTrace runs this website, which helps customers in California find construction workers and helps workers register and show their qualifications. If you have a question about your information, write to <a className="text-brand-text underline underline-offset-4" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> or use the chat on the site.
        </p>
      </Section>

      <Section n={2} title="What we collect">
        <p><span className="font-medium text-fg">If you register as a worker:</span></p>
        <List
          items={[
            "Your name, email address, phone number and password. We store your password in scrambled form, so we cannot read it.",
            "Your trade, city, years of experience, starting price and a short description of your work.",
            "For a Business plan: your business name and business license or entity number.",
            "Documents you upload as qualifications, such as certificates, licences, ID or photos of past work.",
          ]}
        />
        <p><span className="font-medium text-fg">If you create a customer account:</span></p>
        <List
          items={[
            "Your name, email address and password. We store your password in scrambled form, so we cannot read it.",
            "The messages you send to workers and the messages they send to you.",
          ]}
        />
        <p><span className="font-medium text-fg">If you use the chat or leave a request:</span></p>
        <List
          items={[
            "The messages you type, and the details you give us, such as what you need, your city, your name and your phone number.",
          ]}
        />
        <p><span className="font-medium text-fg">Automatically:</span></p>
        <List
          items={[
            "A sign-in cookie if you have an account, and a small note in your browser that remembers your chat and your light or dark setting. We do not use advertising or tracking cookies.",
            "Basic technical records, such as your IP address and the pages requested, which our hosting provider keeps to run and protect the site.",
          ]}
        />
      </Section>

      <Section n={3} title="How we use it">
        <List
          items={[
            "To create and run your account, and to send you emails such as an email confirmation or a password reset link.",
            "To review a worker's qualifications and decide whether the profile can be listed as verified.",
            "To show verified workers to customers searching by trade and city.",
            "To answer questions in the chat, and to let our team follow up on a request.",
            "To deliver messages between customers and workers, and to email you a short notice (never the message itself) when you have a new one.",
            "To keep the site secure, for example by limiting repeated sign-in attempts.",
            "To meet our legal obligations.",
          ]}
        />
      </Section>

      <Section n={4} title="Who can see your information">
        <List
          items={[
            "Customers searching the site see a verified worker's name or business name, trade, city, years of experience and starting price. They do not see your documents.",
            "Your uploaded documents can only be opened by you and by TargetTrace staff reviewing your account. They are never public.",
            "A customer and a worker who message each other can read that conversation, and the other person sees the name on the account. Neither sees the other's email address or password.",
            "Our staff can see account details, chat messages, requests and the messages between customers and workers so they can run the service, keep people safe and help you.",
          ]}
        />
      </Section>

      <Section n={5} title="Companies that help us run the site">
        <p>We use other companies to provide parts of the service. They handle information only to do that job:</p>
        <List
          items={[
            "Vercel hosts the website.",
            "Neon stores our database, including account details and uploaded documents. The database is located in Frankfurt, Germany.",
            "Brevo sends our emails.",
            "Groq provides an AI service. When our built-in chat assistant cannot work out what a customer is asking for, the text of that message may be sent to Groq to identify the request. We do not send phone numbers or documents to it.",
          ]}
        />
        <p>Some of these companies are outside California and some are outside the United States (our database, for example, is in Germany), so your information may be processed in other places. We do not sell your personal information, and we do not share it for advertising.</p>
      </Section>

      <Section n={6} title="How long we keep it">
        <p>
          We keep your account information while your account exists. Chat messages and requests are kept so we can follow up and handle disputes. If you want your account or information deleted, contact us and we will do it unless the law requires us to keep something.
        </p>
      </Section>

      <Section n={7} title="Your choices">
        <p>You can ask us to show you the information we hold about you, correct it, or delete it, and you can object to how we use it. If you live in California, you may have specific rights under California privacy law, including the right to know what personal information we collect, to have it corrected or deleted, and not to be treated differently for using these rights. Contact us using the details above. If you are not satisfied with our answer, you can contact the California Privacy Protection Agency or the California Attorney General.</p>
        <p>Signed-in workers can also add or review their documents from their account page.</p>
      </Section>

      <Section n={8} title="Security">
        <p>
          Passwords are stored in scrambled form, sign-in uses secure cookies, and staff areas are protected. No website can promise perfect security, so please use a strong password and keep it private.
        </p>
      </Section>

      <Section n={9} title="Children">
        <p>This site is for adults. It is not meant for anyone under 18.</p>
      </Section>

      <Section n={10} title="Changes to this policy">
        <p>If we change this policy we will update the date at the top. If the change is important we will tell registered workers by email.</p>
      </Section>
    </LegalPage>
  );
}
