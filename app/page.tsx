"use client";
import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight, BadgeCheck, Banknote, CheckCircle2, ChevronDown, ClipboardList,
  PackageCheck, PhoneCall, RotateCcw, ShieldCheck, Truck,
} from "../components/icons";
import { useShop } from "@/lib/store";
import { faqs } from "@/lib/data";
import ProductCard from "@/components/ProductCard";
import { ProductGridSkeleton } from "@/components/storefront/ProductGridSkeleton";
import { AnimatePresence, Reveal, fadeUp, motion, stagger } from "@/components/motion";

import { useCategories } from "@/lib/use-categories";
import { toast } from "sonner";
import { FaqAnswer } from "@/components/storefront/DeliveryInfo";

function SectionHead({ eyebrow, title, note }: { eyebrow: string; title: string; note?: string }) {
  return (
    <Reveal>
      <p className="break-words text-xs font-extrabold uppercase tracking-[0.22em] text-accent">{eyebrow}</p>
      <h2 className="sport-heading mt-2 break-words text-[1.65rem] leading-tight sm:text-4xl">{title}</h2>
      {note && <p className="mt-3 max-w-xl break-words text-sm leading-relaxed text-ink/60">{note}</p>}
    </Reveal>
  );
}


function Featured() {
  const { products, productsLoading } = useShop();
  const featured = products.filter((p) => p.featured);
  const list = (featured.length > 0 ? featured : products).slice(0, 4);
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:py-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHead eyebrow="The Collection" title="Featured Jerseys"
          note="Player-version quality · prices in BDT, cash on delivery." />
        <Reveal delay={0.1}>
          <Link href="/shop" className="inline-flex min-w-0 max-w-full flex-wrap items-center justify-center break-words text-center leading-snug gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark">
            Shop All <ArrowRight size={16} className="shrink-0" />
          </Link>
        </Reveal>
      </div>
      {productsLoading ? (
        <ProductGridSkeleton count={4} />
      ) : list.length === 0 ? (
        <Reveal className="mx-auto my-10 max-w-lg rounded-3xl border border-dashed border-black/15 bg-white px-4 py-14 text-center shadow-card sm:px-6">
          <p className="font-display text-xl font-extrabold">No products yet</p>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-ink/60">
            New jerseys are coming soon. Browse the shop or contact us to be first to know.
          </p>
          <Link href="/shop" className="mt-6 inline-flex min-w-0 max-w-full flex-wrap items-center justify-center break-words text-center leading-snug gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-dark sm:px-6">
            Go to Shop <ArrowRight size={16} className="shrink-0" />
          </Link>
        </Reveal>
      ) : (
        <div className="mt-10 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 xl:grid-cols-4">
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
  const catCards = useCategories();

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
        <div className="speed-lines pointer-events-none absolute inset-0 opacity-60" aria-hidden />
        <div className="pointer-events-none absolute -right-10 top-0 h-full w-40 -skew-x-12 bg-gradient-to-b from-cyan/25 via-pink/20 to-gold/25 blur-sm" aria-hidden />
        <div className="relative mx-auto w-full min-w-0 max-w-7xl px-5 py-16 sm:px-6 sm:py-24 lg:px-8 lg:py-28">
          <motion.div variants={stagger} initial="hidden" animate="show" className="min-w-0 max-w-2xl">
            <motion.span variants={fadeUp} className="inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 break-words rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-[11px] font-extrabold uppercase leading-relaxed tracking-[0.14em] backdrop-blur sm:tracking-[0.18em]">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold" /> 2026-27 Season Collection
            </motion.span>
            <motion.h1 variants={fadeUp} className="sport-heading mt-5 break-words text-[clamp(2rem,9.5vw,2.6rem)] leading-[1.05] sm:text-6xl sm:leading-[1.02]">
              Wear Your Team.<br />
              <span className="text-gold">Own Every Matchday.</span>
            </motion.h1>
            <motion.p variants={fadeUp} className="mt-5 max-w-lg break-words text-base leading-relaxed text-white/85 sm:text-lg">
              Premium player-version jerseys of the clubs and national teams you love — honest prices,
              cash on delivery, delivered anywhere in Bangladesh.
            </motion.p>
            <motion.div variants={fadeUp} className="mt-8 flex flex-wrap gap-3">
              <motion.a href="/shop" whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                className="slash inline-flex min-w-0 max-w-full flex-wrap items-center justify-center break-words text-center leading-snug gap-2 bg-accent px-5 py-3.5 pr-7 text-sm font-bold uppercase italic shadow-lift transition-colors hover:bg-accent-dark sm:px-8 sm:pr-10 sm:text-base">
                Shop the Collection <ArrowRight size={18} className="shrink-0" />
              </motion.a>
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} className="min-w-0 max-w-full">
                <Link href="/category/national-team"
                  className="inline-flex min-w-0 max-w-full flex-wrap items-center justify-center break-words text-center leading-snug rounded-xl border border-white/40 bg-white/5 px-5 py-3.5 text-sm font-bold backdrop-blur transition hover:bg-white/15 sm:px-7 sm:text-base">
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
          className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-8 px-4 py-10 sm:py-12 lg:grid-cols-4">
          {TRUST.map(({ icon: Icon, title, note }) => (
            <motion.div key={title} variants={fadeUp} className="flex min-w-0 items-start gap-3">
              <span className="shrink-0 rounded-xl bg-brand-light p-2.5 text-brand"><Icon size={21} /></span>
              <span className="min-w-0 break-words">
                <span className="block text-sm font-bold sm:text-[15px]">{title}</span>
                <span className="mt-0.5 block text-xs text-ink/55 sm:text-sm">{note}</span>
              </span>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* ---------- Categories ---------- */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:pt-20">
        <SectionHead eyebrow="Find Your Kit" title="Shop by Category" />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
          {catCards.map((c, i) => {
            return (
              <Reveal key={c.name} delay={i * 0.1}>
                <Link href={`/category/${c.slug}`}
                  className="group relative block overflow-hidden rounded-2xl shadow-card transition-shadow duration-300 hover:shadow-lift">
                  {(
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.image} alt={c.name} loading="lazy"
                      className="aspect-[4/3] w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.06]" />
                  )}
                  <span className="absolute inset-0 bg-gradient-to-t from-brand-dark/90 via-brand-dark/20 to-transparent" />
                  <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 text-white">
                    <span className="min-w-0 break-words">
                      <span className="block break-words font-display text-xl font-extrabold leading-tight">{c.name}</span>
                      <span className="mt-0.5 block break-words text-xs text-white/75">{c.note}</span>
                    </span>
                    <span className="shrink-0 rounded-full bg-white/15 p-2 backdrop-blur transition-all duration-300 group-hover:translate-x-1 group-hover:bg-accent">
                      <ArrowRight size={17} />
                    </span>
                  </span>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </section>

      <Featured />

      {/* ---------- Why us + How to order ---------- */}
      <section className="bg-brand text-white">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:py-20 lg:grid-cols-2 lg:gap-16">
          <div>
            <Reveal>
              <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-gold">Why JR Sportswear</p>
              <h2 className="sport-heading mt-2 break-words text-[1.65rem] leading-tight sm:text-4xl">A small collection,<br />done properly.</h2>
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
              <h2 className="mt-1.5 break-words font-display text-[1.65rem] font-extrabold leading-tight tracking-tight sm:text-3xl">Three easy steps</h2>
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

      {/* ---------- Custom Jersey CTA ---------- */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:py-20">
        <Reveal className="speed-lines relative overflow-hidden rounded-3xl bg-brand-dark px-6 py-12 text-white sm:px-12 sm:py-16">
          <div className="relative flex flex-wrap items-center gap-8">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="JR Sportswear" className="h-24 w-24 object-contain" />
            <div className="min-w-0 flex-1 sm:min-w-[240px]">
              <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-cyan">Custom Jersey</p>
              <h2 className="sport-heading mt-1 break-words text-[1.65rem] leading-tight sm:text-4xl">Make a Jersey <span className="text-gold">With Your Name</span></h2>
              <p className="mt-2 max-w-xl text-white/80">Your name, your number, your team logo — design it your way with a live preview and order in minutes.</p>
            </div>
            <Link href="/custom-jersey" className="slash inline-flex min-w-0 max-w-full flex-wrap items-center justify-center break-words text-center leading-snug gap-2 bg-accent px-5 py-3.5 pr-7 text-sm font-bold uppercase italic shadow-lift transition hover:bg-accent-dark sm:px-8 sm:pr-10 sm:text-base">
              Design Your Jersey <ArrowRight size={18} className="shrink-0" />
            </Link>
          </div>
        </Reveal>
      </section>

      {/* ---------- FAQ ---------- */}
      <section className="mx-auto max-w-3xl px-4 pb-16 sm:pb-20">
        <div className="text-center">
          <SectionHead eyebrow="Good to Know" title="Frequently Asked Questions" />
        </div>
        <div className="mt-10 space-y-3">
          {faqs.slice(0, 3).map((f, i) => {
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
                      <p className="px-5 pb-5 text-sm leading-relaxed text-ink/70"><FaqAnswer q={f.q} a={f.a} /></p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Reveal>
            );
          })}
        </div>
        <Reveal className="mt-7 text-center">
          <Link href="/faq" className="inline-flex min-w-0 max-w-full flex-wrap items-center justify-center break-words text-center leading-snug gap-2 rounded-xl border border-black/15 bg-white px-5 py-2.5 text-sm font-bold transition hover:border-brand hover:text-brand">
            All Questions <ArrowRight size={16} className="shrink-0" />
          </Link>
        </Reveal>
      </section>

      {/* ---------- Newsletter ---------- */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:pb-20">
        <Reveal className="relative overflow-hidden rounded-3xl bg-brand-dark px-6 py-14 text-center text-white sm:py-16">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/hero.jpg" alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover opacity-25" />
          <div className="relative">
            <h2 className="break-words font-display text-[1.65rem] font-extrabold leading-tight tracking-tight sm:text-3xl">Get New Drop Alerts</h2>
            <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-white/80">
              New season kits, retro restocks and fan offers — straight to your inbox. No spam, ever.
            </p>
            {subscribed ? (
              <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                className="mt-7 flex items-center justify-center gap-2 font-bold text-gold">
                <CheckCircle2 /> Thanks! You are on the list.
              </motion.p>
            ) : (
              <form className="mx-auto mt-7 flex w-full min-w-0 max-w-md overflow-hidden rounded-xl bg-white p-1.5 shadow-lift"
                onSubmit={(e) => { e.preventDefault(); setSubscribed(true); toast.success("Subscribed!", { description: "New drop alerts will land in your inbox." }); }}>
                <input required type="email" placeholder="Your email address"
                  className="w-full min-w-0 flex-1 px-3 text-sm text-ink outline-none sm:px-3.5" />
                <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }}
                  className="min-w-0 shrink-0 break-words rounded-lg bg-accent px-3.5 py-2.5 text-sm font-bold leading-snug transition-colors hover:bg-accent-dark sm:px-5 sm:text-base">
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
