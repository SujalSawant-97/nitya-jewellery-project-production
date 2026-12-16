//* zod input validations
import * as z from "zod";

export const LoginInputSchema = z.object({
  email: z.email(),
  password: z.string().min(8),
});

export const ShopSettingsInputSchema = z.object({
  shopName: z.string().trim(),
  inquiryPhone: z
    .string()
    .length(10)
    .regex(/^\d{10}$/),
  whatsappNumber: z
    .string()
    .length(10)
    .regex(/^\d{10}$/),
  shopTiming: z.string().trim(),
  shopLat: z.coerce.number().min(-90).max(90),
  shopLng: z.coerce.number().min(-180).max(180),
  maxRentalRadiusKm: z.coerce.number().min(1).max(25).transform(String),
  shopPincode: z
    .string()
    .length(6)
    .regex(/^\d{6}&/),
  puneShippingFee: z.coerce.number().nonnegative(),
  outsidePuneShippingFee: z.coerce.number().nonnegative(),
  shopUpiId: z.string().trim(),
  upiPayeeName: z.string().trim(),
  fallbackStaticUpiQrR2Key: z.string().trim().nullable().optional(),
  ordersPaused: z.coerce.boolean(),
});

// (point)each time we submit form with prefilled data - so no need partial update for this form
// export const ShopSettingsUpdateSchema = ShopSettingsInputSchema.partial();

// resetpassword
export const ResetPasswordInputSchema = z
  .object({
    staffUserId: z.coerce.number().int().positive(),
    newPassword: z.string().min(8),
    confirmPassword: z.string().min(8),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    error: "Password does not match",
    path: ["confirmPassword"],
  });
