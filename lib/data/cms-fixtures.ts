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
    title: "About Tebha",
    content: `Tebha was founded in 2023 with a simple belief — that everyday clothing should feel as good as it looks.

We work with natural cotton-linen fabrics that breathe with you through India's seasons. Every piece is designed for comfort, longevity, and understated elegance, and made by skilled hands with care.

From our family to yours, thank you for being part of the Tebha story.`,
  },
  contact: {
    $id: "cms-contact",
    ...base,
    key: "contact",
    title: "Contact Us",
    content: `We'd love to hear from you.

Email: ${BRAND.supportEmail}
Instagram: @tebha_2023

Our support team responds within 24-48 hours, Monday to Saturday.`,
  },
  privacy: {
    $id: "cms-privacy",
    ...base,
    key: "privacy",
    title: "Privacy Policy",
    content: `Your privacy matters to us. We collect only the information needed to process your orders — your name, mobile number, and delivery address.

We never sell your data. Payment information is handled securely by Razorpay and is never stored on our servers.

You may request deletion of your account and data at any time by contacting ${BRAND.supportEmail}.`,
  },
  terms: {
    $id: "cms-terms",
    ...base,
    key: "terms",
    title: "Terms & Conditions",
    content: `By using tebha.in you agree to these terms.

All prices are in Indian Rupees and inclusive of applicable taxes. We reserve the right to update prices and availability without notice.

Orders are confirmed only after successful payment. Please review our Refund and Shipping policies for details.`,
  },
  refund: {
    $id: "cms-refund",
    ...base,
    key: "refund",
    title: "Refund Policy",
    content: `We accept returns within 7 days of delivery for unused items in original condition with tags intact.

To initiate a return, contact ${BRAND.supportEmail} with your order number. Once we receive and inspect the item, refunds are processed to your original payment method within 5-7 business days.

Sale items and innerwear are not eligible for return.`,
  },
  shipping: {
    $id: "cms-shipping",
    ...base,
    key: "shipping",
    title: "Shipping Policy",
    content: `We ship across India. Orders are dispatched within 2-3 business days.

Delivery typically takes 4-7 business days depending on your location. You'll receive tracking updates as your order moves through Pending, Confirmed, Packed, Shipped, and Delivered.

Shipping is free on all prepaid orders.`,
  },
};
