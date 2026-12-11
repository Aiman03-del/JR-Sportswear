"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Download, ExternalLink, Layers, Loader2, Package, Pencil, Plus, Search, SearchX, Star, Trash2 } from "../../../components/icons";
import { downloadTextFile, productsToCsv } from "@/lib/bulk";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { taka, type Product } from "@/lib/types";
import { imgSrc, onImgError } from "@/lib/img-fallback";
import { deleteProduct, fetchProducts, fetchProductsPage } from "@/lib/api";
import Pagination from "@/components/admin/Pagination";
import { CategorySelect } from "@/components/admin/category-select";
import {
  btnGhost, btnPrimary, Card, EmptyState, ErrorBanner, iconBtn, inputCls, PageHeader, SkeletonRows,
} from "@/components/admin/ui";
import { useAuth } from "@/lib/auth";
import { IconTip } from "@/components/ui/tooltip";

function StockBadge({ stock }: { stock: number }) {
  if (stock <= 0)
    return <span className="inline-flex whitespace-nowrap rounded-full bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700 ring-1 ring-inset ring-red-200">Out of stock</span>;
  if (stock <= 5)
    return <span className="inline-flex whitespace-nowrap rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800 ring-1 ring-inset ring-amber-200">Low · {stock} left</span>;
  return <span className="inline-flex whitespace-nowrap rounded-full bg-green-50 px-2.5 py-1 text-xs font-bold text-green-800 ring-1 ring-inset ring-green-200">In stock · {stock}</span>;
}

function ProductsInner() {
  const { isAdmin } = useAuth();
  const searchParams = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [category, setCategory] = useState("All");
  const [toDelete, setToDelete] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);

  // Topbar search lands here as /admin/products?q=…
  useEffect(() => {
    const q = searchParams.get("q");
    if (q !== null) { setQuery(q); setPage(1); }
  }, [searchParams]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchProductsPage({ page, pageSize, search: query, category });
      setProducts(res.rows);
      setTotal(res.total);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load products.");
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, query, category]);

  useEffect(() => {
    const t = setTimeout(load, query ? 350 : 0);
    return () => clearTimeout(t);
  }, [load, query]);

  const remove = async () => {
    if (!toDelete || deleting) return;
    setDeleting(true);
    try {
      await deleteProduct(toDelete.id);
      toast.success("Product deleted", { description: toDelete.name });
      setToDelete(null);
      await load();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not delete the product.";
      setError(msg);
      toast.error("Delete failed", { description: msg });
    } finally {
      setDeleting(false);
    }
  };

  const filtered = products; // already searched/filtered/paginated server-side

  const actions = (p: Product) => (
    <span className="flex flex-nowrap items-center gap-1.5">
      <IconTip label="View on storefront">
        <Link
          href={`/product/${p.slug}`}
          aria-label={`View ${p.name} on the storefront`}
          className={`${iconBtn} shrink-0 bg-sand text-ink/60 hover:text-brand`}
        >
          <ExternalLink size={15} aria-hidden />
        </Link>
      </IconTip>
      <IconTip label="Edit product">
        <Link
          href={`/admin/products/${p.id}/edit`}
          aria-label={`Edit ${p.name}`}
          className={`${iconBtn} shrink-0 bg-brand-light text-brand hover:bg-brand hover:text-white`}
        >
          <Pencil size={15} aria-hidden />
        </Link>
      </IconTip>
      {isAdmin && (
        <IconTip label="Delete product">
          <button
            onClick={() => setToDelete(p)}
            aria-label={`Delete ${p.name}`}
            className={`${iconBtn} shrink-0 bg-red-50 text-accent hover:bg-accent hover:text-white`}
          >
            <Trash2 size={15} aria-hidden />
          </button>
        </IconTip>
      )}
    </span>
  );

  return (
    <>
      <PageHeader
        title="Products"
        subtitle="Saved to Supabase — every change appears on the storefront for all visitors."
        action={
          <div className="flex flex-wrap gap-2">
            <button
              onClick={async () => {
                const all = await fetchProducts(true);
                downloadTextFile("jr-sportswear-products.csv", productsToCsv(all));
                toast.success("CSV exported", { description: `${all.length} products` });
              }}
              disabled={!total}
              className={`${btnGhost} disabled:opacity-50`}
            >
              <Download size={16} aria-hidden /> Export CSV
            </button>
            <Link href="/admin/products/bulk" className={btnGhost}>
              <Layers size={16} aria-hidden /> Bulk Add
            </Link>
            <Link href="/admin/products/new" className={btnPrimary}>
              <Plus size={17} aria-hidden /> Add Product
            </Link>
          </div>
        }
      />
      {error && <ErrorBanner message={error} />}

      <Card className="mt-6 overflow-hidden">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-black/[0.06] px-5 py-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/35" aria-hidden />
            <input
              value={query}
              onChange={(e) => { setQuery(e.target.value); setPage(1); }}
              type="search"
              placeholder="Search by name, team or slug…"
              aria-label="Search products"
              className={`${inputCls} pl-10`}
            />
          </div>
          <CategorySelect
            includeAll
            value={category}
            onValueChange={(v) => { setCategory(v); setPage(1); }}
            ariaLabel="Filter by category"
            className="sm:w-52"
          />
          <p className="shrink-0 text-sm font-semibold text-ink/50" aria-live="polite">
            {loading ? "Loading…" : `${total} products`}
          </p>
        </div>

        {loading ? (
          <SkeletonRows />
        ) : total === 0 && !query && category === "All" ? (
          <EmptyState
            icon={<Package size={28} aria-hidden />}
            title="No products yet"
            text="Add your first jersey — upload its photo, set the price, and it goes live on the shop right away."
            actionHref="/admin/products/new"
            actionLabel="Add Product"
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<SearchX size={28} aria-hidden />}
            title="Nothing matches"
            text="No product matches that search or category. Try a different name or clear the filter."
          />
        ) : (
          <>
            {/* Table on md+ */}
            <div className="scrollbar-theme hidden overflow-x-auto md:block">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-black/[0.06] bg-sand/70 text-[11px] uppercase tracking-wider text-ink/45">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-bold">Product</th>
                    <th scope="col" className="px-5 py-3 font-bold">Category</th>
                    <th scope="col" className="px-5 py-3 text-right font-bold">Price</th>
                    <th scope="col" className="px-5 py-3 font-bold">Stock</th>
                    <th scope="col" className="px-5 py-3 text-right font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p) => (
                    <tr key={p.id} className="border-b border-black/[0.04] transition last:border-0 hover:bg-sand/50">
                      <td className="px-5 py-3">
                        <span className="flex items-center gap-3.5">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={imgSrc(p.image)} onError={onImgError} alt="" className="h-12 w-12 shrink-0 rounded-xl border border-black/[0.06] bg-sand object-cover" />
                          <span className="min-w-0">
                            <Link href={`/product/${p.slug}`} className="flex items-center gap-1.5 font-semibold hover:text-brand">
                              <span className="line-clamp-1">{p.name}</span>
                              {p.isActive === false && (
                                <span className="inline-flex shrink-0 items-center rounded-full bg-ink/5 px-2 py-0.5 text-[11px] font-bold text-ink/55 ring-1 ring-inset ring-ink/15">
                                  Hidden
                                </span>
                              )}
                              {p.featured && (
                                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700 ring-1 ring-inset ring-amber-200">
                                  <Star size={11} aria-hidden /> Featured
                                </span>
                              )}
                            </Link>
                            <span className="block truncate text-xs text-ink/45">
                              {p.team ? `${p.team} · ` : ""}/product/{p.slug}
                            </span>
                          </span>
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-ink/70">{p.category}</td>
                      <td className="whitespace-nowrap px-5 py-3 text-right">
                        <span className="font-bold">{taka(p.price)}</span>
                        {p.oldPrice ? (
                          <span className="block text-xs text-ink/40 line-through">{taka(p.oldPrice)}</span>
                        ) : null}
                      </td>
                      <td className="px-5 py-3"><StockBadge stock={p.stock} /></td>
                      <td className="px-5 py-3"><span className="flex justify-end">{actions(p)}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Cards on phones */}
            <ul className="divide-y divide-black/[0.05] md:hidden">
              {filtered.map((p) => (
                <li key={p.id} className="px-5 py-4">
                  <div className="flex items-start gap-3.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={imgSrc(p.image)} onError={onImgError} alt="" className="h-16 w-16 shrink-0 rounded-xl border border-black/[0.06] bg-sand object-cover" />
                    <div className="min-w-0 flex-1">
                      <Link href={`/product/${p.slug}`} className="line-clamp-2 font-semibold leading-snug hover:text-brand">
                        {p.name}
                      </Link>
                      <p className="mt-0.5 truncate text-xs text-ink/45">
                        {p.category}{p.team ? ` · ${p.team}` : ""}
                      </p>
                      <p className="mt-1.5 flex flex-wrap items-center gap-2">
                        <span className="font-display font-extrabold text-brand">{taka(p.price)}</span>
                        {p.oldPrice ? <span className="text-xs text-ink/40 line-through">{taka(p.oldPrice)}</span> : null}
                        <StockBadge stock={p.stock} />
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex justify-end">{actions(p)}</div>
                </li>
              ))}
            </ul>
          </>
        )}
        <Pagination
          page={page}
          pageSize={pageSize}
          total={total}
          label="products"
          onPageChange={setPage}
          onPageSizeChange={(n) => { setPageSize(n); setPage(1); }}
        />
      </Card>

      <AlertDialog open={toDelete !== null} onOpenChange={(open) => { if (!open && !deleting) setToDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this product?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete ? <>“{toDelete.name}” will be permanently removed from the shop. This cannot be undone.</> : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={(e) => { e.preventDefault(); remove(); }}
            >
              {deleting ? <><Loader2 size={16} className="animate-spin" aria-hidden /> Deleting…</> : "Delete product"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export default function AdminProductsPage() {
  return (
    <Suspense fallback={<SkeletonRows />}>
      <ProductsInner />
    </Suspense>
  );
}
