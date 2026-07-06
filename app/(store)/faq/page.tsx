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
    "Answers to common questions about Tebha — shipping, returns, sizing, payments and order tracking.",
  alternates: { canonical: "/faq" },
  openGraph: {
    title: `FAQ — ${BRAND.name}`,
    description:
      "Answers to common questions about Tebha — shipping, returns, sizing, payments and order tracking.",
    url: `${BRAND.url}/faq`,
    type: "website",
  },
};

type Faq = { question: string; answer: string };

const FAQS: Faq[] = [
  {
    question: "How long will my order take to arrive?",
    answer:
      "Most orders are packed within 1–2 business days and delivered across India in about 4–7 business days. Once your order ships, we will email you a tracking link so you can follow it every step of the way.",
  },
  {
    question: "How much does shipping cost?",
    answer:
      "Shipping charges, if any, are shown clearly at checkout before you pay. There are no hidden fees — the total you see is the total you pay.",
  },
  {
    question: "Can I return or exchange an item?",
    answer:
      "Yes. If something isn't right, you can request a return within 7 days of delivery, as long as the item is unworn, unwashed and has its original tags. Please see our Refund Policy page for the full details and step-by-step instructions.",
  },
  {
    question: "How do I choose the right size?",
    answer:
      "Every product page lists the available sizes. Our cotton-linen pieces are made for a comfortable, relaxed fit. If you are between two sizes, we generally suggest choosing the larger one. Still unsure? Email us and we'll gladly help you pick.",
  },
  {
    question: "What payment methods do you accept?",
    answer:
      "We accept secure online payments — UPI, credit and debit cards, net banking and popular wallets — through our trusted payment partner Razorpay. Your card and bank details are never stored on our website. Please note we do not offer cash on delivery.",
  },
  {
    question: "Is it safe to pay on your website?",
    answer:
      "Yes. All payments are processed securely by Razorpay over an encrypted connection. Tebha never sees or stores your full card number or banking password.",
  },
  {
    question: "How can I track my order?",
    answer:
      "Once you are logged in, open the Orders page from your account to see the current status of every order. We also email you updates — including a tracking link — as your parcel moves from packed to shipped to delivered.",
  },
  {
    question: "How do I contact Tebha for help?",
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
          Everything you need to know about shopping with Tebha.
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
