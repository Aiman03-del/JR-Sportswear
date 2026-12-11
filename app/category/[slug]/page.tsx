import type { Metadata } from "next";
import CategoryView from "@/components/CategoryView";
import { CATEGORIES, categoryBySlug } from "@/lib/site";

export const dynamicParams = true;

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const cat = categoryBySlug(params.slug);
  if (!cat) return { title: "Shop by Category | JR Sportswear" };
  return {
    title: `${cat.name} | JR Sportswear`,
    description: `${cat.note}. Shop ${cat.name.toLowerCase()} at JR Sportswear with cash on delivery all over Bangladesh.`,
  };
}

export default function CategoryPage({ params }: { params: { slug: string } }) {
  return <CategoryView slug={params.slug} />;
}
