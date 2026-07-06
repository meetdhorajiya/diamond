"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Loader2,
  MapPin,
  CreditCard,
  ShieldCheck,
  ArrowLeft,
  CheckCircle2,
  Smartphone,
  Lock,
  FlaskConical,
} from "lucide-react";
import { useSession } from "@/features/auth/session-context";
import { useAuthModal } from "@/features/auth/auth-modal-context";
import { useCart, lineKey } from "@/features/cart/cart-store";
import { AddressForm } from "@/features/checkout/address-form";
import { getMyAddress, saveMyAddress } from "@/features/account/customer-data";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { formatINR } from "@/lib/utils";
import type { AddressInput } from "@/lib/validations";
import type { CartItem } from "@/types";

type Step = "address" | "payment";

interface OrderResponse {
  ok: boolean;
  orderId: string;
  orderNo: string;
  error?: string;
}

/**
 * DUMMY payment presets (no real gateway). The checkout renders a realistic
 * card/UPI form pre-filled with these test values so the flow looks and feels
 * like a real payment — but tapping "Pay" simply places the order; nothing is
 * ever charged. Overridable via the NEXT_PUBLIC_PAYMENT_* env vars (inlined
 * into the client bundle at build), with safe test-card fallbacks.
 */
const PAYMENT = {
  cardNumber: process.env.NEXT_PUBLIC_PAYMENT_CARD_NUMBER || "4242 4242 4242 4242",
  cardExpiry: process.env.NEXT_PUBLIC_PAYMENT_CARD_EXPIRY || "12 / 34",
  cardCvv: process.env.NEXT_PUBLIC_PAYMENT_CARD_CVV || "123",
  cardName: process.env.NEXT_PUBLIC_PAYMENT_CARD_NAME || "DEV TESTER",
  upiId: process.env.NEXT_PUBLIC_PAYMENT_UPI_ID || "devtest@upi",
};

/** Group a card number into 4-digit blocks, capped at 16 digits. */
function formatCardNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(.{4})/g, "$1 ").trim();
}

/** A stylised credit-card preview that mirrors the entered details. */
function CardPreview({ number, name, expiry }: { number: string; name: string; expiry: string }) {
  return (
    <div className="relative aspect-[1.586/1] w-full max-w-sm overflow-hidden rounded-2xl bg-gradient-to-br from-primary via-primary to-secondary p-5 text-primary-foreground shadow-lg">
      <div className="absolute -right-8 -top-8 size-32 rounded-full bg-white/10" aria-hidden />
      <div className="absolute -bottom-10 -left-6 size-28 rounded-full bg-white/5" aria-hidden />
      <div className="flex items-center justify-between">
        <div className="h-8 w-11 rounded-md bg-gold/80" aria-hidden />
        <span className="text-sm font-semibold italic tracking-wide opacity-90">VISA</span>
      </div>
      <p className="mt-6 font-mono text-lg tracking-[0.2em] tabular-nums sm:text-xl">
        {number || "•••• •••• •••• ••••"}
      </p>
      <div className="mt-5 flex items-end justify-between">
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-wider opacity-70">Card holder</p>
          <p className="truncate text-sm font-medium uppercase">{name || "YOUR NAME"}</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] uppercase tracking-wider opacity-70">Expires</p>
          <p className="font-mono text-sm tabular-nums">{expiry || "MM / YY"}</p>
        </div>
      </div>
    </div>
  );
}

function StepBadge({ active, done, index, label }: { active: boolean; done: boolean; index: number; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span
        className={`flex size-8 items-center justify-center rounded-full text-sm font-semibold ${
          done
            ? "bg-success text-success-foreground"
            : active
              ? "bg-primary text-primary-foreground"
              : "bg-muted text-muted-foreground"
        }`}
        aria-hidden
      >
        {done ? <CheckCircle2 className="size-5" /> : index}
      </span>
      <span
        className={`text-base font-medium ${active || done ? "text-foreground" : "text-muted-foreground"}`}
      >
        {label}
      </span>
    </div>
  );
}

function SummaryLine({ item }: { item: CartItem }) {
  return (
    <div className="flex gap-3 py-3">
      <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-muted">
        <Image src={item.image ?? "/placeholder.svg"} alt={item.name} fill sizes="64px" className="object-cover" />
        <span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
          {item.qty}
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-sm font-medium leading-snug">{item.name}</p>
        {(item.size || item.color) && (
          <p className="text-xs text-muted-foreground">
            {[item.size, item.color].filter(Boolean).join(" · ")}
          </p>
        )}
        <p className="mt-1 text-xs text-muted-foreground tabular-nums">
          Qty: {item.qty} × {formatINR(item.price)}
        </p>
      </div>
      <p className="shrink-0 text-sm font-medium tabular-nums">{formatINR(item.price * item.qty)}</p>
    </div>
  );
}

function useHasMounted(): boolean {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  return mounted;
}

export default function CheckoutPage() {
  const mounted = useHasMounted();
  const router = useRouter();
  const { user, loading: sessionLoading } = useSession();
  const { openLogin } = useAuthModal();

  const items = useCart((s) => s.items);
  const subtotal = useCart((s) => s.subtotal);
  const clear = useCart((s) => s.clear);

  const [step, setStep] = React.useState<Step>("address");
  const [address, setAddress] = React.useState<AddressInput | null>(null);
  const [loadingAddress, setLoadingAddress] = React.useState(true);
  const [paying, setPaying] = React.useState(false);

  // Dummy payment form — pre-filled with test values so the flow looks real.
  const [method, setMethod] = React.useState<"card" | "upi">("card");
  const [cardNumber, setCardNumber] = React.useState(PAYMENT.cardNumber);
  const [cardName, setCardName] = React.useState(PAYMENT.cardName);
  const [cardExpiry, setCardExpiry] = React.useState(PAYMENT.cardExpiry);
  const [cardCvv, setCardCvv] = React.useState(PAYMENT.cardCvv);
  const [upiId, setUpiId] = React.useState(PAYMENT.upiId);

  // Require login: prompt once the session has resolved.
  React.useEffect(() => {
    if (mounted && !sessionLoading && !user) {
      openLogin();
    }
  }, [mounted, sessionLoading, user, openLogin]);

  // Load any existing saved address for this user.
  React.useEffect(() => {
    let active = true;
    if (!user) {
      setLoadingAddress(false);
      return;
    }
    setLoadingAddress(true);
    getMyAddress(user.id)
      .then((saved) => {
        if (!active) return;
        if (saved) {
          setAddress({
            fullName: saved.fullName,
            house: saved.house,
            area: saved.area,
            landmark: saved.landmark ?? "",
            pincode: saved.pincode,
            city: saved.city,
            state: saved.state,
          });
        }
      })
      .catch(() => {
        /* no saved address yet — fine */
      })
      .finally(() => {
        if (active) setLoadingAddress(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const handleAddressSubmit = React.useCallback(
    async (data: AddressInput) => {
      if (!user) {
        openLogin();
        return;
      }
      try {
        await saveMyAddress(user.id, data);
        setAddress(data);
        setStep("payment");
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch {
        toast.error("Could not save your address. Please try again.");
      }
    },
    [user, openLogin],
  );

  const handlePay = React.useCallback(async () => {
    if (!user || !address || items.length === 0) return;
    setPaying(true);
    try {
      const orderRes = await fetch("/api/checkout/order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items: items.map((i) => ({
            productId: i.productId,
            size: i.size,
            color: i.color,
            qty: i.qty,
          })),
          address,
        }),
      });

      if (orderRes.status === 503) {
        toast.error("Ordering isn't available right now. Please try again later.");
        setPaying(false);
        return;
      }

      const order = (await orderRes.json().catch(() => ({}))) as Partial<OrderResponse>;

      if (!orderRes.ok || !order.ok) {
        toast.error(order.error ?? "Could not place your order. Please try again.");
        setPaying(false);
        return;
      }

      clear();
      router.push(`/checkout/success?order=${encodeURIComponent(order.orderNo ?? "")}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not place your order.";
      toast.error(message);
      setPaying(false);
    }
  }, [user, address, items, clear, router]);

  // ---- Render states --------------------------------------------------------
  if (!mounted || sessionLoading) {
    return (
      <div className="container-page py-10">
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container-page flex flex-col items-center py-16 text-center md:py-24">
        <div className="mb-6 flex size-20 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <ShieldCheck className="size-10" />
        </div>
        <h1 className="text-2xl font-semibold md:text-3xl">Please log in to checkout</h1>
        <p className="mt-2 max-w-md text-base text-muted-foreground">
          Sign in with your email to place your order securely.
        </p>
        <Button size="lg" className="mt-6" onClick={openLogin}>
          Log in to continue
        </Button>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container-page flex flex-col items-center py-16 text-center md:py-24">
        <h1 className="text-2xl font-semibold md:text-3xl">Your bag is empty</h1>
        <p className="mt-2 max-w-md text-base text-muted-foreground">
          Add something you love before checking out.
        </p>
        <Button asChild size="lg" className="mt-6">
          <Link href="/shop">Start Shopping</Link>
        </Button>
      </div>
    );
  }

  const amount = subtotal();

  return (
    <div className="container-page py-8 md:py-10">
      <div className="mb-8 flex items-center gap-4">
        <Button asChild variant="ghost" size="icon" aria-label="Back to cart">
          <Link href="/cart">
            <ArrowLeft className="size-5" />
          </Link>
        </Button>
        <h1 className="text-2xl font-semibold md:text-3xl">Checkout</h1>
      </div>

      {/* Steps */}
      <div className="mb-8 flex items-center gap-4">
        <StepBadge index={1} label="Address" active={step === "address"} done={step === "payment"} />
        <div className="h-px flex-1 bg-border" aria-hidden />
        <StepBadge index={2} label="Payment" active={step === "payment"} done={false} />
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0">
          {step === "address" ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <MapPin className="size-5 text-primary" /> Delivery Address
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loadingAddress ? (
                  <div className="space-y-4">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <Skeleton key={i} className="h-12 w-full rounded-lg" />
                    ))}
                  </div>
                ) : (
                  <AddressForm
                    key={address ? "saved" : "new"}
                    defaultValues={address ?? undefined}
                    onSubmit={handleAddressSubmit}
                    submitLabel="Save & continue to payment"
                  />
                )}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <CreditCard className="size-5 text-primary" /> Payment
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {address && (
                  <div className="rounded-lg border border-border bg-muted/40 p-4">
                    <div className="mb-1 flex items-center justify-between">
                      <p className="text-sm font-semibold text-muted-foreground">Delivering to</p>
                      <button
                        type="button"
                        onClick={() => setStep("address")}
                        className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                      >
                        Change
                      </button>
                    </div>
                    <p className="text-base font-medium">{address.fullName}</p>
                    <p className="text-base text-muted-foreground">
                      {address.house}, {address.area}
                      {address.landmark ? `, ${address.landmark}` : ""}
                    </p>
                    <p className="text-base text-muted-foreground">
                      {address.city}, {address.state} — {address.pincode}
                    </p>
                  </div>
                )}

                <div className="flex items-start gap-3 rounded-lg border border-gold/40 bg-gold/10 p-4">
                  <FlaskConical className="mt-0.5 size-6 shrink-0 text-gold" />
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      Dummy payment for dev-testing
                    </p>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      This is a simulated gateway. The fields are pre-filled with test details,
                      so no real card is charged and no money moves.
                    </p>
                  </div>
                </div>

                <Tabs value={method} onValueChange={(v) => setMethod(v as "card" | "upi")}>
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="card" className="gap-2">
                      <CreditCard className="size-4" /> Card
                    </TabsTrigger>
                    <TabsTrigger value="upi" className="gap-2">
                      <Smartphone className="size-4" /> UPI
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="card" className="space-y-5">
                    <CardPreview number={cardNumber} name={cardName} expiry={cardExpiry} />

                    <div className="space-y-2">
                      <Label htmlFor="card-number">Card number</Label>
                      <Input
                        id="card-number"
                        inputMode="numeric"
                        autoComplete="cc-number"
                        placeholder="1234 5678 9012 3456"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                        className="font-mono tracking-wider tabular-nums"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="card-name">Name on card</Label>
                      <Input
                        id="card-name"
                        autoComplete="cc-name"
                        placeholder="Full name"
                        value={cardName}
                        onChange={(e) => setCardName(e.target.value)}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <Label htmlFor="card-expiry">Expiry</Label>
                        <Input
                          id="card-expiry"
                          inputMode="numeric"
                          autoComplete="cc-exp"
                          placeholder="MM / YY"
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value)}
                          className="font-mono tabular-nums"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="card-cvv">CVV</Label>
                        <Input
                          id="card-cvv"
                          inputMode="numeric"
                          autoComplete="cc-csc"
                          maxLength={4}
                          placeholder="•••"
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, "").slice(0, 4))}
                          className="font-mono tabular-nums"
                        />
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="upi" className="space-y-5">
                    <div className="space-y-2">
                      <Label htmlFor="upi-id">UPI ID</Label>
                      <Input
                        id="upi-id"
                        autoComplete="off"
                        placeholder="yourname@bank"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                      />
                      <p className="text-xs text-muted-foreground">
                        You’ll be asked to approve the request in your UPI app.
                      </p>
                    </div>
                  </TabsContent>
                </Tabs>

                <Button
                  type="button"
                  size="lg"
                  className="w-full"
                  onClick={handlePay}
                  disabled={paying}
                >
                  {paying ? (
                    <>
                      <Loader2 className="animate-spin" /> Processing payment…
                    </>
                  ) : (
                    <>
                      <Lock className="size-5" /> Pay {formatINR(amount)}
                    </>
                  )}
                </Button>

                <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                  <ShieldCheck className="size-3.5" /> Secured with 256-bit encryption · Dummy
                  payment for dev-testing
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Order summary */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">Order Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="divide-y divide-border">
                {items.map((item) => (
                  <SummaryLine key={lineKey(item)} item={item} />
                ))}
              </div>
              <Separator className="my-4" />
              <div className="space-y-2">
                <div className="flex items-center justify-between text-base">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-medium tabular-nums">{formatINR(amount)}</span>
                </div>
                <div className="flex items-center justify-between text-base">
                  <span className="text-muted-foreground">Shipping</span>
                  <span className="font-medium text-success">Free</span>
                </div>
              </div>
              <Separator className="my-4" />
              <div className="flex items-center justify-between">
                <span className="text-lg font-semibold">Total</span>
                <span className="text-xl font-semibold tabular-nums">{formatINR(amount)}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
