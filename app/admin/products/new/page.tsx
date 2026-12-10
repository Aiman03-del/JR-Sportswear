import ProductForm from "@/components/admin/ProductForm";
import { PageHeader } from "@/components/admin/ui";

export default function NewProductPage() {
  return (
    <>
      <PageHeader
        title="Add Product"
        subtitle="Upload the photo, set the price — it goes live on the shop immediately."
      />
      <ProductForm />
    </>
  );
}
