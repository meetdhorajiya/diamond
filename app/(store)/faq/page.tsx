import type { Metadata } from "next";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { BRAND } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description:
    "Answers to common questions about Demo: GIA & IGI certification, insured vault delivery, returns, payments, and order tracking.",
  alternates: { canonical: "/faq" },
  openGraph: {
    title: `FAQ - ${BRAND.name}`,
    description:
      "Answers to common questions about Demo: GIA & IGI certification, insured vault delivery, returns, payments, and order tracking.",
    url: `${BRAND.url}/faq`,
    type: "website",
  },
};

type Faq = { question: string; answer: string };

const FAQS: Faq[] = [
  {
    question: "How long will my insured delivery take to arrive?",
    answer:
      "Certified diamonds are dispatched from our vault within 1-2 business days via insured courier and delivered across India in 3-5 business days with a tracking link.",
  },
  {
    question: "How much does insured shipping cost?",
    answer:
      "Complimentary insured vault shipping is included on all loose diamond orders across India. Any applicable charges are shown clearly at checkout before payment.",
  },
  {
    question: "Can I return or exchange a diamond?",
    answer:
      "Yes. You may request a return within 7 days of delivery provided the diamond is unmounted, in original condition, and accompanied by its original GIA or IGI dossier and security seal.",
  },
  {
    question: "How do I choose the right carat and clarity grade?",
    answer:
      "Each product page lists available carat weights, color/clarity grades (such as D-VVS1, E-VVS2, F-VS1), and cut certification. Reach out to our gemologists for tailored guidance.",
  },
  {
    question: "What payment methods do you accept?",
    answer:
      "You can pay by UPI or credit and debit card. The payment details are shown on the checkout screen. Please note we do not offer cash on delivery.",
  },
  {
    question: "Is it safe to pay on your website?",
    answer:
      "Yes. We only ask for the payment details needed to complete your order and never store your full card number or banking password.",
  },
  {
    question: "How can I track my order?",
    answer:
      "Once you are logged in, open the Orders page from your account to see the current status of every order. We also email you updates, including a tracking link, as your parcel moves from packed to shipped to delivered.",
  },
  {
    question: "How do I contact Demo for help?",
    answer: `We're always happy to help. Email us at ${BRAND.supportEmail} or message us on Instagram, and our team will respond as soon as we can.`,
  },
];

export default function FaqPage() {
  return (
    <div className="container-page py-10 md:py-14">
      <header className="mb-8">
        <h1 className="text-3xl font-semibold md:text-4xl">
          Frequently Asked Questions
        </h1>
        <p className="mt-2 text-lg text-muted-foreground">
          Everything you need to know about acquiring certified diamonds with Demo.
        </p>
      </header>

      <section aria-label="Frequently asked questions" className="max-w-3xl">
        <Accordion type="single" collapsible className="w-full">
          {FAQS.map((faq, i) => (
            <AccordionItem key={i} value={`faq-${i}`}>
              <AccordionTrigger className="text-lg md:text-xl">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent>
                <p className="text-lg leading-relaxed">{faq.answer}</p>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>
    </div>
  );
}
