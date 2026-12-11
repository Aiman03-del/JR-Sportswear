"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "../../../../../components/icons";
import { fetchProducts } from "@/lib/api";
import type { Product } from "@/lib/types";
import ProductForm from "@/components/admin/ProductForm";
import { btnGhost, Card, PageHeader, SkeletonRows } from "@/components/admin/ui";

export default function EditProductPage({ params }: { params: { id: string } }) {
  const id = decodeURIComponent(params.id);
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!/^[a-z0-9-]{1,80}$/i.test(id)) {
      setError("Invalid product id.");
      setLoading(false);
      return;
    }
    fetchProducts(true)
      .then((list) => {
        const found = list.find((p) => p.id === id || p.slug === id);
        if (found) setProduct(found);
        else setError("Product not found. It may have been deleted.");
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load the product."))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <>
      <PageHeader
        title="Edit Product"
        subtitle={product ? `Editing “${product.name}” — changes go live on save.` : "Update the product details below."}
        action={
          <Link href="/admin/products" className={btnGhost}>
            <ArrowLeft size={16} aria-hidden /> Back to products
          </Link>
        }
      />
      {loading ? (
        <Card className="mt-6 overflow-hidden"><SkeletonRows rows={5} /></Card>
      ) : error ? (
        <div role="alert" className="mt-6 max-w-xl rounded-2xl border border-red-200 bg-red-50 px-5 py-6 text-sm font-medium text-accent">
          {error}
          <Link href="/admin/products" className="mt-3 block font-bold text-brand hover:underline">
            Back to products
          </Link>
        </div>
      ) : product ? (
        <ProductForm existing={product} />
      ) : null}
    </>
  );
}
