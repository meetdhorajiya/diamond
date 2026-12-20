"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { productSchema, type ProductInput } from "@/lib/validations";
import type { Category, Product } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ImageUploader } from "@/features/admin/image-uploader";
import { TagInput } from "@/features/admin/tag-input";

interface ProductFormProps {
  categories: Category[];
  /** When present, the form edits this product; otherwise it creates one. */
  product?: Product;
}

const STATUS_OPTIONS: { value: ProductInput["status"]; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "draft", label: "Draft" },
  { value: "archived", label: "Archived" },
];

const FLAGS: { name: "trending" | "bestSeller" | "featured"; label: string }[] = [
  { name: "trending", label: "Trending" },
  { name: "bestSeller", label: "Best seller" },
  { name: "featured", label: "Featured" },
];

export function ProductForm({ categories, product }: ProductFormProps) {
  const router = useRouter();
  const isEdit = Boolean(product);
  const [images, setImages] = React.useState<string[]>(product?.images ?? []);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof productSchema>, unknown, ProductInput>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: product?.name ?? "",
      description: product?.description ?? "",
      price: product?.price ?? 0,
      discountPrice: product?.discountPrice ?? null,
      categoryId: product?.categoryId ?? "",
      sku: product?.sku ?? "",
      stock: product?.stock ?? 0,
      sizes: product?.sizes ?? [],
      colors: product?.colors ?? [],
      fabric: product?.fabric ?? "",
      trending: product?.trending ?? false,
      bestSeller: product?.bestSeller ?? false,
      featured: product?.featured ?? false,
      status: product?.status ?? "active",
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    const payload = { ...values, images };
    const url = isEdit ? `/api/admin/products/${product!.$id}` : "/api/admin/products";
    const method = isEdit ? "PATCH" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        toast.error(data.error ?? "Could not save product. Please try again.");
        return;
      }
      toast.success(isEdit ? "Product updated." : "Product created.");
      router.push("/admin/products");
      router.refresh();
    } catch {
      toast.error("Something went wrong. Please try again.");
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="pf-name">Product name</Label>
                <Input
                  id="pf-name"
                  placeholder="e.g. 1.02ct Round Brilliant Solitaire (D / VVS1)"
                  aria-invalid={errors.name ? true : undefined}
                  {...register("name")}
                />
                {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="pf-description">Description</Label>
                <Textarea
                  id="pf-description"
                  rows={5}
                  placeholder="4Cs specifications, GIA/IGI dossier notes, fluorescence, polish, symmetry"
                  aria-invalid={errors.description ? true : undefined}
                  {...register("description")}
                />
                {errors.description && (
                  <p className="text-sm text-destructive">{errors.description.message}</p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="pf-fabric">Cut &amp; Certification</Label>
                  <Input
                    id="pf-fabric"
                    placeholder="e.g. GIA · Ideal Cut"
                    {...register("fabric")}
                  />
                  {errors.fabric && (
                    <p className="text-sm text-destructive">{errors.fabric.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pf-sku">Vault ID / SKU</Label>
                  <Input id="pf-sku" placeholder="e.g. DM-RND-001" {...register("sku")} />
                  {errors.sku && <p className="text-sm text-destructive">{errors.sku.message}</p>}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="pf-sizes">Carat Weights</Label>
                  <Controller
                    control={control}
                    name="sizes"
                    render={({ field }) => (
                      <TagInput
                        id="pf-sizes"
                        value={field.value ?? []}
                        onChange={field.onChange}
                        placeholder="Type carat weight and press Enter (0.50 ct, 1.00 ct...)"
                      />
                    )}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pf-colors">Color &amp; Clarity Grades</Label>
                  <Controller
                    control={control}
                    name="colors"
                    render={({ field }) => (
                      <TagInput
                        id="pf-colors"
                        value={field.value ?? []}
                        onChange={field.onChange}
                        placeholder="Type grade and press Enter (D - VVS1, E - VVS2...)"
                      />
                    )}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Images</CardTitle>
            </CardHeader>
            <CardContent>
              <ImageUploader value={images} onChange={setImages} />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Pricing &amp; stock</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="pf-price">Price (₹)</Label>
                <Input
                  id="pf-price"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  aria-invalid={errors.price ? true : undefined}
                  {...register("price")}
                />
                {errors.price && <p className="text-sm text-destructive">{errors.price.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="pf-discount">
                  Discount price (₹)
                  <span className="ml-1 font-normal text-muted-foreground">(optional)</span>
                </Label>
                <Input
                  id="pf-discount"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  {...register("discountPrice")}
                />
                {errors.discountPrice && (
                  <p className="text-sm text-destructive">{errors.discountPrice.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="pf-stock">Stock</Label>
                <Input
                  id="pf-stock"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  aria-invalid={errors.stock ? true : undefined}
                  {...register("stock")}
                />
                {errors.stock && <p className="text-sm text-destructive">{errors.stock.message}</p>}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Organisation</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="pf-category">Category</Label>
                <Controller
                  control={control}
                  name="categoryId"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="pf-category" aria-invalid={errors.categoryId ? true : undefined}>
                        <SelectValue placeholder="Select a category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.length === 0 ? (
                          <SelectItem value="__none" disabled>
                            No categories found
                          </SelectItem>
                        ) : (
                          categories.map((c) => (
                            <SelectItem key={c.$id} value={c.$id}>
                              {c.name}
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.categoryId && (
                  <p className="text-sm text-destructive">{errors.categoryId.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="pf-status">Status</Label>
                <Controller
                  control={control}
                  name="status"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="pf-status">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUS_OPTIONS.map((o) => (
                          <SelectItem key={o.value} value={o.value}>
                            {o.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <fieldset className="space-y-3 pt-1">
                <legend className="mb-1 text-sm font-medium text-muted-foreground">
                  Highlights
                </legend>
                {FLAGS.map((flag) => (
                  <Controller
                    key={flag.name}
                    control={control}
                    name={flag.name}
                    render={({ field }) => (
                      <div className="flex items-center gap-3">
                        <Checkbox
                          id={`pf-${flag.name}`}
                          checked={field.value}
                          onCheckedChange={(checked) => field.onChange(checked === true)}
                        />
                        <Label htmlFor={`pf-${flag.name}`} className="cursor-pointer font-normal">
                          {flag.label}
                        </Label>
                      </div>
                    )}
                  />
                ))}
              </fieldset>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={() => router.push("/admin/products")}
          disabled={isSubmitting}
        >
          Cancel
        </Button>
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" aria-hidden="true" />}
          {isEdit ? "Save changes" : "Create product"}
        </Button>
      </div>
    </form>
  );
}
