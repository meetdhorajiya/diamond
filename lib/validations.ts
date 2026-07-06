import { z } from "zod";
import { ORDER_STATUSES } from "@/lib/constants";

/** Indian 10-digit mobile (optionally +91 prefixed) — used for delivery contact. */
export const mobileSchema = z
  .string()
  .trim()
  .regex(/^(\+91)?[6-9]\d{9}$/, "Enter a valid 10-digit mobile number");

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address");

export const otpSchema = z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code");

/** Customer email-OTP login. */
export const requestOtpSchema = z.object({ email: emailSchema });
export const verifyOtpSchema = z.object({ email: emailSchema, code: otpSchema });

export const addressSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your full name").max(80),
  mobile: mobileSchema,
  house: z.string().trim().min(1, "House / flat is required").max(120),
  area: z.string().trim().min(1, "Area is required").max(160),
  landmark: z.string().trim().max(120).optional().or(z.literal("")),
  pincode: z.string().trim().regex(/^\d{6}$/, "Enter a valid 6-digit pincode"),
  city: z.string().trim().min(1, "City is required").max(80),
  state: z.string().trim().min(1, "State is required").max(80),
});
export type AddressInput = z.infer<typeof addressSchema>;

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1, "Please select a rating").max(5),
  title: z.string().trim().max(120).optional().or(z.literal("")),
  body: z.string().trim().min(4, "Please write a short review").max(1000),
});
export type ReviewInput = z.infer<typeof reviewSchema>;

export const productSchema = z.object({
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().min(10).max(4000),
  price: z.coerce.number().positive("Price must be greater than 0"),
  discountPrice: z.coerce.number().nonnegative().optional().nullable(),
  categoryId: z.string().min(1, "Select a category"),
  sku: z.string().trim().min(1).max(64),
  stock: z.coerce.number().int().nonnegative(),
  sizes: z.array(z.string()).default([]),
  colors: z.array(z.string()).default([]),
  fabric: z.string().trim().max(120).default(""),
  trending: z.boolean().default(false),
  bestSeller: z.boolean().default(false),
  featured: z.boolean().default(false),
  status: z.enum(["active", "draft", "archived"]).default("active"),
});
export type ProductInput = z.infer<typeof productSchema>;

export const adminLoginSchema = z.object({
  email: emailSchema,
  password: z.string().min(6, "Password must be at least 6 characters"),
});
export type AdminLoginInput = z.infer<typeof adminLoginSchema>;

export const orderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
});

/** Payload the client sends to create a Razorpay order before checkout. */
export const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        size: z.string().optional(),
        color: z.string().optional(),
        qty: z.number().int().positive().max(20),
      }),
    )
    .min(1, "Cart is empty"),
  address: addressSchema,
});
export type CreateOrderInput = z.infer<typeof createOrderSchema>;

/** Payload Razorpay returns to the verify endpoint. */
export const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
  appwriteOrderId: z.string().min(1),
});
export type VerifyPaymentInput = z.infer<typeof verifyPaymentSchema>;

export const newsletterSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
});
