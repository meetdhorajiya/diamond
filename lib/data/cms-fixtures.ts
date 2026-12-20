import type { CmsPage } from "@/types";
import { BRAND } from "@/lib/constants";

const now = "2024-01-01T00:00:00.000Z";
const base = { $createdAt: now, $updatedAt: now };

/** Default CMS content, editable from the admin CMS module. */
export const cmsFixtures: Record<string, CmsPage> = {
  about: {
    $id: "cms-about",
    ...base,
    key: "about",
    title: "About Demo",
    content: `Demo was founded with a singular commitment: making GIA and IGI certified loose natural diamonds transparent, accessible, and effortless to acquire.

Every diamond in our vault is ethically sourced, conflict-free, and independently graded across the 4Cs (Carat, Cut, Color, and Clarity) so you know the exact provenance and optical performance of every stone.

Whether you are commissioning a bespoke engagement solitaire or building a fine collection, Demo delivers verified brilliance directly from our vault to your hands.`,
  },
  contact: {
    $id: "cms-contact",
    ...base,
    key: "contact",
    title: "Contact Us",
    content: `Our gemological team is here to assist you.

Email: ${BRAND.supportEmail}
Instagram: @demo_diamonds

Concierge specialists respond within 24 hours, Monday to Saturday.`,
  },
  privacy: {
    $id: "cms-privacy",
    ...base,
    key: "privacy",
    title: "Privacy Policy",
    content: `Your privacy matters to us. We collect only the information needed to process your diamond acquisitions, verify insured delivery, and issue ownership documentation.

We never sell your data. Payment information is handled securely and is never stored on our servers.

You may request deletion of your account and data at any time by contacting ${BRAND.supportEmail}.`,
  },
  terms: {
    $id: "cms-terms",
    ...base,
    key: "terms",
    title: "Terms & Conditions",
    content: `By using demo.in you agree to these terms.

All prices are in Indian Rupees (INR) and inclusive of applicable taxes. Diamond availability is subject to prior vault reservation.

Orders are confirmed only after successful payment verification. Please review our Refund and Shipping policies for full details.`,
  },
  refund: {
    $id: "cms-refund",
    ...base,
    key: "refund",
    title: "Refund Policy",
    content: `We accept returns within 7 days of delivery for unmounted loose diamonds in original condition with the intact security seal and original GIA/IGI laboratory dossier.

To initiate a return, contact ${BRAND.supportEmail} with your order number. Once our gemologists inspect and verify the stone and certificate, refunds are processed to your original payment method within 5-7 business days.`,
  },
  shipping: {
    $id: "cms-shipping",
    ...base,
    key: "shipping",
    title: "Shipping Policy",
    content: `We provide fully insured vault-to-door delivery across India. Orders are dispatched within 1-2 business days in tamper-evident packaging.

Delivery typically takes 3-5 business days depending on your city, with signature-required handover and real-time tracking updates.

Insured shipping is complimentary on all prepaid diamond orders.`,
  },
};
