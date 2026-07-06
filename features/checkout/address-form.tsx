"use client";

import * as React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { addressSchema, type AddressInput } from "@/lib/validations";
import { INDIAN_STATES } from "@/lib/data/india-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface AddressFormProps {
  /** Pre-fill with an existing saved address. */
  defaultValues?: Partial<AddressInput>;
  onSubmit: (data: AddressInput) => void | Promise<void>;
  submitLabel?: string;
  /** Extra content rendered next to the submit button (e.g. a total). */
  footer?: React.ReactNode;
}

interface FieldConfig {
  name: keyof AddressInput;
  label: string;
  placeholder: string;
  type?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  autoComplete?: string;
  maxLength?: number;
  optional?: boolean;
  /** Span full width on the 2-col grid. */
  full?: boolean;
}

const FIELDS: FieldConfig[] = [
  { name: "fullName", label: "Full name", placeholder: "Your full name", autoComplete: "name", full: true },
  { name: "house", label: "House / Flat / Building", placeholder: "e.g. 12-B, Rose Apartments", autoComplete: "address-line1", full: true },
  { name: "area", label: "Area / Street / Colony", placeholder: "e.g. MG Road, Green Park", autoComplete: "address-line2", full: true },
  { name: "landmark", label: "Landmark", placeholder: "Near… (optional)", autoComplete: "off", optional: true, full: true },
  { name: "pincode", label: "Pincode", placeholder: "6-digit pincode", inputMode: "numeric", autoComplete: "postal-code", maxLength: 6 },
  { name: "city", label: "City", placeholder: "City", autoComplete: "address-level2" },
];

export function AddressForm({
  defaultValues,
  onSubmit,
  submitLabel = "Save address",
  footer,
}: AddressFormProps) {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AddressInput>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      fullName: "",
      house: "",
      area: "",
      landmark: "",
      pincode: "",
      city: "",
      state: "",
      ...defaultValues,
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {FIELDS.map((field) => {
          const error = errors[field.name];
          return (
            <div key={field.name} className={`space-y-2 ${field.full ? "sm:col-span-2" : ""}`}>
              <Label htmlFor={`addr-${field.name}`}>
                {field.label}
                {field.optional && (
                  <span className="ml-1 font-normal text-muted-foreground">(optional)</span>
                )}
              </Label>
              <Input
                id={`addr-${field.name}`}
                type={field.type ?? "text"}
                inputMode={field.inputMode}
                autoComplete={field.autoComplete}
                maxLength={field.maxLength}
                placeholder={field.placeholder}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `addr-${field.name}-error` : undefined}
                {...register(field.name)}
              />
              {error?.message && (
                <p id={`addr-${field.name}-error`} className="text-sm text-destructive">
                  {error.message}
                </p>
              )}
            </div>
          );
        })}

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="addr-state">State</Label>
          <Controller
            control={control}
            name="state"
            render={({ field, fieldState }) => (
              <>
                <Select value={field.value || undefined} onValueChange={field.onChange}>
                  <SelectTrigger
                    id="addr-state"
                    aria-invalid={fieldState.error ? true : undefined}
                    aria-describedby={fieldState.error ? "addr-state-error" : undefined}
                  >
                    <SelectValue placeholder="Select a state" />
                  </SelectTrigger>
                  <SelectContent>
                    {INDIAN_STATES.map((state) => (
                      <SelectItem key={state} value={state}>
                        {state}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldState.error?.message && (
                  <p id="addr-state-error" className="text-sm text-destructive">
                    {fieldState.error.message}
                  </p>
                )}
              </>
            )}
          />
        </div>
      </div>

      <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
        {footer}
        <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" />}
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
