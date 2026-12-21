import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { Ext, LegalPage, Mail, type LegalSection } from "@/components/legal-page";

export const metadata: Metadata = pageMetadata({ title: "Terms of use", description: "The terms for using Chronicle, a free symptom diary. It's not medical advice, and your data is yours.", path: "/terms/" });

const sections: LegalSection[] = [
  {
    heading: "About these terms",
    body: [
      <>
        These terms apply when you use Chronicle at chronicle.adammyoung.com. Chronicle is run by Adam Young (&ldquo;we&rdquo;, &ldquo;us&rdquo;), an individual
        based in the United Kingdom. By using Chronicle you agree to these terms. If you don&apos;t agree, please don&apos;t use it.
      </>,
    ],
  },
  {
    heading: "What Chronicle is",
    body: [
      <>
        Chronicle is a free diary for recording symptoms and related information, with general information about health conditions. It helps you keep records
        and prepare for appointments.
      </>,
    ],
  },
  {
    heading: "Chronicle is not medical advice",
    bullets: [
      "Chronicle doesn't diagnose, treat or give medical advice, and it isn't a medical device.",
      "The condition pages and guides are general information, written in our own words and linked to NHS and NICE sources. They may not cover your situation and may not always be up to date. Always check with a qualified healthcare professional.",
      "Insights and patterns are simple counts and comparisons from what you've entered. They don't show what's causing your symptoms.",
      "Don't start, stop or change any treatment, medicine or diet because of something in Chronicle without talking to a doctor, pharmacist or dietitian.",
      <>
        <strong>In an emergency, call 999.</strong> If you need help fast but it isn&apos;t an emergency, use <Ext href="https://111.nhs.uk/">NHS 111</Ext>.
        Chronicle doesn&apos;t monitor what you enter and can&apos;t alert anyone.
      </>,
    ],
  },
  {
    heading: "Your data",
    body: [
      <>
        Your diary is yours. It&apos;s stored on your device, and we don&apos;t have access to it. The{" "}
        <Link href="/privacy/" className="text-primary underline underline-offset-2">
          privacy policy
        </Link>{" "}
        explains this in full.
      </>,
      <>
        Because your data is only on your devices and in storage you choose, you&apos;re responsible for keeping backups and for remembering any passphrase you
        set. We can&apos;t recover lost, deleted or encrypted data.
      </>,
    ],
  },
  {
    heading: "Using Chronicle",
    body: [<>Please don&apos;t:</>],
    bullets: [
      "use Chronicle for anything unlawful",
      "try to disrupt the site, or get around its security",
      "pass Chronicle off as an official NHS service, or as your own product without following its open-source licence",
    ],
  },
  {
    heading: "Third-party services",
    body: [
      <>
        Some optional features rely on other companies. Google Drive sync uses Google&apos;s services and is covered by Google&apos;s own terms. Links to the NHS,
        NICE, charities and other sites take you to sites we don&apos;t control, and we&apos;re not responsible for their content.
      </>,
    ],
  },
  {
    heading: "Availability and changes",
    body: [
      <>
        Chronicle is a free, independent project. We try to keep it working and accurate, but we can&apos;t promise it will always be available, error-free or
        kept running. We may change, pause or stop it at any time. If we ever plan to shut it down, we&apos;ll try to give notice so you can export your data.
      </>,
    ],
  },
  {
    heading: "Open source",
    body: [
      <>
        Chronicle&apos;s code and written content are available under the MIT Licence on <Ext href="https://github.com/AdamMYoung/chronicle">GitHub</Ext>. That
        licence covers copying and changing the code. These terms cover using this website.
      </>,
    ],
  },
  {
    heading: "Our responsibility to you",
    body: [
      <>
        Chronicle is provided free and &ldquo;as is&rdquo;. As far as the law allows, we aren&apos;t responsible for any loss or harm that comes from using it or
        relying on its content, including lost data or decisions made using it.
      </>,
      <>
        Nothing in these terms limits our responsibility for death or personal injury caused by our negligence, for fraud, or for anything else that can&apos;t be
        limited under the law. Your rights as a consumer under UK law aren&apos;t affected.
      </>,
    ],
  },
  {
    heading: "Changes to these terms",
    body: [<>We may update these terms. We&apos;ll change the date at the top when we do. If you keep using Chronicle after a change, the new terms apply.</>],
  },
  {
    heading: "Law and contact",
    body: [
      <>
        These terms are governed by the law of England and Wales. If you live in Scotland or Northern Ireland, you can also bring a claim in your local courts.
      </>,
      <>Questions? Email <Mail />.</>,
    ],
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of use"
      intro={
        <p>
          <strong>Chronicle is a free diary, not a doctor.</strong> Use it to keep records and prepare for appointments, and always check health decisions with a
          qualified professional. In an emergency, call 999.
        </p>
      }
      sections={sections}
    />
  );
}
