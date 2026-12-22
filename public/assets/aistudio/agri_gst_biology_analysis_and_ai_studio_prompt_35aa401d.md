# AgriBio Master — ব্যাচ ১ (শীর্ষ ৫টি অধ্যায়) · চর্চা এনালাইসিস ও Google AI Studio মাস্টার প্রম্পট

## ১. কেন এই ৫টি অধ্যায় দিয়ে শুরু করছি (ব্যাচ-ভিত্তিক রোডম্যাপ)

তোমার `MedBio Master` স্ক্রিনশট অনুযায়ী তুমি অলরেডি **অণুজীব (৭/৭), উদ্ভিদ শরীরতত্ত্ব (৭/৭), সমন্বয় ও নিয়ন্ত্রণ (৬/৬), এবং রক্ত সঞ্চালন (৭/৭)**—এই ৪টি অধ্যায় শেষ করে ফেলেছ। তাই এই ৪টি বাদ দিয়ে চর্চার [AGRI GST জীববিজ্ঞান আর্কাইভ](https://chorcha.net/read-archive/S-9K9a) (মোট ২০৭ প্রশ্ন) থেকে **সবচেয়ে বেশি প্রশ্ন আসা শীর্ষ ৫টি অধ্যায়** নিয়ে **ব্যাচ ১** সাজানো হলো (মোট **৭৬টি আসল প্রশ্ন ≈ ৩৭% কভারেজ**):

| ব্যাচ ১ ক্রম | অধ্যায় | পত্র | AGRI GST প্রশ্ন | মাস্টার টাইপ | টার্গেট সময় |
| :-: | :--- | :---: | :-: | :-: | :---: |
| #১ | **কোষ ও এর গঠন** | ১ম পত্র, অধ্যায় ১ | **২০টি** | ৫টি টাইপ | দিন ১ |
| #২ | **জিনতত্ত্ব ও বিবর্তন** | ২য় পত্র, অধ্যায় ১১ | **১৭টি** | ৫টি টাইপ | দিন ২ |
| #৩ | **পরিপাক ও শোষণ** | ২য় পত্র, অধ্যায় ৩ | **১৪টি** | ৫টি টাইপ | দিন ৩ |
| #৪ | **প্রাণীর পরিচিতি** (রুই মাছ, ঘাসফড়িং, হাইড্রা) | ২য় পত্র, অধ্যায় ২ | **১৩টি** | ৫টি টাইপ | দিন ৪ |
| #৫ | **কোষ বিভাজন** | ১ম পত্র, অধ্যায় ২ | **১২টি** | ৫টি টাইপ | দিন ৫ |
| | **ব্যাচ ১ মোট** | **৫ অধ্যায়** | **৭৬টি প্রশ্ন** | **২৫টি মাস্টার টাইপ** | **৫ দিন (১–২ ঘণ্টা/দিন)** |

### পরবর্তী ব্যাচ রোডম্যাপ (একে একে Remix করে যুক্ত করা হবে)
- **ব্যাচ ২ (পরবর্তী ৫ অধ্যায় — ৪৪টি প্রশ্ন):** টিস্যু ও টিস্যুতন্ত্র (১২), নগ্নবীজী ও আবৃতবীজী (১০), জীবপ্রযুক্তি (৯), প্রাণীর ভিন্নতা ও শ্রেণিবিন্যাস (৭), কোষ রসায়ন (৬)।
- **ব্যাচ ৩ (ছোট ১০টি অধ্যায়ের র‍্যাপিড ফ্ল্যাশকার্ড প্যাক — ৩২টি প্রশ্ন):** চলন ও অঙ্গচালনা (৬), শৈবাল ও ছত্রাক (৪), উদ্ভিদ প্রজনন (৪), বিস্তার ও সংরক্ষণ (৪), শ্বসন (৩), বর্জ্য নিষ্কাশন (৩), মানব জীবনের ধারাবাহিকতা (৩), ব্রায়ো-টেরিডো (২), আচরণ (২), প্রতিরক্ষা (১)।
- **ব্যাচ ৪ (শেষের কৃষি-স্পেশাল আপগ্রেড — ৫১টি প্রশ্ন):** তোমার পড়া ৪টি অধ্যায়ের (উদ্ভিদ শরীরতত্ত্ব ২১, রক্ত সঞ্চালন ১৩, সমন্বয় ৯, অণুজীব ৮) শুধু **কৃষি-ইউনিক প্রশ্ন ও ফাঁদ** যোগ করা।

---

## ২. Google AI Studio-এর জন্য কপি-পেস্ট প্রম্পট (শুধু ব্যাচ ১ — শীর্ষ ৫ অধ্যায়)

Google AI Studio-তে নতুন প্রজেক্টে (**Build**) নিচের প্রম্পটটি হুবহু পেস্ট করে রান করো। মাত্র ৫টি অধ্যায় হওয়ায় AI প্রতিটি টাইপের ছন্দ, ছক, ইনফরমেশন টুইস্ট, ফ্ল্যাশকার্ড এবং আসল AGRI GST প্রশ্নগুলো অনেক গভীর ও নির্ভুলভাবে তৈরি করতে পারবে।

```markdown
Build a complete, offline-ready, mobile-responsive React + TypeScript + Vite + Tailwind web application called **"AgriBio Master — কৃষি গুচ্ছ জীববিজ্ঞান (ব্যাচ ১: শীর্ষ ৫ অধ্যায়)"** designed specifically for Bangladesh Agriculture Cluster (AGRI GST) Admission Test candidates.

**CRITICAL SCOPE RULE:** Build ONLY **Batch 1 (the 5 highest-yield unread chapters = 25 deep Master Types)** in this build with 100% rich, exam-grade content—do NOT dilute quality by adding placeholder chapters. Architect the data files cleanly (`src/data/chapters.ts`, `src/data/types_ch1..ch5.ts`, `src/data/questions_ch1..ch5.ts`, `src/data/flashcards.ts`) so I can easily add Batch 2, Batch 3, and Batch 4 chapters via Remix later without losing `localStorage` progress.

All UI text, mnemonics, tables, flashcards, explanations, and MCQs must be in crisp, natural **Bengali** (with accurate English scientific terms & italic binomial names).

### 1. EYE-COMFORT DESIGN SYSTEM (Warm Paper + Soft Charcoal)
Built for 1–2 hour daily reading sessions without eye strain:
- **Dark Mode (Default — Low-Halation Soft Charcoal):** Page `#181715`, Card `#211F1C`, Elevated `#2A2723`, Border `#38342E`, Primary Ink `#E8E2D5`, Secondary `#B4ACA0`.
- **Light Mode (`পেপার মোড` — Warm Kindle Paper):** Page `#F5F0E6`, Card `#FCF9F2`, Elevated `#EFE8DA`, Border `#DFD6C5`, Primary Ink `#2B2620`, Secondary `#575046`.
- **Semantic Accents:** Botanical Emerald (`#2E7D67` / `#5FA892`) for mastery & primary buttons, Warm Amber (`#B4691E` / `#D9A05B`) for mnemonics/twists/notes, Soft Crimson (`#B84A42` / `#D4726A`) for traps & wrong answers.
- **Typography:** `Noto Sans Bengali` + `Inter`, generous `leading-[1.75]` line-height, high-contrast notes (`>= 14px`, NEVER tiny faint grey text), plus a compact **`A` / `A+` Font Size Toggle** in the sticky header.

### 2. EXACT BATCH 1 CONTENT (5 Chapters · 25 Deep Master Types · 76 Real AGRI GST Questions)

#### Chapter 1 (`ch1`): কোষ ও এর গঠন (১ম পত্র, অধ্যায় ১ · ২০টি AGRI GST প্রশ্ন · দিন ১)
Create **5 Master Types** (8–10 unique AGRI GST MCQs each):
1. **প্লাস্টিড (ক্লোরোপ্লাস্ট, ক্রোমোপ্লাস্ট, লিউকোপ্লাস্ট) ও নিউক্লিয়াস** *(সর্বাধিক ৫টি প্রশ্ন — ক্লোরোফিল গঠন, অ্যামাইলোপ্লাস্ট/ইলাইওপ্লাস্ট, নিউক্লিওলাস)*
2. **কোষ প্রাচীর, প্লাজমামেমব্রেন (ফ্লুইড মোজাইক মডেল) ও প্রোটোপ্লাস্ট** *(৪টি প্রশ্ন — পেকটিন/সেলুলোজ, সিঙ্গার-নিকলসন মডেল, প্রোটোপ্লাস্ট বনাম প্রোটোপ্লাজম)*
3. **ক্রোমোজোম, নিউক্লিক এসিড (DNA বনাম RNA) ও জেনেটিক কোড** *(৫টি প্রশ্ন — পিউরিন/পাইরিমিডিন, স্টার্ট/স্টপ কোডন, সেন্ট্রোমিয়ার অবস্থান অনুযায়ী ক্রোমোজোম)*
4. **DNA রেপ্লিকেশন, ট্রান্সক্রিপশন, ট্রান্সলেশন ও রিভার্স ট্রান্সক্রিপশন** *(৩টি প্রশ্ন — `AGRI GST 24-25`: RNA থেকে DNA তৈরি = রিভার্স ট্রান্সক্রিপশন, এনজাইম হেলিকেজ/লাইগেজ/পলিমারেজ)*
5. **রাইবোজোম (70S বনাম 80S), গলজিবস্তু, লাইসোজোম ও সেন্ট্রিওল** *(২টি প্রশ্ন — অটোফ্যাগি/সুইসাইডাল ব্যাগ, কার্বোহাইড্রেট ফ্যাক্টরি, কোষীয় অঙ্গাণুর ডাকনাম)*

#### Chapter 2 (`ch2`): জিনতত্ত্ব ও বিবর্তন (২য় পত্র, অধ্যায় ১১ · ১৭টি AGRI GST প্রশ্ন · দিন ২)
Create **5 Master Types** (8–10 unique AGRI GST MCQs each):
1. **মেন্ডেলের ১ম ও ২য় সূত্র, ব্যাক ক্রস, টেস্ট ক্রস ও জিনোটাইপ অনুপাত** *(৫টি প্রশ্ন — `AGRI GST 25-26`: মটরশুঁটি, `AGRI GST 24-25`: হেটারোজাইগাস F1 ক্রসে হোমোজাইগাস প্রকট : প্রচ্ছন্ন = `1:1`, `AGRI GST 22-23`: F1 × প্যারেন্ট = ব্যাক ক্রস)*
2. **মেন্ডেলের ব্যতিক্রম ও এপিস্ট্যাসিস অনুপাত শর্টকাট টেবিল** *(৫টি প্রশ্ন — `AGRI GST 22-23`: হোয়াইট লেগহর্ন মুরগি প্রকট এপিস্ট্যাসিস `13:3`, দ্বৈত প্রচ্ছন্ন এপিস্ট্যাসিস `9:7`, লিথাল জিন হোমোজাইগাস অবস্থায় মৃত্যু `2:1`, অসম্পূর্ণ প্রকটতা `1:2:1`)*
3. **সেক্স-লিংকড ডিসঅর্ডার বনাম অটোজোমাল রোগ (থ্যালাসেমিয়া ফাঁদ!)** *(৩টি প্রশ্ন — `AGRI GST 25-26`: কোনটি সেক্স-লিংকড ডিসঅর্ডার নয় = **থ্যালাসেমিয়া**; লাল-সবুজ বর্ণান্ধতা, হিমোফিলিয়া, ডুশেনি মাসকুলার ডিস্ট্রফি)*
4. **লিঙ্গ নির্ধারণ নীতি (ঘাসফড়িং XX-XO) ও রক্তের গ্রুপ (ABO / Rh ফ্যাক্টর)** *(২টি প্রশ্ন — `AGRI GST 22-23`: ঘাসফড়িং = XX-XO, মানুষ XX-XY, পাখি ZZ-ZW, এরিথ্রোব্লাস্টোসিস ফিটালিস)*
5. **বিবর্তন তত্ত্ব (ল্যামার্ক বনাম ডারউইন, সমসংস্থ/সমবৃত্তীয় অঙ্গ ও জীবন্ত জীবাশ্ম)** *(২টি প্রশ্ন — ডারউইনের প্রাকৃতিক নির্বাচন, নিষ্ক্রিয় অঙ্গ, আর্কিওপ্টেরিক্স)*

#### Chapter 3 (`ch3`): পরিপাক ও শোষণ (২য় পত্র, অধ্যায় ৩ · ১৪টি AGRI GST প্রশ্ন · দিন ৩)
Create **5 Master Types** (8–10 unique AGRI GST MCQs each):
1. **যকৃতের সঞ্চয়ী ও বিপাকীয় ভূমিকা (জৈব রসায়নাগার)** *(৪টি প্রশ্ন — গ্লাইকোজেনেসিস/গ্লাইকোজেনোলাইসিস, ইউরিয়া সংশ্লেষণ/অর্নিথিন চক্র, পিত্তরস নিঃসরণ, কুফার কোষ)*
2. **অগ্ন্যাশয় ও গ্যাস্ট্রিক হরমোন (এন্টারোগ্যাস্ট্রোন ফাঁদ!)** *(৪টি প্রশ্ন — `AGRI GST 25-26`: পাকস্থলীর রস নিঃসরণ দমনকারী হরমোন = **এন্টারোগ্যাস্ট্রোন**, গ্যাস্ট্রিন, সিক্রেটিন, কোলেসিস্টোকাইনিন, আইলেটস অব ল্যাঙ্গারহ্যান্স α/β/δ কোষ)*
3. **মুখগহ্বর, লালাগ্রন্থি (টায়ালিন) ও পাকস্থলীর পরিপাক (HCl/পেপসিন)** *(৩টি প্রশ্ন — ৩ জোড়া লালাগ্রন্থি, প্যারাইটাল/অক্সিনটিক কোষ বনাম পেপটিক/চিফ কোষ, pH মান)*
4. **ক্ষুদ্রান্ত্র, বৃহদন্ত্র, ভিলাস ও এনজাইম-খাদ্য পরিপাক ছক** *(২টি প্রশ্ন — ব্রুনার্স গ্রন্থি, ল্যাকটিয়েল, আমিষ/শর্করা/স্নেহ পরিপাককারী এনজাইম ও চূড়ান্ত উৎপাদ)*
5. **স্থূলতা ও WHO (2000) BMI ক্যালকুলেশন (ক্যালকুলেটর-ছাড়া শর্টকাট)** *(২টি প্রশ্ন — `AGRI GST 24-25`: উচ্চতা 5'9" = 1.75m, ওজন 59kg বনাম 73kg এর BMI শ্রেণি তুলনা; BMI চার্ট: `<18.5`, `18.5–24.9`, `25–29.9`, `30+`)*

#### Chapter 4 (`ch4`): প্রাণীর পরিচিতি — রুই মাছ, ঘাসফড়িং, হাইড্রা (২য় পত্র, অধ্যায় ২ · ১৩টি AGRI GST প্রশ্ন · দিন ৪)
Create **5 Master Types** (8–10 unique AGRI GST MCQs each):
1. **রুই মাছের বাহ্যিক গঠন, স্পর্শ ইন্দ্রিয় ও সাইক্লয়েড আঁইশ** *(২টি প্রশ্ন — `AGRI GST 23-24`: স্পর্শ ইন্দ্রিয় = বার্বেল/পার্শ্বরেখা, পাখনা সংখ্যা ও পাখনা রশ্মি)*
2. **রুই মাছের ভেনাস হৃৎপিণ্ড, শ্বসন (ফুলকা) ও বায়ুথলি (পটকা)** *(৩টি প্রশ্ন — `AGRI GST 25-26`: ভেনাস হৃৎপিণ্ড = মাছ, ২ প্রকোষ্ঠ, রেটিয়া মিরাবিলিয়া, ফুলকা আর্চ ৪ জোড়া)*
3. **রুই মাছের প্রজনন, হালদা নদী ও বিকাশ ধাপ (ধানী পোনা ফাঁদ!)** *(২টি প্রশ্ন — `AGRI GST 25-26`: বিকাশের কোন পর্যায়ে প্রাণি প্ল্যাঙ্কটন খায় = **ধানী পোনা**, নিষেক তাপমাত্রা/বৃষ্টি, রেণু → ধানী → আঙ্গুলি পোনা)*
4. **ঘাসফড়িং: মেসেন্টেরন, অসম্পূর্ণ রূপান্তর (নিম্ফ), পুঞ্জাক্ষী ও রেচন** *(৪টি প্রশ্ন — `AGRI GST 25-26`: মেসেন্টেরন/মধ্যান্ত্রের উৎপত্তি = এন্ডোডার্ম, `AGRI GST 23-24`: রূপান্তর = অসম্পূর্ণ/হেমিমেটাবোলাস, ওমাটিডিয়াম, মালপিজিয়ান নালিকা, হিমোসিল)*
5. **হাইড্রা: মিথোজীবিতা (*Chlorohydra viridissima*), নেমাটোসিস্ট ও চলন** *(৩টি প্রশ্ন — ৪ ধরনের নেমাটোসিস্ট, লুপিং বনাম সমারসল্টিং, ইন্টারস্টিশিয়াল কোষ, মুকুলোদগম)*

#### Chapter 5 (`ch5`): কোষ বিভাজন (১ম পত্র, অধ্যায় ২ · ১২টি AGRI GST প্রশ্ন · দিন ৫)
Create **5 Master Types** (8–10 unique AGRI GST MCQs each):
1. **মাইটোসিসের ৫টি ধাপ (প্রোফেজ → টেলোফেজ) ও শনাক্তকারী বৈশিষ্ট্য** *(৬টি প্রশ্ন — মেটাকাইনেসিস ও V/L/J/I আকৃতি = অ্যানাফেজ, ক্রোমোজোম সবচেয়ে খাটো ও মোটা = মেটাফেজ, নিউক্লিয়ার মেমব্রেন বিলুপ্তি = প্রো-মেটাফেজ)*
2. **অ্যামাইটোসিস, কোষ চক্র (G1, S, G2, M) ও ক্যান্সার/টিউমার** *(৩টি প্রশ্ন — S দশায় DNA অনুলিপন, ইন্টারফেজ ৯০–৯৫% সময়, সাইক্লিন-CDK, p53)*
3. **মায়োসিস-১ এর প্রোফেজ-১ এর ৫টি উপধাপ (লে-জা-প্যা-ডি-ডা ছন্দ!)** *(৩টি প্রশ্ন — বুকে গঠন = লেপ্টোটিন, সিন্যাপসিস/বাইভ্যালেন্ট = জাইগোটিন, ক্রসিং ওভার = প্যাকাইটিন, কায়াজমা = ডিপ্লোটিন, প্রান্তীয়করণ = ডায়াকাইনেসিস)*
4. **ক্রসিং ওভারের তাৎপর্য ও মাইটোসিস বনাম মায়োসিস তুলনামূলক ছক** *(কমন কনসেপ্ট — রিকম্বিনেশন, নন-সিস্টার ক্রোমাটিড, দেহকোষ বনাম জনন মাতৃকোষ)*
5. **কোষ বিভাজন সংক্রান্ত সংখ্যা-হিসাব ও শর্টকাট (২^n সূত্র ও গ্যামেট সংখ্যা)** *(কমন কনসেপ্ট — $n$ বার মাইটোসিসে কোষ $= 2^n$, $N$টি পরাগরেণু/শুক্রাণু তৈরিতে মায়োসিস $= N/4$, ডিম্বাণু তৈরিতে $= N$)*

### 3. HYBRID STUDY ENGINE ON EVERY TYPE CARD
Each `TypeCard` must show:
- **Header:** Clean per-chapter `টাইপ #১`–`#৫`, frequency badge (`🔥 X বার এসেছে`), Smart Memory Strategy badge (`🎵 ছন্দ` | `🧠 লজিক` | `📊 ছক` | `⚡ ফ্যাক্ট`), and exact unique mastery status (`০/৮ ইউনিক` → `১০০% কমপ্লিট ✓`).
- **Visible Body:**
  1. Highlighted **Smart Memory Hook** (rhyme / 1-line logic / golden fact).
  2. **৩টি পরীক্ষার হলের গোল্ডেন লাইন** (concise, scannable, bold keywords).
  3. **⚠️ কৃষি গুচ্ছ ফাঁদ ("নিচের কোনটি নয়?")** callout box.
- **Expandable Drawer (`বিস্তারিত ছক, টুইস্ট ও আসল প্রশ্ন`):**
  1. **📖 NCTB মূল লাইন**
  2. **📊 তুলনামূলক ছক** (clean responsive table)
  3. **⚡ ইনফরমেশন টুইস্ট (`বনাম` কনফিউশন কিলার)** — 2-column side-by-side pairs
  4. **🎯 আসল AGRI GST প্রশ্ন ও উত্তর**
- **Two Action Buttons:**
  1. **`⚡ প্র্যাকটিস (২৫s)`** — Finite Unique-Deck Mastery Quiz for that type.
  2. **`🃏 ফ্ল্যাশকার্ড`** — Flip flashcards for rapid active recall of that type's facts.

### 4. CORE INTERACTIVE FEATURES (ZERO-BUG QUALITY)
1. **Finite Unique-Deck Mastery Loop + Shuffled Mistake Retry (`QuizModal.tsx`):**
   - Round 1 shows every unmastered unique MCQ of that type once (`ইউনিক রাউন্ড · ৩/৮`).
   - Any wrong answers are **shuffled** and looped in **`ভুলের রিভিশন রাউন্ড`** until 0 mistakes remain → triggers **`টাইপ ১০০% কমপ্লিট ✓`** screen with a **`পরবর্তী টাইপে যাও →`** button!
   - **25-second non-locking timer** (continues into negative overtime without locking options) + **`↩ আনডু (ভুল ক্লিক)`** button (keyboard `Z`) that cleanly rolls back score, mastery, and Mistake Notebook on accidental misclick.
   - **STRICT QUALITY RULE:** Every individual MCQ MUST have its own exact `explanation` and `memoryTrick` matching that specific question (zero shared generic strings!).
2. **⚡ ফ্ল্যাশকার্ড স্প্রিন্ট মোড (`FlashcardModal.tsx`):**
   - Clean tap/Spacebar flip cards with **`পারি ✓`** and **`আবার দেখব ↻`** (re-queues at back). Pre-load at least **5 high-yield flashcards per Master Type (125+ flashcards total for Batch 1)** plus a global **"ব্যাচ ১ কৃষি-ইউনিক ফ্ল্যাশকার্ড"** sprint button.
3. **ব্যাচ ১ মিনি-মক টেস্ট (২০ প্রশ্ন · ১২ মিনিট · -০.২৫ নেগেটিভ মার্কিং):** Draws 20 balanced MCQs across these 5 chapters with exact net score and weakest-type breakdown.
4. **ভুলের খাতা (`Mistake Notebook`), Rapid Review গোল্ডেন শিট (Batch 1), এবং ১-ক্লিক `ব্যাকআপ / রিস্টোর (JSON)`** persisted in `localStorage`.

Ensure clean TypeScript types, zero overflow on mobile/desktop, and verify `tsc --noEmit` and `npm run build` pass with zero errors.
```