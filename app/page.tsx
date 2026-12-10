"use client";
import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight, BadgeCheck, Banknote, CheckCircle2, ChevronDown, ClipboardList,
  PackageCheck, PackageOpen, PhoneCall, RotateCcw, Search, ShieldCheck, Truck,
} from "lucide-react";
import { useShop } from "@/lib/store";
import { faqs } from "@/lib/data";
import ProductCard from "@/components/ProductCard";
import { AnimatePresence, Reveal, fadeUp, motion, stagger } from "@/components/motion";

const CATS = ["All", "Club Jerseys", "National Team", "Retro"] as const;

function SectionHead({ eyebrow, title, note }: { eyebrow: string; title: string; note?: string }) {
  return (
    <Reveal>
      <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-accent">{eyebrow}</p>
      <h2 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h2>
      {note && <p className="mt-2 max-w-xl text-sm text-ink/60">{note}</p>}
    </Reveal>
  );
}

function Shop() {
  const { products, productsLoading, productsError, wishlist } = useShop();
  const params = useSearchParams();
  const urlCat = params.get("cat");
  const urlQ = params.get("q") ?? "";
  const onlyWishlist = params.get("wishlist") === "1";
  const [cat, setCat] = useState<string>("All");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("featured");

  const effectiveCat = cat !== "All" ? cat : urlCat && (CATS as readonly string[]).includes(urlCat) ? urlCat : "All";
  const effectiveQ = (q || urlQ).toLowerCase();

  const list = useMemo(() => {
    let items = products.filter((p) =>
      (effectiveCat === "All" || p.category === effectiveCat) &&
      (!onlyWishlist || wishlist.includes(p.id)) &&
      (p.name + " " + p.team + " " + p.category).toLowerCase().includes(effectiveQ)
    );
    if (sort === "price-low") items = [...items].sort((a, b) => a.price - b.price);
    if (sort === "price-high") items = [...items].sort((a, b) => b.price - a.price);
    if (sort === "newest") items = [...items].sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
    return items;
  }, [products, effectiveCat, effectiveQ, sort, onlyWishlist, wishlist]);

  return (
    <section id="shop" className="mx-auto max-w-7xl scroll-mt-36 px-4 py-14 sm:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHead
          eyebrow="The Collection"
          title={onlyWishlist ? "My Wishlist" : "Shop Jerseys"}
          note={products.length === 0 ? "Player-version quality · prices in BDT, cash on delivery." : `${list.length} premium kit${list.length !== 1 ? "s" : ""} · player-version quality · prices in BDT, cash on delivery.`}
        />
        <Reveal delay={0.1} className="flex flex-wrap gap-2">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search team or jersey…"
              className="rounded-full border border-black/10 bg-white py-2.5 pl-9 pr-4 text-sm shadow-card outline-none transition focus:border-brand" />
          </div>
          <select value={sort} onChange={(e) => setSort(e.target.value)}
            className="rounded-full border border-black/10 bg-white px-4 py-2.5 text-sm font-medium shadow-card outline-none transition focus:border-brand">
            <option value="featured">Sort: Featured</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="newest">Newest First</option>
          </select>
        </Reveal>
      </div>
      <Reveal delay={0.05} className="mt-6 flex flex-wrap gap-2">
        {CATS.map((c) => (
          <motion.button key={c} whileTap={{ scale: 0.95 }} onClick={() => setCat(c)}
            className={`rounded-full px-5 py-2.5 text-sm font-bold transition-colors duration-300 ${effectiveCat === c ? "bg-brand text-white shadow" : "border border-black/10 bg-white hover:border-brand hover:text-brand"}`}>
            {c}
          </motion.button>
        ))}
      </Reveal>
      {productsLoading ? (
        <div className="grid grid-cols-2 gap-4 py-4 sm:gap-5 md:grid-cols-3 xl:grid-cols-4" aria-label="Loading products">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="animate-pulse overflow-hidden rounded-2xl border border-black/[0.06] bg-white">
              <div className="aspect-square bg-black/[0.06]" />
              <div className="space-y-2.5 p-4">
                <div className="h-3 w-1/3 rounded bg-black/[0.08]" />
                <div className="h-4 w-5/6 rounded bg-black/[0.08]" />
                <div className="h-9 rounded-xl bg-black/[0.08]" />
              </div>
            </div>
          ))}
        </div>
      ) : productsError ? (
        <p className="mx-auto my-10 max-w-lg rounded-2xl bg-red-50 px-6 py-8 text-center text-sm font-medium text-accent">
          Products could not be loaded right now. Please refresh the page in a moment.
        </p>
      ) : list.length === 0 ? (
        <Reveal className="mx-auto my-10 max-w-lg rounded-3xl border border-dashed border-black/15 bg-white px-6 py-14 text-center shadow-card">
          <PackageOpen size={44} className="mx-auto text-brand/50" />
          <p className="mt-4 font-display text-xl font-extrabold">
            {products.length === 0 ? "No products yet" : onlyWishlist ? "Your wishlist is empty" : "No jerseys found"}
          </p>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-ink/60">
            {products.length === 0
              ? "New jerseys are coming soon. Join the drop alerts below and be first to know when the collection goes live."
              : onlyWishlist
                ? "Tap the heart on any jersey to save it here for later."
                : "Try another search or category."}
          </p>
          {products.length === 0 && (
            <a href="#newsletter" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-dark">
              Get Drop Alerts <ArrowRight size={16} />
            </a>
          )}
        </Reveal>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
          {list.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
        </div>
      )}
    </section>
  );
}

const TRUST = [
  { icon: Truck, title: "Nationwide Delivery", note: "2–4 working days, all 64 districts" },
  { icon: Banknote, title: "Cash on Delivery", note: "Pay when your jersey arrives" },
  { icon: ShieldCheck, title: "Checked Before Dispatch", note: "Every kit inspected by hand" },
  { icon: RotateCcw, title: "7-Day Size Exchange", note: "Wrong size? We swap it" },
];

export default function Home() {
  const [subscribed, setSubscribed] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const catCards = [
    { name: "Club Jerseys", note: "Your favourite club kits", image: "/images/real-madrid-home.jpg" },
    { name: "National Team", note: "Country colours, matchday pride", image: "/images/bangladesh-home.jpg" },
    { name: "Retro", note: "Timeless classics for collectors", image: "/images/ac-milan-retro.jpg" },
  ];

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden bg-brand-dark text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <motion.img
          src="/images/hero.jpg"
          alt="Stack of premium football jerseys"
          initial={{ scale: 1.08, opacity: 0.55 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 h-full w-full object-cover object-[72%_center]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-dark via-brand-dark/92 to-brand-dark/60 lg:via-brand-dark/88 lg:to-brand-dark/10" />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:py-24 lg:py-28">
          <motion.div variants={stagger} initial="hidden" animate="show" className="max-w-2xl">
            <motion.span variants={fadeUp} className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.18em] backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-gold" /> 2026-27 Season Collection
            </motion.span>
            <motion.h1 variants={fadeUp} className="mt-5 font-display text-[2.6rem] font-black leading-[1.04] tracking-tight sm:text-6xl">
              Wear Your Team.<br />
              <span className="text-gold">Own Every Matchday.</span>
            </motion.h1>
            <motion.p variants={fadeUp} className="mt-5 max-w-lg text-base leading-relaxed text-white/85 sm:text-lg">
              Premium player-version jerseys of the clubs and national teams you love — honest prices,
              cash on delivery, delivered anywhere in Bangladesh.
            </motion.p>
            <motion.div variants={fadeUp} className="mt-8 flex flex-wrap gap-3">
              <motion.a href="#shop" whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                className="inline-flex items-center gap-2 rounded-xl bg-accent px-7 py-3.5 font-bold shadow-lift transition-colors hover:bg-accent-dark">
                Shop the Collection <ArrowRight size={18} />
              </motion.a>
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Link href="/?cat=National%20Team#shop"
                  className="inline-flex rounded-xl border border-white/40 bg-white/5 px-7 py-3.5 font-bold backdrop-blur transition hover:bg-white/15">
                  National Team Kits
                </Link>
              </motion.div>
            </motion.div>
            <motion.div variants={fadeUp} className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm">
              <span className="flex items-center gap-1.5 text-white/85"><Truck size={16} className="text-gold" /> 2–4 day delivery</span>
              <span className="flex items-center gap-1.5 text-white/85"><Banknote size={16} className="text-gold" /> Cash on delivery</span>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ---------- Trust bar ---------- */}
      <section className="border-b border-black/[0.06] bg-white">
        <motion.div variants={stagger} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-40px" }}
          className="mx-auto grid max-w-7xl grid-cols-2 gap-x-4 gap-y-6 px-4 py-8 lg:grid-cols-4">
          {TRUST.map(({ icon: Icon, title, note }) => (
            <motion.div key={title} variants={fadeUp} className="flex items-start gap-3">
              <span className="rounded-xl bg-brand-light p-2.5 text-brand"><Icon size={21} /></span>
              <span>
                <span className="block text-sm font-bold sm:text-[15px]">{title}</span>
                <span className="mt-0.5 block text-xs text-ink/55 sm:text-sm">{note}</span>
              </span>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* ---------- Categories ---------- */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:pt-16">
        <SectionHead eyebrow="Find Your Kit" title="Shop by Category" />
        <div className="mt-8 grid gap-4 sm:grid-cols-3 sm:gap-5">
          {catCards.map((c, i) => {
            return (
              <Reveal key={c.name} delay={i * 0.1}>
                <Link href={`/?cat=${encodeURIComponent(c.name)}#shop`}
                  className="group relative block overflow-hidden rounded-2xl shadow-card transition-shadow duration-300 hover:shadow-lift">
                  {(
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.image} alt={c.name} loading="lazy"
                      className="aspect-[4/3] w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.06]" />
                  )}
                  <span className="absolute inset-0 bg-gradient-to-t from-brand-dark/90 via-brand-dark/20 to-transparent" />
                  <span className="absolute inset-x-0 bottom-0 flex items-end justify-between p-5 text-white">
                    <span>
                      <span className="block font-display text-xl font-extrabold">{c.name}</span>
                      <span className="mt-0.5 block text-xs text-white/75">{c.note}</span>
                    </span>
                    <span className="rounded-full bg-white/15 p-2 backdrop-blur transition-all duration-300 group-hover:translate-x-1 group-hover:bg-accent">
                      <ArrowRight size={17} />
                    </span>
                  </span>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </section>

      <Suspense fallback={<p className="py-16 text-center text-ink/50">Loading shop…</p>}>
        <Shop />
      </Suspense>

      {/* ---------- Why us + How to order ---------- */}
      <section className="bg-brand text-white">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 lg:grid-cols-2">
          <div>
            <Reveal>
              <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-gold">Why JR Sportswear</p>
              <h2 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">A small collection,<br />done properly.</h2>
              <p className="mt-4 max-w-md leading-relaxed text-white/80">
                We don&apos;t list hundreds of random kits. We stock a short, curated line of the jerseys
                Bangladeshi fans actually wear — player-version fabric, clean stitching, true colours,
                and every piece checked before it leaves.
              </p>
            </Reveal>
            <div className="mt-8 space-y-4">
              {[
                "Breathable, sweat-wicking player-version fabric",
                "Slim athletic fit in M, L, XL and XXL",
                "Honest BDT pricing — no fake discounts, ever",
              ].map((t, i) => (
                <Reveal key={t} delay={i * 0.08} className="flex items-center gap-3 text-[15px] font-medium">
                  <BadgeCheck size={20} className="shrink-0 text-gold" /> {t}
                </Reveal>
              ))}
            </div>
          </div>
          <div>
            <Reveal>
              <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-gold">How to Order</p>
              <h2 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight">Three easy steps</h2>
            </Reveal>
            <div className="mt-8 space-y-4">
              {[
                { icon: ClipboardList, title: "1. Place your order", note: "Choose your jersey and size, check out with name, mobile and address. No advance needed." },
                { icon: PhoneCall, title: "2. We call to confirm", note: "A quick confirmation call, then your kit is packed and dispatched the same day." },
                { icon: PackageCheck, title: "3. Pay at your door", note: "Cash on delivery (or bKash). Check your jersey, then pay — simple as that." },
              ].map(({ icon: Icon, title, note }, i) => (
                <Reveal key={title} delay={i * 0.1}
                  className="flex gap-4 rounded-2xl border border-white/12 bg-white/[0.06] p-5 backdrop-blur transition-colors duration-300 hover:bg-white/[0.1]">
                  <span className="h-fit rounded-xl bg-accent p-2.5"><Icon size={20} /></span>
                  <span>
                    <span className="block font-display font-extrabold">{title}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-white/75">{note}</span>
                  </span>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section className="mx-auto max-w-3xl px-4 pb-14 sm:pb-16">
        <div className="text-center">
          <SectionHead eyebrow="Good to Know" title="Frequently Asked Questions" />
        </div>
        <div className="mt-8 space-y-3">
          {faqs.map((f, i) => {
            const open = openFaq === i;
            return (
              <Reveal key={f.q} delay={i * 0.05} className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-card">
                <button onClick={() => setOpenFaq(open ? null : i)} aria-expanded={open}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-bold transition-colors hover:text-brand">
                  {f.q}
                  <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.3 }} className="shrink-0 text-brand">
                    <ChevronDown size={19} />
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {open && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
                      <p className="px-5 pb-5 text-sm leading-relaxed text-ink/70">{f.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* ---------- Newsletter ---------- */}
      <section id="newsletter" className="mx-auto max-w-7xl scroll-mt-36 px-4 pb-4">
        <Reveal className="relative overflow-hidden rounded-3xl bg-brand-dark px-6 py-12 text-center text-white sm:py-14">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/hero.jpg" alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover opacity-25" />
          <div className="relative">
            <h2 className="font-display text-3xl font-extrabold tracking-tight">Get New Drop Alerts</h2>
            <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-white/80">
              New season kits, retro restocks and fan offers — straight to your inbox. No spam, ever.
            </p>
            {subscribed ? (
              <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                className="mt-7 flex items-center justify-center gap-2 font-bold text-gold">
                <CheckCircle2 /> Thanks! You are on the list.
              </motion.p>
            ) : (
              <form className="mx-auto mt-7 flex max-w-md overflow-hidden rounded-xl bg-white p-1.5 shadow-lift"
                onSubmit={(e) => { e.preventDefault(); setSubscribed(true); }}>
                <input required type="email" placeholder="Your email address"
                  className="w-full px-3.5 text-sm text-ink outline-none" />
                <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }}
                  className="shrink-0 rounded-lg bg-accent px-5 py-2.5 font-bold transition-colors hover:bg-accent-dark">
                  Subscribe
                </motion.button>
              </form>
            )}
          </div>
        </Reveal>
      </section>
    </>
  );
}
