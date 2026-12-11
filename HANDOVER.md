# JR Sportswear — ক্লায়েন্ট হ্যান্ডওভার / সেটআপ গাইড

এই সাইটটা আরেকজনকে (ক্লায়েন্টকে) দেওয়ার সময় এই গাইড অনুসরণ করুন।

**সবচেয়ে গুরুত্বপূর্ণ নিয়ম:** ক্লায়েন্টের সাইট চলবে **ক্লায়েন্টের নিজের অ্যাকাউন্টে** —
তার নিজের Supabase, নিজের ImageKit, নিজের Vercel। আপনার (সিয়ামের) Supabase /
ImageKit-এর ফ্রি কোটা ক্লায়েন্টের সাইটে ব্যবহার হবে না। আপনার নিজের কপি আপনার
কাছেই থাকবে, নিজের মতো সাজানোর জন্য। সব অ্যাকাউন্টই ফ্রি প্ল্যানে চলবে, টাকা লাগবে না।

---

## ১. ক্লায়েন্টের কাছ থেকে যা যা নিতে হবে (চেকলিস্ট)

ক্লায়েন্টকে বলুন নিচের অ্যাকাউন্টগুলো **তার নিজের ইমেইল দিয়ে** খুলতে (সব ফ্রি):

- [ ] **Supabase অ্যাকাউন্ট + একটা প্রজেক্ট** — supabase.com (ডাটাবেস, লগইন, অর্ডার এখানে থাকে)
- [ ] **ImageKit অ্যাকাউন্ট** — imagekit.io (প্রোডাক্টের ছবির স্টোরেজ + CDN)
- [ ] **Google Cloud অ্যাকাউন্ট** — console.cloud.google.com (Google লগইনের জন্য OAuth লাগবে)
- [ ] **Vercel অ্যাকাউন্ট** — vercel.com (সাইট হোস্টিং; বা ক্লায়েন্টের নিজের হোস্টিং)
- [ ] **Gemini API key (ঐচ্ছিক)** — aistudio.google.com/apikey থেকে ফ্রি key, শুধু অ্যাডমিনের "AI দিয়ে সাজান" বাটনের জন্য। না দিলেও সাইট পুরোপুরি চলবে।
- [ ] **ডোমেইন (ঐচ্ছিক)** — নিজের ডোমেইন চাইলে (যেমন `shopname.com`); না হলে Vercel-এর ফ্রি `*.vercel.app` ঠিকানাই চলবে।

ক্লায়েন্টের কাছ থেকে তথ্য হিসেবে নিন:

- [ ] **অ্যাডমিন Gmail** — যে Gmail দিয়ে তিনি অ্যাডমিন প্যানেলে ঢুকবেন (শুধু এই একটা অ্যাকাউন্টই অ্যাডমিন হবে)
- [ ] দোকানের নাম ও ট্যাগলাইন
- [ ] দোকানের **ফোন নম্বর, ইমেইল, ঠিকানা**
- [ ] **লোগো** ছবি (PNG হলে ভালো)
- [ ] **ডেলিভারি চার্জ** — ঢাকার ভেতরে কত, বাইরে কত, কত দিনে ডেলিভারি
- [ ] **bKash / Nagad নম্বর** — সাইটে দেখাতে চাইলে
- [ ] Facebook / Instagram / YouTube পেজের লিংক (থাকলে)

> ⚠️ **গোপন key কখনো WhatsApp/চ্যাটে পাঠাতে বলবেন না।** Secret key গুলো
> (নিচে চিহ্নিত) ক্লায়েন্ট নিজে Vercel-এর সেটিংসে বসাবেন, অথবা স্ক্রিন শেয়ার করে
> সরাসরি বসিয়ে দেবেন। কারো পাসওয়ার্ডও নেওয়ার দরকার নেই।

---

## ২. Vercel-এ যে env var গুলো বসাতে হবে

Vercel প্রজেক্ট → **Settings → Environment Variables**-এ নিচের সবগুলো বসান
(Production + Preview + Development — তিনটাতেই), তারপর Redeploy করুন।
তালিকাটা প্রজেক্টের `.env.example` ফাইলেও আছে।

| Env var | কোথা থেকে পাবেন | গোপন? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Dashboard → Project Settings → API → **Project URL** | না, পাবলিক |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Dashboard → Project Settings → API → **anon public key** | না, পাবলিক (নিরাপত্তা ডাটাবেসের RLS দিয়ে) |
| `NEXT_PUBLIC_ADMIN_EMAIL` | ক্লায়েন্টের অ্যাডমিন Gmail | না |
| `NEXT_PUBLIC_SITE_URL` | সাইটের আসল ঠিকানা, যেমন `https://shopname.vercel.app` | না |
| `NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT` | ImageKit Dashboard → Developer options → **URL endpoint** (যেমন `https://ik.imagekit.io/xxxx`) | না, পাবলিক |
| `NEXT_PUBLIC_IMAGEKIT_PUBLIC_KEY` | ImageKit Dashboard → Developer options → API keys → **Public key** | না, পাবলিক |
| `IMAGEKIT_PRIVATE_KEY` | ImageKit Dashboard → Developer options → API keys → **Private key** | 🔒 **গোপন** — শুধু সার্ভারে থাকে, কখনো শেয়ার করবেন না |
| `GEMINI_API_KEY` (ঐচ্ছিক) | aistudio.google.com/apikey → Create API key | 🔒 **গোপন** |
| `GEMINI_MODEL` (ঐচ্ছিক) | সাধারণত লাগে না; ডিফল্ট `gemini-2.5-flash` | না |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` (ঐচ্ছিক) | অর্ডার হলে admin + customer-কে email পাঠানোর জন্য। Brevo free SMTP: host `smtp-relay.brevo.com`, port `587`, user = Brevo SMTP login, pass = Brevo SMTP key | 🔒 **গোপন** (pass) |
| `SMTP_FROM` (ঐচ্ছিক) | অর্ডার email-এর sender, যেমন `JR Sportswear <verified-sender@example.com>` — Brevo-তে verified sender হতে হবে | না |
| `ORDER_NOTIFY_EMAIL` (ঐচ্ছিক) | admin অর্ডার email কোথায় যাবে (comma দিয়ে একাধিক)। না দিলে admin email + Settings-এর store email-এ যাবে | না |

মনে রাখুন: `NEXT_PUBLIC_` দিয়ে শুরু হওয়াগুলো ব্রাউজারে যায়, তাই সেগুলোতে
কখনো গোপন key বসাবেন না। ImageKit-এর env না বসালে ছবি Supabase Storage-এ
আপলোড হবে (fallback আছে), আর `GEMINI_API_KEY` না বসালে শুধু AI বাটনটা কাজ
করবে না — বাকি সব চলবে।

---

## ৩. সেটআপের ধাপ (এই ক্রমেই করুন)

### ধাপ ১ — Supabase প্রজেক্ট + ডাটাবেস
1. ক্লায়েন্টের Supabase অ্যাকাউন্টে নতুন প্রজেক্ট বানান (Region: Singapore ভালো)।
2. Dashboard → **SQL Editor → New query** → প্রজেক্টের `supabase/schema.sql`
   ফাইলের **পুরো** লেখাটা পেস্ট করে Run করুন। এতে products / orders /
   site_settings / profiles / reviews টেবিল, ছবির bucket আর নিরাপত্তার
   নিয়ম (RLS) তৈরি হয়ে যাবে। ফাইলটা আবার চালালেও ক্ষতি নেই (re-run safe)।
3. **অ্যাডমিন ইমেইল বদলাতে হলে** schema চালানোর আগেই ফাইলের `is_admin()`
   ফাংশনের ভেতরের ইমেইলটা ক্লায়েন্টের অ্যাডমিন Gmail করে দিন
   (নিচে ৫ নম্বর অংশ দেখুন)।

### ধাপ ২ — ImageKit
1. ক্লায়েন্টের ImageKit অ্যাকাউন্টে লগইন করুন।
2. Dashboard → **Developer options** থেকে URL endpoint, Public key,
   Private key নিন (env তালিকা উপরে)।
3. ফোল্ডার হাতে বানানোর দরকার নেই — অ্যাডমিন থেকে ছবি আপলোড করলেই
   `jr-sportswear/products/` আর লোগো `jr-sportswear/logo/` ফোল্ডারে যাবে।

### ধাপ ৩ — Google লগইন (OAuth)
1. Google Cloud Console → নতুন প্রজেক্ট (বা ক্লায়েন্টের প্রজেক্ট) →
   **APIs & Services → Credentials → Create Credentials → OAuth client ID**
   → Application type: **Web application**।
2. **Authorized JavaScript origins**-এ দিন:
   - `https://<সাইটের-ঠিকানা>` (যেমন `https://shopname.vercel.app`)
   - `https://<supabase-project-ref>.supabase.co`
3. **Authorized redirect URIs**-এ দিন:
   - `https://<supabase-project-ref>.supabase.co/auth/v1/callback`
4. তৈরি হওয়া **Client ID + Client Secret** নিন (Secret গোপন)।
5. Supabase Dashboard → **Authentication → Providers → Google** → Enable
   করে Client ID + Secret বসিয়ে Save করুন।
6. Supabase → **Authentication → URL Configuration**:
   - **Site URL:** `https://<সাইটের-ঠিকানা>`
   - **Redirect URLs:** `https://<সাইটের-ঠিকানা>/**` (আর লোকাল টেস্টের জন্য চাইলে `http://localhost:3000/**`)
7. **Email provider**-ও Enable রাখুন, **Confirm email** ON রাখুন —
   তাহলে Google ছাড়াও ইমেইল+পাসওয়ার্ডে লগইন চলবে।
8. **ইমেইলের ডিজাইন:** রিপোর `supabase/email-templates/` ফোল্ডারে তৈরি
   ব্র্যান্ডেড টেমপ্লেট আছে। Supabase → **Authentication → Email
   Templates**-এ গিয়ে প্রতিটা ফাইলের HTML পেস্ট করে Subject বসান:
   - Confirm signup → `confirm-signup.html` — Subject: `Confirm your JR Sportswear account`
   - Reset password → `reset-password.html` — Subject: `Reset your JR Sportswear password`
   - Magic link → `magic-link.html` — Subject: `Your JR Sportswear sign-in link`
   - Change email → `change-email.html` — Subject: `Confirm your new JR Sportswear email`
9. **কনফার্ম করলে কোথায় যাবে:** লাইভ সাইট থেকে সাইন আপ করলে কনফার্ম
   লিংকে ক্লিকের পর ইউজার লাইভ সাইটেই ফিরবে
   (`https://<সাইটের-ঠিকানা>/auth/callback?next=/account` → অ্যাকাউন্ট পেজ)।
   Localhost-এ যাবে না — localhost শুধু তখনই আসে যদি সাইন আপটাই
   লোকাল কম্পিউটারে টেস্ট করার সময় করা হয়। শর্ত একটাই: উপরের ৬ নম্বর
   ধাপে Site URL + Redirect URLs-এ লাইভ ঠিকানা বসানো থাকতে হবে।

### ধাপ ৪ — Vercel-এ env বসিয়ে ডিপ্লয়
1. ক্লায়েন্টের Vercel অ্যাকাউন্টে GitHub রিপো থেকে প্রজেক্ট Import করুন
   (GitHub-এ পুশ দিলেই অটো-ডিপ্লয় হবে)।
2. উপরের ২ নম্বর অংশের সব env var বসান।
3. Deploy / Redeploy করুন, সাইট খুলে দেখুন হোমপেজ আসছে কিনা।

### ধাপ ৫ — অ্যাডমিন লগইন + দোকানের তথ্য
1. সাইটে `/login`-এ গিয়ে **অ্যাডমিন Gmail দিয়ে Google লগইন** করুন
   (বা ওই ইমেইল দিয়ে সাইন আপ করে ইমেইল কনফার্ম করুন)।
2. হেডারে নামের ড্রপডাউন থেকে **Admin Panel** → **Settings**-এ গিয়ে
   দোকানের নাম, লোগো, ফোন, ইমেইল, ঠিকানা, ডেলিভারি চার্জ, announcement,
   সোশ্যাল লিংক বসিয়ে Save করুন — সাইটে সাথে সাথে বদলে যাবে।

### ধাপ ৬ — প্রোডাক্ট যোগ
1. অ্যাডমিন → **Bulk Add**: অনেক ছবি একসাথে ড্র্যাগ করে ফেলুন, নাম/টিম/
   ক্যাটাগরি অটো সাজেস্ট হবে, দাম বসিয়ে **Upload & Publish All**।
2. একটা একটা করে যোগ করতে **Add Product**, Excel লিস্ট থাকলে **CSV import**।
3. Gemini key বসানো থাকলে **"AI দিয়ে সাজান"** বাটনে description অটো হবে।

---

## ৪. আপনি (সিয়াম) যা হ্যান্ডওভার করবেন / করবেন না

**দেবেন:**
- [ ] GitHub রিপোর অ্যাক্সেস (ক্লায়েন্টের GitHub-এ ট্রান্সফার/কপি) অথবা প্রজেক্টের zip
- [ ] এই `HANDOVER.md` গাইড
- [ ] অ্যাডমিন লগইনের নির্দেশনা: `/login` → অ্যাডমিন Gmail দিয়ে Google লগইন → Admin Panel; প্রোডাক্ট যোগ Bulk Add থেকে, অর্ডার Orders পেজে, ইউজার ব্লক Users পেজে, রিভিউ অনুমোদন Reviews পেজে

**কখনো দেবেন না:**
- ❌ আপনার নিজের Supabase / ImageKit / Gemini key
- ❌ আপনার কোনো অ্যাকাউন্টের পাসওয়ার্ড
- ❌ আপনার সাইটের env var-এর মান — ক্লায়েন্টের সাইটে ক্লায়েন্টের নিজের মান বসবে

---

## ৫. অ্যাডমিন ইমেইল বদলানো (গুরুত্বপূর্ণ)

অ্যাডমিন ইমেইল **দুই জায়গায়** থাকে, দুটোই একই হতে হবে:

1. Vercel env: `NEXT_PUBLIC_ADMIN_EMAIL=ক্লায়েন্টের-অ্যাডমিন@gmail.com`
2. `supabase/schema.sql` ফাইলের `is_admin()` ফাংশনের ভেতরে:
   ```sql
   select coalesce(lower(auth.jwt() ->> 'email'), '') = 'ক্লায়েন্টের-অ্যাডমিন@gmail.com'
   ```
   বদলে Supabase SQL Editor-এ আবার schema-টা Run করুন।

শুধু এক জায়গায় বদলালে অ্যাডমিন প্যানেল খুলবে না অথবা প্রোডাক্ট সেভ হবে না।

---

## ৬. ফ্রি প্ল্যানের লিমিট (ক্লায়েন্টকে জানিয়ে দিন)

| সার্ভিস | ফ্রি লিমিট | মানে |
|---|---|---|
| Supabase | 1GB ফাইল স্টোরেজ, মাসে 5GB egress, 500MB ডাটাবেস | ছবি ImageKit-এ গেলে এটা অনেক দিন চলবে। সতর্কতা: ১ সপ্তাহ কোনো ব্যবহার না হলে ফ্রি প্রজেক্ট pause হয়ে যায় — সাইটে নিয়মিত ভিজিটর থাকলে সমস্যা নেই |
| ImageKit | 3GB স্টোরেজ, মাসে 20GB ব্যান্ডউইথ | ছবি অটো ছোট হয়ে WebP হয় (প্রতি ছবি ~100–300KB), তাই ১০ হাজারের বেশি প্রোডাক্টের ছবি ধরবে |
| Gemini (ঐচ্ছিক) | ফ্রি কোটা (প্রতিদিন নির্দিষ্ট সংখ্যক রিকোয়েস্ট) | AI বাটন বেশি ব্যবহারে সেদিনের জন্য বন্ধ হতে পারে, পরদিন আবার চলবে |
| Vercel Hobby | ফ্রি হোস্টিং, মাসে 100GB ব্যান্ডউইথ | ছোট দোকানের জন্য যথেষ্ট |

লিমিট শেষ হলে ক্লায়েন্ট নিজের অ্যাকাউন্ট আপগ্রেড করবেন — আপনার অ্যাকাউন্টে
কোনো চাপ পড়বে না, এজন্যই সবকিছু ক্লায়েন্টের নিজের অ্যাকাউন্টে রাখা।


Theme: logo palette — black base, cyan #22b8e6, hot pink #dd1c77, yellow #f5b921 (tailwind.config.ts tokens). Default logo: public/logo.jpg.


Custom jersey: /custom-jersey builder; prices in lib/site.ts `customJersey` (basePrice, logoPrice, deliveryDays). Customer chat widget: rule-based by default; set GEMINI_API_KEY in Vercel env for full AI answers (strictly shop topics, Bangla default, mirrors user language).

## Admin accounts

দুইজন admin: `ausiaam83@gmail.com` + `jahidrana717@gmail.com` — দুজনই সব
manage করতে পারবে, কাউকে block করা যাবে না। Admin বদলাতে হলে Vercel env
`NEXT_PUBLIC_ADMIN_EMAILS` (comma দিয়ে একাধিক email) আর
`supabase/schema.sql`-এর `is_admin()` — দুই জায়গাতেই বদলাতে হবে।

## Team & FAQ

- **Team** (`/admin/admins`): Admin (সব access) বা Staff (শুধু products,
  orders, reviews, subscribers) যোগ করা যায় email দিয়ে। Staff "Staff
  Panel" দেখবে। যাকে যোগ করবেন তাকে ওই email দিয়েই login করতে হবে।
- **FAQ**: delivery/payment/contact উত্তর Settings থেকে auto; নিজের
  প্রশ্ন-উত্তর `/admin/faqs` থেকে যোগ করা যায়।


## নতুন ফিচার (2026-12-11 delta)

- **ডাটাবেস আপডেট:** পুরনো সাইটে `supabase/delta-2026-12-11.sql` ফাইলটা
  Supabase SQL Editor-এ একবার Run করুন (নতুন সাইটে পুরো `schema.sql`
  চালালেই হবে, delta ওর ভেতরেও আছে)। এতে coupons, courier tracking,
  account cart sync চালু হবে। না চালালে বাকি সাইট চলবে, শুধু এই
  ফিচারগুলো কাজ করবে না।
- **Order email:** উপরের SMTP env বসালে প্রতিটা অর্ডারে admin + customer
  (email দিলে) দুজনেই email পাবে। **SMS নেই** — SMS gateway পেইড সার্ভিস,
  ফ্রি নয় বলে যোগ করা হয়নি।
- **Coupon:** Admin → Coupons থেকে code বানান (percent/fixed, minimum
  order, max uses, expiry)। Staff শুধু দেখতে পারবে, admin বদলাতে পারবে।
  Discount ডাটাবেস নিজে হিসাব করে, তাই কেউ ভুয়া discount বসাতে পারবে না।
- **Low stock alert:** Dashboard-এ ৫ বা তার কম stock-এর product দেখাবে।
- **Cart/wishlist sync:** লগইন করা customer-এর cart/wishlist account-এ
  save হয়, অন্য device-এও পাওয়া যায়। Guest-দেরটা browser-এই থাকে।
- **Courier tracking:** Admin → Orders → order খুলে courier name, tracking
  ID, tracking URL বসান; customer Track Order আর My Orders-এ দেখবে।
- **Sales report:** Dashboard-এ শেষ ১৪ দিনের sales graph + top products
  (শুধু admin দেখবে)।
