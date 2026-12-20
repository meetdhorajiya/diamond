import Link from "next/link";
import { Mail } from "lucide-react";
import { BRAND } from "@/lib/constants";
import { InstagramIcon } from "@/components/icons/social";

const SHOP_LINKS = [
  { href: "/shop", label: "Diamond Vault" },
  { href: "/categories", label: "Diamond Shapes" },
  { href: "/shop?sort=popularity", label: "Signature Stones" },
  { href: "/shop?trending=1", label: "Trending Solitaires" },
];

const COMPANY_LINKS = [
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact Us" },
  { href: "/faq", label: "FAQ" },
];

const POLICY_LINKS = [
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms & Conditions" },
  { href: "/refund-policy", label: "Refund Policy" },
  { href: "/shipping-policy", label: "Shipping Policy" },
];

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-border bg-card">
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3">
          <p className="font-serif text-2xl font-semibold text-primary">{BRAND.name}</p>
          <p className="text-base text-muted-foreground">{BRAND.description}</p>
          <div className="flex items-center gap-3 pt-1">
            <a
              href={BRAND.instagram}
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
              className="flex size-11 items-center justify-center rounded-full border border-border hover:bg-muted"
            >
              <InstagramIcon className="size-5" />
            </a>
            <a
              href={`mailto:${BRAND.supportEmail}`}
              aria-label="Email us"
              className="flex size-11 items-center justify-center rounded-full border border-border hover:bg-muted"
            >
              <Mail className="size-5" />
            </a>
          </div>
        </div>

        <FooterColumn title="Shop" links={SHOP_LINKS} />
        <FooterColumn title="Company" links={COMPANY_LINKS} />
        <FooterColumn title="Policies" links={POLICY_LINKS} />
      </div>

      <div className="border-t border-border">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-6 text-center text-sm text-muted-foreground sm:flex-row sm:text-left">
          <p>
            © {year} {BRAND.name} · Developed by{" "}
            <span className="font-medium text-foreground">{BRAND.developer}</span>
          </p>
          <p>Insured vault delivery across India · {BRAND.tagline}</p>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string }[];
}) {
  return (
    <div>
      <h3 className="mb-4 text-base font-semibold">{title}</h3>
      <ul className="space-y-2.5">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="text-base text-muted-foreground transition-colors hover:text-primary"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
