# -*- coding: utf-8 -*-
# NE ÜRETİR: recla.app/robots — kadro sayfası (hizmet bölümleri: 3 grup × 63 sistem, durumlar diskten ölçülü, TR/EN,
#   ders kimliği baloncukları, SSS + JSON-LD; 25 Eyl'den beri kadro katmanları kur_kadro.py ile envanter-son.json'dan:
#   The Reader · Recla ve asistan robotları · adlı robotlar · sistemler · araçlar · kaynak alanları · kayıt bağlantıları).
#   Tek dosya çıkarır, dış istek yoktur. "3 robot" yanlıştı: grup sayısıydı.
# DÖRT KAPI (hiçbiri geçmezse sayfa BASILMAZ): (1) diskte kurulu olup sayfada satırı olmayan skill var mı,
#   (2) kurulu satır sayısı = diskteki SKILL.md sayısı mı, (3) grup sayaçları toplamı = genel toplam mı,
#   (4) bitmiş külliyatın kart sayısı kayıtla (SM 191 · AI 320) tutuyor mu.
#   25 Eyl ek (D4): (5) başlık 50-60 · açıklama 150-160 karakter (kur_ortak.uzunluk_kapisi, TBhS34km).
# NASIL KOŞAR: python3 kur_r.py <cikti/robots.html>   (yol verilmezse durur; eski bir kopyayı ezmesin diye)
# SABİTLERİN KAYNAĞI: `Bilinc/orkestra/01-DURUM.md` → "Son kararlar" → 22 Eyl 2026 10:16 · Şef ·
#   "511 ders" tanımı = iki alanın MÜFREDATI (SM 10 kategori 117 + 74 alıştırma = 191 · AI 6 kategori = 320).
# NOT (S12'ye): sözlük aşağıda gömülü duruyor (kimlikler3.js'in küratörlü kayıtları + kart dosyalarından
#   ölçülmüş 46 ders adı). S12 bunu `olcum()` ile birleştirecekse ders adları yine ÖLÇÜLMELİ, uydurulmamalı.

KIMLIK_JSON = r"""{"X6bW5BcZ": "15 Second Offer Test · Offer Blueprint · AI Automation", "jmTJB6AG": "Google Ads Walkthrough · Strategic Marketing", "UlyZHxIs": "You Are A Rising Star · Strategic Marketing", "SJ9l98kf": "Gearing Up For Launch · Strategic Marketing", "HK7J3lxd": "Master Key of Modeling · Strategic Marketing", "UXM1QkBn": "Commitment Engineering · Decision Call · AI Automation", "XWobK9US": "Money Loves Speed · Lead Finder · AI Automation", "jn2JStve": "The Text · Strategic Marketing", "V0COES6K": "Master Sales · Strategic Marketing", "qSMgFypg": "Sales Order · AI Automation", "kpOkVpSC": "Choose One Pain · Offer Blueprint · AI Automation", "B7qro138": "Quantify · Decision Call · AI Automation", "y7Od6Ha0": "Diagnosis First · Decision Call · AI Automation", "n69uvLa0": "Competitor Analysis: Search Funnel · Strategic Marketing", "HtOZxJJZ": "What Is The Current Cycle · AI Automation", "MT1mRaWD": "The Barber Case · Strategic Marketing", "gRINE67S": "The 40% Cancellation Case · Strategic Marketing", "e6OEMSgt": "The Second Job Case · Strategic Marketing", "I8Lbr9v6": "The Market Walk · Strategic Marketing", "XRBKfcUR": "The CIA Method · Strategic Marketing", "e5bkcnDJ": "What Is a MONEY IN Project · Strategic Marketing", "dwFJ4cP7": "Only 3 MONEY IN Projects · Strategic Marketing", "IcFneFCE": "Client Update Format · Strategic Marketing", "jIrinAUP": "Meta Ads Walkthrough · Strategic Marketing", "rRE438X3": "The Offer · Offer Blueprint · AI Automation", "xcjCJlOG": "Calibration · AI Automation", "Fmh06z0L": "Winner's Writing Process · Strategic Marketing", "HodNXn88": "Money Printer Go Brrr · Lead Finder · AI Automation", "reNTvFS0": "Outreach Cadence Map · AI Automation", "ormd8kWA": "Agents & Skills Masterclass · AI Automation", "a0GjG6td": "AI Graph Engineering · AI Automation", "01M080C5": "Command Your Subagents Army · AI Automation", "fibPdlDw": "Define The Outcome · Offer Blueprint · AI Automation", "jnEoe8Hn": "Client Management 101 & Upsells · Strategic Marketing", "FKndB1AL": "Pricing Gravity · Offer Blueprint · AI Automation", "Bodmxk4H": "Pricing · Strategic Marketing", "Qd21eHXY": "She Charged By The Hour · Strategic Marketing", "sfPMDbIt": "Logistics Operator Dashboard · AI Automation", "jSy62WVo": "Stripe Implementation · AI Automation", "XJUqWH34": "Proof Stack / Proxy · Offer Blueprint · AI Automation", "oriy7qVC": "Trust & Authority · Strategic Marketing", "aLuvVaV9": "Cheat with AI: Google Search Ads · Strategic Marketing", "01KZ7WTX": "The Triggers & Effects Game · Strategic Marketing", "D3O2L41m": "Web Design Walkthrough · Strategic Marketing", "dkgzCY1z": "Timeline of a Super Successful Project, Part 3 · Strategic Marketing", "hdeDjMxG": "First Clients · Strategic Marketing", "01M0YYWE": "Deploy Your Subagents Army · AI Automation", "noaZRG23": "Bifrost Gateway · AI Automation", "dFxpd4DJ": "Hermes · AI Automation", "SLN0hHMw": "Cheat with AI: Meta Ads · Strategic Marketing", "FgQyJrmB": "Phase 5: Close · Strategic Marketing", "AbonXM16": "Warm Outreach · Strategic Marketing", "x4IuPyAu": "The People Business · Strategic Marketing", "y4NFj4Nv": "Set Scope Boundaries · Offer Blueprint · AI Automation", "fJspeuWM": "Market Research: Deciding Factor · Strategic Marketing", "OPN4maSV": "AI Inception · AI Automation", "QaqyxM6Q": "Belief · Strategic Marketing", "BqtrxpjV": "Intro Offer: Positioned Name · Strategic Marketing", "RsUIlRLY": "Intro Offer: Naming · Strategic Marketing", "qfuuvKcC": "Speed To Lead · AI Automation", "H8bobrFE": "Final Reckoning · Strategic Marketing", "iSi7sGMF": "Demolish Objections · Strategic Marketing", "KE0PTJka": "Intro Offer: Local Service Filtering · Strategic Marketing", "ahzoaYx8": "The 47 Choices Case · Strategic Marketing", "ftqgtVtq": "Cheat with AI: E-commerce · Strategic Marketing", "kETG9fgX": "Google Business Profile + SEO Walkthrough · Strategic Marketing", "biCkn4qo": "GEO 101 · Strategic Marketing", "tgbi10vb": "SEO, AEO, GEO · AI Automation", "JyW8M2wX": "Anti-Spam Law · Outreach Engine · AI Automation", "xStRR0oy": "Nurture Or Close Rule · Outreach Engine · AI Automation", "VD3XtFoP": "Prototype Rules · AI Automation", "iycsZcQC": "Generalist vs Specialist · AI Automation", "c222SgTu": "Awareness & Sophistication · Strategic Marketing", "CaXfxjW8": "Track Numbers & Max Profit · Strategic Marketing", "MUrZD2O8": "Handling Objections · Strategic Marketing", "zwJyUuIr": "Market Awareness · Strategic Marketing", "SiMKdsr2": "Market Sophistication · Strategic Marketing", "kzmbhxdm": "Objection Handling · Decision Call · AI Automation", "ilfPMKyL": "Objection Prevention · Decision Call · AI Automation", "RPM72U4M": "Decision Call Scorecard · AI Automation", "ev343gwu": "Pure-Call Flow · Decision Call · AI Automation", "uhgWRc4g": "Create The Mechanism · Offer Blueprint · AI Automation", "nYVX3c2i": "Phase 3: Find & Amplify Pain · Strategic Marketing", "TK8v52Wh": "Good Starter Client · Strategic Marketing", "01M02GSQ": "Global AI & Outreach Regulations · AI Automation", "rIteXPSs": "AI Inbound Phone Caller · AI Automation", "RjZ0GTHJ": "Qualification · Decision Call · AI Automation", "yyEb2XrU": "Proposal Discipline · Decision Call · AI Automation", "TBhS34km": "Implementation Plan First · AI Automation", "RKa68Y2a": "How To Get Them To Buy · Strategic Marketing", "M99JxKgy": "Pick Winning Businesses · Strategic Marketing", "IleSxw3m": "Prototype, Not A Full System · AI Automation", "FDoOKmmI": "Webhook Implementation · AI Automation", "01M1A5A5": "How To Sell A Website · AI Automation", "01M1W064": "How To Sell AI Phone Agents · AI Automation", "01M2DHQV": "How To Sell Automated Messaging · AI Automation", "01M1W064P8SNBM25KKR1Y6VGPE": "How To Sell AI Phone Agents · AI Automation", "01M2DHQVBY26B137FTBEAWHT2F": "How To Sell Automated Messaging · AI Automation", "01KZ7X0PW261A379J0J0DAE4C4": "Pricing Calculator · Strategic Marketing", "01KZRKNR8F": "Contract Trap · AI Automation", "KSM5bWrT": "What Is AI? · AI Automation", "NkXbL0T5": "Intro Offer: Add Urgency · Strategic Marketing", "NYO8E9eD": "Outreach #1 Variables · Outreach Engine · AI Automation", "oAsDFGO7": "Value Frame · Decision Call · AI Automation", "fKqscbp8": "Drafting and Review · Strategic Marketing", "O77lZXzD": "Will They Buy? · Strategic Marketing", "tyFjpIeg": "Tailored Emails · AI Automation", "Moik1rgW": "Intro to Webhook · AI Automation", "vi8KIeQK": "Calendly Installation · AI Automation", "thsqO2n9": "Calendly · AI Automation", "A7xKdtVS": "Cal.com Overview · AI Automation", "CS": "Strategic Marketing · reference module", "CS Triage": "Project Triage · Strategic Marketing", "CS Triage §2": "Project Triage, section 2: page conversion · Strategic Marketing", "CS Triage §3": "Project Triage, section 3: closing · Strategic Marketing", "CS Website": "Website Setup Walkthrough · Strategic Marketing", "CS Website E": "Website Setup: conversion structure · Strategic Marketing", "CS Sales L3": "Sales Calls, part 3: SPIN · Strategic Marketing", "CS Sales L7": "Sales Calls, part 7: objections · Strategic Marketing", "CS Sales L10": "Sales Calls, part 10: delivery · Strategic Marketing", "CS Sales L11": "Sales Calls, part 11: scaling · Strategic Marketing", "CS FC L4": "Get Your First Client, part 4 · Strategic Marketing", "CS Meta/Google/Website": "Setup Walkthroughs: roles · Strategic Marketing", "sales-calls.md L11": "Sales Calls, part 11: scaling · Strategic Marketing", "PS": "Profit Systems", "UIW8S9SA": "Pick One Buyer · Offer Blueprint · AI Automation", "HShFAwmk": "The Uncomfortable Question · Strategic Marketing", "zfp9ySbk": "Top Player Analysis - Identifying the RIGHT Big-City Players · Strategic Marketing", "dO3z1G5V": "Top Player Analysis - Translation Test · Strategic Marketing", "bDTiubjH": "GitHub Overview · Project Management · AI Automation", "atNaOEp1": "GitHub MCP · Project Management · AI Automation", "QEE5jQzt": "Timeline of a Super Successful Project Part. 2 · Writing for Influence · Strategic Marketing", "DkbEFBDI": "Cursor · Building The Current AI Awareness Cycle · AI Automation", "LjQsq9C8": "Back In Vercel · Building The Current AI Awareness Cycle · AI Automation", "GsM5Mjkk": "Metadata · Building The Current AI Awareness Cycle · AI Automation", "nbjnnQSi": "Website Code Review · Website Engine Optimizations · AI Automation", "BitpU5y9": "Measurement · WEO · AI Automation", "eYc0AuQE": "Custom Unsubscribe · Backend Email Automation · AI Automation", "JlVREmr7": "Setups & Warm-Up Part 1 · Outreach Engine - Written Pathway · AI Automation", "Buqhb2Ij": "Booking CRM Planning · Backend Booking CRM · AI Automation", "jUr8cr0P": "Stripe Plan · Processing Payments · AI Automation", "tmGQWDH0": "How-to Migrate A Website Without Killing Traffic · Build-With-Me Workshops · AI Automation", "DruFs8PM": "Google Analytics & UI Design · Build-With-Me Workshops · AI Automation", "bnMfjCpP": "Finding Business With Gemini · The Lean Mean Lead Finder Machine · AI Automation", "XiV0bImT": "Google Places API · Troubleshooting Your First AI System · AI Automation", "hyPcJJpW": "Validate Emails · Lean Mean Lead Finder Machine: Finding Persons · AI Automation", "nlun6CvF": "Loop Items · The Lean Mean Lead Finder Machine · AI Automation", "pxc0C958": "No Emails Found! · The Lean Mean Lead Finder Machine · AI Automation", "WeGOs99b": "Outreach #1 Email X · Outreach Engine - Written Pathway · AI Automation", "NxPwYXua": "Follow-up #4 Email X · Outreach Engine - Written Pathway · AI Automation", "s3Wbjw78": "Reply Branches · Outreach Engine - Introduction · AI Automation", "djbTXA5U": "Subject Line · Outreach Engine - Written Pathway · AI Automation", "hvcj0D2C": "Build Your Own Outreach & Copy Check Tool · Previous AI Awareness Cycles · AI Automation", "rZvcYx40": "The Call State Engine · Outreach Engine - Call Pathway · AI Automation", "waxH48FI": "Post-Call Follow Through · The Decision Call · AI Automation", "vnigEOnG": "GET PAID NOW 💰 · Strategic Marketing", "qfoPeG62": "Vendor Risk & Email Security · Previous AI Awareness Cycles · AI Automation", "XXNjhRAM": "Claude E-commerce · Previous AI Awareness Cycles · AI Automation", "UPb4iIxy": "Voice to Invoice Creator · Previous AI Awareness Cycles · AI Automation", "QVxNjMuR": "Speed Monitoring · Previous AI Awareness Cycles · AI Automation", "YctmS3iZ": "AI Inspector That Roasts Any Page · Build-With-Me Workshops · AI Automation", "K4guyxQH": "Building A Property Listing Platform · Previous AI Awareness Cycles · AI Automation", "I85R6hkK": "Building A Customer Profiling Algorithm For An E-Commerce Store · Previous AI Awareness Cycles · AI Automation", "M6IkHr49": "Build An AI E-Commerce Store With Me · Previous AI Awareness Cycles · AI Automation", "mBKmbAf3": "Logistics - PWA & Driver App · Previous AI Awareness Cycles · AI Automation", "lA9VGaNT": "Lead Capture Customer Support Appointment Setting Agents · Previous AI Awareness Cycles · AI Automation", "iJAXvjbZ": "Build A Custom Outreach Tool (Paid) · Previous AI Awareness Cycles · AI Automation", "B8AaLbl6": "Automated AI Outreach · Previous AI Awareness Cycles · AI Automation", "F0P3yCiK": "Specialized Agent Skills · Previous AI Awareness Cycles · AI Automation", "n59XOLgp": "Sell Me This Pen · Everything Is Sales · AI Automation", "jwarKBxg": "Method To The Madness · The Lean Mean Lead Finder Machine · AI Automation", "lX9YlG3M": "Loops For Agentic Systems · AI Workshops · AI Automation"}"""
SOZ_JSON = r"""{"jn2JStve": "A target market definition that skips the emotional layer gives you nothing to write with.", "H8bobrFE": "Rewriting an ad after one day is panic dressed as strategy.", "D3O2L41m": "If you can make a page convert, the world is yours.", "e5bkcnDJ": "Combine Traffic + Conversion … Website redesign (without traffic)", "dwFJ4cP7": "one project type for one business type successfully. … you can make mid-six figures for yourself very, very quickly.", "O77lZXzD": "the bigger this, the distance is between the threshold and the actual level, the bigger that is, the easier the sale", "JyW8M2wX": "We earn access, not replies. We protect reputation. At scale,", "SJ9l98kf": "That is not a pitch. That is a paper trail.", "qfuuvKcC": "AI can do almost a hundred percent of the work. The brain power really comes from the implementation plan.", "RKa68Y2a": "Surface first. Meaning second.", "jmTJB6AG": "you're buying the data.", "SiMKdsr2": "You have to give them a reason why your version of that mechanism is better than everyone else's.", "zwJyUuIr": "If you mismatch, there's no connection.", "aLuvVaV9": "they're gonna pay for that budget, not you.", "IcFneFCE": "What we did → What we learned → Next move", "Bodmxk4H": "never have them pay you hourly.", "QaqyxM6Q": "None of the things I'm talking about today will fix a bad product.", "y7Od6Ha0": "Diagnosis earns the right to propose. … And buyers don't fund guesses.", "TBhS34km": "Check the code base, don't code.", "fibPdlDw": "In timeframe, we go from before to after measured by metric.", "y4NFj4Nv": "if it's not written, it will be assumed.", "UlyZHxIs": "you are not really a beginner. You're not like new at this. You are a rising star. … You need to believe that you are just simply early.", "oriy7qVC": "since we are in a post truth world where you can fake testimonials and people see fake testimonials all the time, everything else has to be perfect.", "hdeDjMxG": "the biggest lever that is limiting your ability to make money is your previous track record.", "KE0PTJka": "better leads, not more leads.", "01M1W064": "AND THE PHONE RINGS, WHAT ACTUALLY HAPPENS?", "uhgWRc4g": "They buy a simple process that sounds inevitable.", "FKndB1AL": "pricing never moves down because of the pressure.", "xcjCJlOG": "Sell the direction, build the destination after.", "HodNXn88": "Money doesn't start at the sales call. Money starts with access.", "01M2DHQV": "AND AN OBJECTION NAMED BEFORE IT HAS TO BE RAISED IS NEVER AN OBJECTION. … IT'S JUST INFORMATION.", "ormd8kWA": "The auditor flags: the builder fixes • the auditor re-checks.", "UXM1QkBn": "people don't commit to big, they commit to clear", "ahzoaYx8": "They wanted the decision made for them.", "VD3XtFoP": "No back end, no email systems, no dashboards, no integrations, just structure, layout and design logic.", "jIrinAUP": "testing means do nothing.", "kETG9fgX": "a compounding asset", "biCkn4qo": "What does the platform want", "tgbi10vb": "SEO makes you discoverable. AEO makes you answer-ready, GEO makes you citation-ready.", "XWobK9US": "You don't build a product, you install a system.", "XJUqWH34": "Proof is best. Proxies are acceptable. Lying is never allowed.", "iSi7sGMF": "handling is weak. I like to demolish", "dkgzCY1z": "Does it sound super salesy? … Does it sound super generated by AI?", "xStRR0oy": "Clarity over comfort always.", "M99JxKgy": "hungry, fast, high margin, accessible, ready to grow … they also need to have some budget", "TK8v52Wh": "It's easy to market good products. … It's almost impossible to market bad products.", "yyEb2XrU": "Proposals don't close deals. Decisions close deals.", "Qd21eHXY": "Price the transformation, not the time.", "FDoOKmmI": "Keeps NSN_MEBROOK URL (and any future secrets) out of the client.", "Moik1rgW": "not everyone likes to use an email app directly from a website.", "rRE438X3": "buyers do not buy effort. They buy relief, certainty, a result.", "UIW8S9SA": "A buyer is a person inside the business who has three powers.", "X6bW5BcZ": "LONG OFFERS ARE EARNED. SHORT OFFERS IS WHAT GETS YOU IN THE DOOR.", "HK7J3lxd": "Don't try and reinvent the wheel.", "RPM72U4M": "Did I capture it right?", "ev343gwu": "If you don't control the first 60 seconds, you spend the next 30 minutes trying to get it back.", "kpOkVpSC": "you're not selling AI. You're selling relief from a specific pain.", "B7qro138": "sellers who can quantify don't convince. They reveal.", "n69uvLa0": "The businesses ranking in the top 3 of Google Maps in the area for core services", "HtOZxJJZ": "They don't say we need AI. They say we need a better website.", "MT1mRaWD": "When you're fully booked and turning people away, the price is too low.", "gRINE67S": "Confirm, clarify, and remind before they have a reason to cancel.", "e6OEMSgt": "Build the follow-up before buying more ads.", "I8Lbr9v6": "negative  reviews  are a gold mine", "Fmh06z0L": "You need to engineer the right experience for the buyer, not just wing it and guess.", "reNTvFS0": "We run cadence, not emotion.", "a0GjG6td": "You can't say \"the Al did it\". Your company deployed it.", "01M1A5A5": "We gave the price after the scope.", "jSy62WVo": "typically the payouts are scheduled for 7 to 14 days after successfully receive the first payment.", "CaXfxjW8": "i recommend you only really look at it when you have at a minimum 50 to 100 page views", "kzmbhxdm": "never answer an unclear objection.", "01M0YYWE": "You spend 80 time thinking about it and creating the implementation plan. … 20% of your time working on it with code.", "noaZRG23": "So the edge function wasn't deployed despite the code being written.", "dFxpd4DJ": "A model that's already been downloaded can't be blocked by any government.", "SLN0hHMw": "You do not want to send traffic straight to their homepage - that kills conversions.", "RjZ0GTHJ": "Priority is not what they say. Priority is what they do.", "ilfPMKyL": "You removed the soil they grow in.", "FgQyJrmB": "which of those do you want to do", "AbonXM16": "do you know anyone who owns a business who'd like some free help with their marketing?", "x4IuPyAu": "you're in the people business.", "iycsZcQC": "Generalists struggle. Specialists get paid.", "NkXbL0T5": "Only 12 inspection slots left this week"}"""

import pathlib, json, re, sys, os
import ka22_yol as K22   # KA22: taşınan eski sayfa old/ altında
KUR = pathlib.Path(__file__).resolve().parent
# Çıktı: argüman ya da RECLA_HEDEF/robots.html (README'deki ortam değişkeni; önce yok sayılıyordu, 5. tur denetçi
# RECLA_HEDEF ile koşturup depo köküne yazdı).
if len(sys.argv) >= 2:
    CIKTI = pathlib.Path(sys.argv[1])
elif os.environ.get("RECLA_HEDEF"):
    CIKTI = K22.yol(os.environ["RECLA_HEDEF"], "robots.html")   # KA22 + EK 14: _arsiv/old/robots.html
else:
    raise SystemExit("kullanım: python3 kur_r.py <cikti/robots.html>  ya da  RECLA_HEDEF=<dizin> python3 kur_r.py")
CSS = (KUR / "ortak.css").read_text(encoding="utf-8")   # sessiz değiştirme yok: kaynak CSS basılan CSS'tir
KIMJS = (KUR / "kimlikler3.js").read_text(encoding="utf-8")
# Ölçülmüş ders adları (22 Eyl 2026, F6 Adım 0): `Bilinc/kartlar/<alan>/<kimlik>.md` ilk satırından okundu
# (`scratchpad/kimlik_adlari.py`), uydurulmadı. Yalnız KIMLIK_JSON'da OLMAYAN kimlikler; var olan küratörlü adlar korunur.
KIMLIK_EK = {
 "01KYKP0G1B7BG3643KVPC13X56": "Ways to Find Clients for SMM · Email Marketing Monetization · Profit Systems",
 "01KYKP0G1C7GDA3JZY8Q6QQEM0": "Steps 1-2: Analysis & Understanding · Build First Offer · Profit Systems",
 "01KYKP0G1Z2W8PJ6R843NSP55A": "How to Turn Testimonials into Emails With AI · Engaging Content · Profit Systems",
 "01KYKP0G1Z4QM7GP9PXJ7RCS6N": "What is an Email Campaign? · Email Marketing · Profit Systems",
 "01KYKP0G1Z5D866T51F9W6PRVA": "How to Transfer Ownership of the Carrd Page · Work Fulfillment · Profit Systems",
 "01KYKP0G1ZCNZW18MFDGG99JAD": "What Makes a Successful Email List · Sending Emails · Profit Systems",
 "01KYKP0G1ZGQG1JBXVJ19XRHGY": "How to Overdeliver · Landing Page Builder · Profit Systems",
 "01KYKP0G1ZW52501KF6JB523H8": "How to Price Your Landing Page Service · Work Fulfillment · Profit Systems",
 "01KYKP0G1ZZ7DKGTMMHPXRB3D7": "How to Identify Problems on a Landing Page · Work Fulfillment · Profit Systems",
 "01KYKP0G226AXYM7Z35Q804YRN": "Part 1: Instagram Lead Scraper Modules 0 to 9 · Instagram Lead Scraper · Profit Systems",
 "01M0TQ9YAACKRPRNQSFG1SJ1HN": "Craft Your Offer - Part 3 · Craft Your Offer · Profit Systems",
 "01M0TQDHPF41A79PKSZJFXQ0W4": "Build Your LP - Part 2 · Claude Code Masterclass · Profit Systems",
 "01M0TQE13BVPH5V7D2EETKW4KY": "Build Your LP - Part 3 · Claude Code Masterclass · Profit Systems",
 "01M0TQER954B12GZPNR0K228JT": "Build Your LP - Part 4 · Claude Code Masterclass · Profit Systems",
 "01M0TQFBZYER9W5JSWEFADKA69": "Build Your LP - Part 5 · Claude Code Masterclass · Profit Systems",
 "01M0TQGYYMDBQXXVBNE8J3BB46": "Build Your LP - Part 7 · Claude Code Masterclass · Profit Systems",
 "01M0TQHGA891R175Y8RMWC1Q5B": "Build Your LP - Part 8 · Claude Code Masterclass · Profit Systems",
 "01M0TQJQNTGJHSKVHM4EHPJH5P": "Deploy Your LP - Part 1 · Deploy Your LP · Profit Systems",
 "01M0TQKCS0HAHSPQ3SRSGVNGZ5": "Deploy Your LP - Part 2 · Deploy Your LP · Profit Systems",
 "01M0TQYAQ1GEFZKBXNRQXMPNVV": "Trend Niche Radar · Live Calls · Profit Systems",
 "01M0TR2ZJVYBQAS4THT9VP96ZG": "Personal Graphic Designer · Live Calls · Profit Systems",
 "FA7aQZyU": "High Ticket Closing 05: Ask the Right Questions · High Ticket Closing · Business Mastery",
 "PKWwZ0FG": "Sales Mastery: 20 - Opening the Call · Phase 2 · Business Mastery",
 "RpEZoTy4": "Sales Mastery: 25 - PAS Formula · Phase 2 · Business Mastery",
 "XP1TXK4r": "Sales Mastery: 23 - Getting Commitment · Phase 2 · Business Mastery",
 "ZxsnZoDY": "Google Sheets & Google Drive · Lean Mean Lead Finder Machine: Using Google To Find Business · AI Automation",
 "aX80eBu0": "Sales Mastery: 28 - It costs too much · Phase 2 · Business Mastery",
 "gHbs4M6D": "High Ticket Closing 02: High Ticket Closing is not High Ticket Closing · High Ticket Closing · Business Mastery",
 "hFhGaa4m": "Sales Mastery Phase 01: Milestones Review 8 · Milestone Reviews · Business Mastery",
 "iBfWjTFg": "Call Control · Call Control · AI Automation",
 "l3yoA0Ep": "Sales Mastery: 31 - How to close the sale · Phase 2 · Business Mastery",
 "lmoh62rA": "Sales Mastery: 18 - Milestones · Phase 1 · Business Mastery",
 "mclubWq1": "Sales Mastery: 4 - Numbers Game · Phase 1 · Business Mastery",
 "n5sxiqNq": "No Show Recovery · The Three Pathways · AI Automation",
 "oojHJv6P": "Sales Mastery: 13 - Prospecting Methods · Phase 1 · Business Mastery",
 "wCpfDtN8": "High Ticket Closing 04: Find the Pain - Sell the Need · High Ticket Closing · Business Mastery",
 # 24 Eyl (robots-canli): "Canlı hareket" bölümünün varlık çipi; ad kimlik_ekle.py'nin karttan okuduğu adla aynı.
 "zuZSOozp": "The Power Of Showing Up · The Future Is Now! · AI Automation",
 # 25 Eyl (robots-envanter): kadro katmanı 0'da "6. Robot" (dış göz) çipi; kaynak marka/KARAR-logo-pil.md "OULS5Fpu:60-63".
 # Ad kimlikler3.js RC_KIMLIK ile ve kartın ilk satırıyla (strategic-marketing/OULS5Fpu.md) aynı.
 "OULS5Fpu": "Design Mini Course · Strategic Marketing",
 # 1 Eki (C6, canli-sistem satırı): adlar kimlik_ekle.py'nin karttan kimlikler3.js'e yazdığıyla birebir (elle ad yok).
 "z6R1RS6r": "What Are You Installing? · What Is Installing The Current AI Awareness Cycle? · AI Automation",
 "Wxi5vXCh": "Booking CRM Introduction · CRM = Customer Relationship Manager · AI Automation"
}
KIM = json.loads(KIMLIK_JSON)
for _i, _a in KIMLIK_EK.items():
    KIM.setdefault(_i, _a)

# Kart dosyalarından ölçülen modül adları ham yol adlarıdır ("Previous AI Awareness Cycles" gibi).
# Sözlüğün küratörlü biçimine indirilir: ya kısa ve anlaşılır bir ad, ya hiç. Ders ADI hiç değişmez.
MODUL_SADELES = {
 "Outreach Engine - Written Pathway": "Outreach Engine", "Outreach Engine - Call Pathway": "Outreach Engine",
 "Outreach Engine - Introduction": "Outreach Engine", "The Lean Mean Lead Finder Machine": "Lead Finder",
 "Lean Mean Lead Finder Machine: Finding Persons": "Lead Finder", "The Decision Call": "Decision Call",
 "Backend Booking CRM": "Booking CRM", "Backend Email Automation": "Email Automation",
 "Processing Payments": "Payments", "Website Engine Optimizations": "Website Engineering",
 "Project Management": "Project Management", "WEO": "Website Engineering",
}
MODUL_AT = {"Previous AI Awareness Cycles", "Building The Current AI Awareness Cycle", "Build-With-Me Workshops",
            "Troubleshooting Your First AI System", "Strategic Marketing Bootcamp", "Writing for Influence",
            "AI Workshops", "Everything Is Sales", "Archived Content"}

def sadelestir(ad):
    parcalar = [x.strip() for x in ad.split("·")]
    if len(parcalar) == 3:
        modul = parcalar[1]
        if modul in MODUL_AT:
            parcalar = [parcalar[0], parcalar[2]]
        else:
            parcalar[1] = MODUL_SADELES.get(modul, modul)
    return " · ".join(parcalar)

KIM = {i: sadelestir(a) for i, a in KIM.items()}
SOZ = json.loads(SOZ_JSON)
# Söz sözlüğü öteki sayfalarla aynı olsun (F7b · öz-denetim 7. tur Y10): kimlikler3.js'teki RC_SOZ'da olup burada olmayan
# sözler eklenir. Ortak girişlerde fark 0 ölçüldü; yeni çip (ör. qSMgFypg) /robots'ta da sözüyle açılır. Kaynak tek yönlü:
# kimlikler3.js kazanır, burada elle söz yazılmaz.
_RC_SOZ = re.search(r"window\.RC_SOZ = (\{.*?\});\n", KIMJS, re.S)
if not _RC_SOZ:
    raise SystemExit("kur_r: kimlikler3.js'te RC_SOZ okunamadı. BASILMADI")
SOZ.update(json.loads(_RC_SOZ.group(1)))
DAVRANIS = KIMJS.split("};", 2)[2]  # iki sözlükten sonraki IIFE (davranış aynen korunur)

# TEK ÖLÇÜM KAYNAĞI: kur_ortak.olcum(). Kendi olc()'si kaldırıldı; üç sayfa (/ · /yatirimci ·
# /robots) artık AYNI fonksiyondan basılıyor. Kapılar da oraya taşındı: bitmiş külliyat kart
# sayısı kayıtla tutmazsa ve kurulu skill sayısı kayıtla tutmazsa üretici DURUR.
sys.path.insert(0, str(pathlib.Path(__file__).parent))
# kur_ortak içe aktarılırken robot KÜME KAPISI koşar (KAYIT_AD · KAYIT_BASLIK · ROL ↔ diskteki KIMLIK.md); kayma varsa
# /robots da basılmaz (öz-denetim 6. tur Y2: önce yalnız kur_log duruyordu, bu üretici rc=0 ile eksik kadro basıyordu).
from kur_ortak import (OLCUM as O, mufredat_metni, css_kapisi, hareket_kapisi, JS_ISARET,
                       kayit_bag, ld_kurum, kunye, kunye_kapisi, terim_kapisi, k51_kapisi)

KART = O["kart"]
KART_BITEN = O["kart_biten"]
KART_SUREN = O["kart_suren"]
# KADRO ENVANTERİ (25 Eyl, robot/robots-envanter). Kullanıcı (25 Eyl, birebir): "robot sayisini yanlis soyluyon sirf benim bildigim 15
# tane robot var sen siteye 3 yazmissin". "3" = şema bölümlerinin sayısıydı (@@ROBOT@@ = grup sayısı), "Üç robot, iki üst rol" elle
# yazılmıştı. Robot, asistan robot, oturum, sistem, araç ve kaynak alanı sayıları artık tools/kur/envanter-son.json'dan
# (envanter.py'nin basılı son ölçümü; yoksa ya da kapıdan geçmezse sayfa BASILMAZ). Öteki sayılar (kurulu sistem, kaynak kaydı,
# kart, günlük sayıları) kesit/olcum() tanımında kalır: iki ölçümün saati sayfada ayrı ayrı yazar.
import kur_kadro as _KD
ENV = _KD.oku()
# Kalıcı robotlar (fiş 20260929-1836 Aşama 2; kullanıcı 29 Eyl 17:58 "live olmaliyiz her salise guncellenmeli"): tepe pano + 18 kalıcı
# robot kartı + canlı nabız, kadro tepesinin HEMEN ALTINDA (sıra kapısı: tepe dörtlüsünün önünde robot adı 0). Veri robots/kalici.json +
# robots/pano.json (tools/robot/kalici.py · pano.py; kendi ölçüm anlarıyla, kesitten bağımsız). Kapı tools/robot/sayfa.py bolum_kapisi.
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "robot"))
import sayfa as _KS
KALICI = _KS.veri()
ENS = ENV["sayilar"]
ENV_TR, ENV_EN = _KD.uzun(ENV["an"]), _KD.uzun(ENV["an"], True)
_IS_ILK = min(x["ilk"] for x in ENV["gorev_robotlari"] if x.get("ilk"))   # K59d: işlerin başlangıcı (envanter)
_t = _KD._t(_IS_ILK)
_IS_ILK_TR, _IS_ILK_EN = "%d %s %d" % (_t.day, _KD.AY_UZUN[_t.month], _t.year), "%s %d, %d" % (_KD.AY_UZUN_EN[_t.month], _t.day, _t.year)
_ENV_ASISTAN = {s: _KD._toplam(v) for s, v in ENV["asistan"].items()}
# Onarım O9 (denetim 30 Eyl): tepe kutusu '0 müşteri sonucu' elle yazılıydı; artık envanterin müşteri defteri ölçümünden
# (envanter.py musteri_parcalari → Robotlar/motor/musteri_defteri.py, tek kaynak) ödeyen müşteri sayısı, envanterin anıyla.
_ODEYEN = next((p["sayi"] for e in ENV.get("ek", []) if e.get("id") == "musteri" for p in e.get("parca", []) if p.get("id") == "odeyen"), None)
if not isinstance(_ODEYEN, int):
    raise SystemExit("kur_r: envanterde ödeyen iş ortağı ölçümü yok (ek.musteri.odeyen). BASILMADI")
# Okuması süren alanlar AD AD basılır (23 Eyl, terim-kaynak-izi): sayaç "175 Business Mastery kartı" diyordu, oysa 175 =
# Business Mastery 98 + Profit Systems 77 (disk, 23 Eyl 05:0x). Adı bilinmeyen yeni alan klasörü gelirse sayfa BASILMAZ.
from kur_ortak import IZ_ALAN
_SUREN = [(IZ_ALAN[a][0], n) for a, n in sorted(KART_SUREN.items(), key=lambda x: -x[1]) if n and a in IZ_ALAN]
if len(_SUREN) != sum(1 for n in KART_SUREN.values() if n):
    raise SystemExit("kur_r: okuması süren alanlardan birinin adı IZ_ALAN'da yok: %r. BASILMADI" % KART_SUREN)
# 24 Eyl (canli-duzeltmeler öz-denetim B1 · 4. tur): kur_ortak'ın damgası yalnız SKILL.md + kart mtime'ından geliyor, oysa bu
# sayfa koşu dizinlerini de sayıyor; yeniden basımda "23 Eylül 16:11" kaldı, sayılan en yeni koşu 24 Eyl'di. mtime'a geçmek de
# yetmedi: günlükler (kur_log) koşu saatini dizin ADINDAN okuyor, ad ile mtime ayrışınca (…-0350-… adlı dizin 02:53'te açıldı)
# sayfa ile günlük çelişti. Tek doğru ölçü basım anı: sayılar o an diskten sayılıyor. kur_ortak (/ ve /yatirimci) değişmez.
# 24 Eyl onarım 1 (sınayıcı KALDI, head 704241e): / ve /yatirimci de günlüklere sayı veriyor ve bas.py'den basılıyor; /robots
# bugünkü diskten basılınca sayılar onlardan ayrıştı (128 · 19 · 65 ↔ 161 · 24 · 72). Eş basım için ölçüm kökü o sayfaların
# basıldığı anın KESİTİDİR (tools/kur/kesit.py) ve RECLA_KESIT o anı verir. Damga o zaman basım anı değil kesit anıdır; iki
# cümle de "… durumu" der, bu biçim iki kipte de doğru. KESİT KAPISI: kayıt dizinlerinde ya da SKILL.md'lerde kesitten sonra
# doğan dosya ya da adı kesitten sonraki bir anı taşıyan koşu dizini varsa (kesit bugünkü diske verilmiş) sayfa BASILMAZ.
import datetime as _dt
from kur_ortak import _AY, _AY_EN, ROBOTLAR as _ROBOTLAR
def kesit_kapisi(an, robotlar=None):
    robotlar = robotlar or _ROBOTLAR
    t, ileri = an.timestamp(), []
    for q in list(robotlar.glob("*/skills/*/SKILL.md")) + [f for f in robotlar.glob("*/kayit/**/*") if f.is_file()]:
        if q.stat().st_birthtime > t:
            ileri.append(str(q.relative_to(robotlar)))
    for d in robotlar.glob("*/kayit/*"):
        z = re.match(r"^(\d{4})(\d\d)(\d\d)(?:-(\d\d)(\d\d)(\d\d)?)?(?=-|$)", d.name)   # kur_log._damga ile aynı kalıp
        if not z:
            continue
        g = _dt.datetime(*map(int, z.group(1, 2, 3)))
        if (z.group(4) and g.replace(hour=int(z.group(4)), minute=int(z.group(5))) > an) or g.date() > an.date():
            ileri.append(str(d.relative_to(robotlar)))
    if ileri:
        raise SystemExit("kur_r: RECLA_KESIT=%s ama ölçüm kökünde %d öğe kesitten sonra (ilki %s). Kesit bugünkü diske "
                         "verilmiş olabilir: önce tools/kur/kesit.py. BASILMADI" % (an.isoformat(), len(ileri), sorted(ileri)[0]))
if os.environ.get("RECLA_KESIT"):
    _SAYIM = _dt.datetime.fromisoformat(os.environ["RECLA_KESIT"])
    kesit_kapisi(_SAYIM)
else:
    _SAYIM = _dt.datetime.now()
_uzun = lambda a, ay: "%d %s %d" % (a.day, ay[a.month], a.year)
OLCUM_TR, OLCUM_EN, SAAT = _uzun(_SAYIM, _AY), _uzun(_SAYIM, _AY_EN), _SAYIM.strftime("%H:%M")
SAYIM_TR, SAYIM_EN = OLCUM_TR, OLCUM_EN
# Günlük bağlantıları bu sayfada kesit anını söyler ("(tamamı)" değil): robot satırı aynı günlüğün daha yeni sayısını basıyor.
import kur_ortak as _KO
_KO.KAYIT_KESIT = (_KD.tarih(_SAYIM.isoformat(timespec="seconds")), _KD.tarih(_SAYIM.isoformat(timespec="seconds"), True))
KULLANILAN = set()   # sayfada anılan skill yolları; sonda diskle karşılaştırılır

EK_CSS = """
.sayfa{padding-top:52px}
.hero{padding-block:6px 26px}
.hero h1{margin-bottom:14px}
.hero .alt{font-size:17px;line-height:1.55;max-width:56ch}
.aciklama{font-size:13.5px;color:var(--soluk);margin-top:14px;line-height:1.5}
.rol{background:var(--kart);border-radius:22px;padding:16px 18px;box-shadow:var(--golge);margin-top:12px}
.rol h3{font-family:var(--sans);font-size:16.5px;font-weight:600;margin-bottom:4px}
.rol p{font-size:15.5px}
.robot-bas{margin-top:6px}
.robot-ad{font-family:var(--mono);font-size:13px;letter-spacing:.02em;color:var(--vurgu-metin);background:var(--vurgu-acik);border-radius:8px;padding:3px 9px;display:inline-block}
.robot-is{font-family:var(--serif);font-size:clamp(18px,4.4vw,21px);line-height:1.45;font-weight:500;margin-top:10px}
.sayac{font-size:13px;color:var(--soluk);margin-top:8px;font-variant-numeric:tabular-nums}
.sistemler{margin-top:14px}
.sistem{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;align-items:baseline;padding:13px 0;border-top:1px solid var(--cizgi)}
.sistem .ad{font-size:16px;font-weight:600;line-height:1.35;min-width:0}
.sistem .not{grid-column:1/-1;font-size:14.5px;color:var(--soluk);line-height:1.5}
.sistem .kaynak{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:5px;margin-top:2px}
.durum{font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;border-radius:6px;padding:3px 7px;white-space:nowrap;justify-self:end}
.durum.kurulu{color:var(--iyi);border:1px solid var(--iyi)}
.durum.insa{color:var(--soluk);background:var(--cip)}
.durum.yok{color:var(--soluk);background:transparent;border:1px dashed var(--cizgi)}
.raf-bas{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px}
.raf-bas .robot-ad{font-family:var(--mono);font-size:13px}
.raf{margin-top:16px}
.raf li{margin-bottom:10px}
.raf .urun{font-weight:600}
.durustluk{background:var(--vurgu-acik);border-radius:22px;padding:18px;margin-top:16px}
.durustluk p{font-family:var(--serif);font-size:18px;line-height:1.45;font-weight:500}
.durustluk p + p{margin-top:10px}
.sifir{display:flex;flex-wrap:wrap;gap:10px 22px;margin-top:14px}
.sifir div{min-width:96px}
.sifir b{display:block;font-family:var(--serif);font-size:26px;line-height:1.1;font-variant-numeric:tabular-nums}
.sifir span{font-size:13.5px;color:var(--soluk)}
.son{text-align:center;padding-block:34px 8px}
.son .pill{width:100%;max-width:520px}
.son .altyazi{font-size:14px;color:var(--soluk);margin-top:12px}
.imza{font-size:13px;color:var(--soluk);text-align:center;margin-top:26px;line-height:1.6}
.sss details,.itiraz details{border-top:1px solid var(--cizgi);padding:4px 0}
.sss summary,.itiraz summary{list-style:none;cursor:pointer;padding:12px 0;font-weight:600;font-size:16.5px;display:flex;gap:10px;align-items:center}
.sss summary::-webkit-details-marker,.itiraz summary::-webkit-details-marker{display:none}
.sss summary::before,.itiraz summary::before{content:"+";color:var(--vurgu);font-weight:500;font-size:20px;width:18px;flex:none}
.sss details[open] summary::before,.itiraz details[open] summary::before{content:"–"}
.sss .cevap,.itiraz .cevap{padding:0 0 14px 28px;font-size:16px;line-height:1.6;display:grid;gap:6px}
@media (max-width:420px){.sistem{grid-template-columns:minmax(0,1fr)}.durum{justify-self:start;margin-top:2px}}
.lt-kap{overflow-x:auto;max-width:100%}
.lt{width:100%;border-collapse:collapse;font-size:13px;line-height:1.35}
.lt th{text-align:left;font-weight:600;color:var(--soluk);border-bottom:1px solid var(--cizgi);padding:4px 6px}
.lt td{border-bottom:1px solid var(--cizgi);padding:4px 6px;vertical-align:top;overflow-wrap:anywhere}
.lt td+td,.lt th+th{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums;overflow-wrap:normal}
.lt small{color:var(--soluk)}
.rk{margin:6px 0 0 18px;padding:0;font-size:14px;line-height:1.5}
.rk li{margin:4px 0}
.alt-bas{font-size:16px;margin:22px 0 6px}
.ek-izgara{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-top:10px}
.ek-kart{border:1px solid var(--cizgi);border-radius:10px;padding:10px;background:var(--kart)}
.ek-kart b{display:block;font-size:22px}
.ek-kart span{display:block;font-weight:600}
.ek-kart small{display:block;color:var(--soluk);font-size:12px;margin-top:4px;overflow-wrap:anywhere}
"""

class M:
    def __init__(self): self.tr = {}; self.en = {}; self.n = 0
    def s(self, tr, en):
        self.n += 1; k = "k%d" % self.n; self.tr[k] = tr; self.en[k] = en
        return '<span data-i18n="%s">%s</span>' % (k, tr)
m = M()

def k(*ids):
    for i in ids:
        assert i in KIM, "sözlükte yok: " + i
    return '<span class="kaynak">' + "".join('<code class="k">%s</code>' % i for i in ids) + "</span>"
_CIP = k   # /robots/kadro basımı için: sonda "k, t = SAY[g]" döngüsü k adını eziyor

SISTEMLER = []   # (grup, ad_tr, skill_yolu|None, kurulu)
GRUP = "?"

def grup(ad):
    """Bölüm başında çağrılır; sonraki sistem satırları bu gruba yazılır. HTML'e hiçbir şey eklemez."""
    global GRUP
    GRUP = ad
    return ""

def sistem(ad_tr, ad_en, not_tr, not_en, skill, ids):
    """skill = `Robotlar/` altındaki yol ya da None. Kurulu olup olmadığını DİSK söyler."""
    # KAYNAK İZİ KAPISI (terim-kaynak-izi, 23 Eyl): hero "Her satırın kaynak izi de yanında" der. /robots bunu yazabilen tek
    # yüzey çünkü kapısı burada: kaynak izsiz sistem satırı basılmaz (MEKANIZMA-ADI §3: "her" yalnız kapısı ölçülmüş yüzeyde).
    if not ids:
        raise SystemExit("kur_r: kaynak izsiz satır basılacaktı: %s. BASILMADI" % ad_tr)
    kurulu = False
    if skill:
        kurulu = skill in O["skiller"]
        assert kurulu, "sayfada kurulu diye anılan skill diskte yok: " + skill
        KULLANILAN.add(skill)
    SISTEMLER.append((GRUP, ad_tr, skill, kurulu))
    d = ('<span class="durum kurulu">' + m.s("kurulu", "installed") + "</span>") if kurulu else \
        ('<span class="durum insa">' + m.s("inşa ediliyor", "being built") + "</span>")
    return ('<div class="sistem"><div class="ad">' + m.s(ad_tr, ad_en) + "</div>" + d +
            '<div class="not">' + m.s(not_tr, not_en) + "</div>" + k(*ids) + "</div>")

# ADIM 0 (F6, 22 Eyl 2026 16:26 şef eki): iki uzman yerleşiminden gelen 34 “inşa ediliyor” satırı.
# Kaynak (veri, kod değil): `Bilinc/kampus/business-mastery/SALES-MASTERY-yerlesim.md` §3.2 (12 satır: organized 7 · systemized 5)
#   ve `Bilinc/kampus/profit-systems/SITE-ALT-KUMESI-yerlesim.md` §3.2 (22 satır: organized 6 · optimized 14 · systemized 2).
# Hiçbirinin diskte SKILL.md'si yok → skill=None, durum diskten “inşa ediliyor”. Metin TR kaynaktan birebir; EN çevirisi bu dosyada.
# Yerleşim hükmü değişirse satır burada düzeltilir (veri), kod değil. Beklenen toplam: organized 22 · optimized 24 · systemized 13 = 59.
EK_SATIRLAR = {
 "organized": [
  ("Teşhis soruları", "Diagnosis questions",
   "Sana bir şey önerilmeden önce dokuz soru sorulur: neden bugün, şimdiye kadar nasıl idare ettin, denediklerinden ne işe yaradı, düzelmezse ne olur. Cevaplar senin kendi cümlelerinle kaydedilir.",
   "Before anything is proposed to you, nine questions are asked: why today, how you have managed so far, what worked among the things you tried, what happens if it isn't fixed. The answers are recorded in your own words.",
   None, ["FA7aQZyU", "y7Od6Ha0"]),
  ("Acının ölçüsü", "The measure of the pain",
   "Küçük görünen bir aksaklık sıfırla on arasında bir yere oturtulur. Korkutma yok, yalnız soru: bu daha önce oldu mu, yedeğin var mı, olmazsa nasıl idare edersin.",
   "A glitch that looks small is placed somewhere between zero and ten. No scare tactics, only questions: has this happened before, do you have a backup, how would you cope without one.",
   None, ["wCpfDtN8", "RjZ0GTHJ"]),
  ("Görüşmenin ilk dakikası", "The first minute of the call",
   "İlk dakika baştan yazılıdır: selam, kısa sohbet, aramanın sebebi, elde ne bilgi olduğunun özeti ve “yanlışsam düzelt”. Uzayan sohbet görüşmeyi yer.",
   "The first minute is written in advance: a greeting, brief small talk, the reason for the call, a summary of what is already known, and “correct me if I'm wrong”. Small talk that runs long eats the call.",
   None, ["PKWwZ0FG", "iBfWjTFg"]),
  ("Teklifin konuşma hâli", "The spoken form of the offer",
   "Teklifin sesli hâli sorunu senin cümlelerinle açar, seçenekleri eler ve beş dakikada, en çok onda biter.",
   "The spoken offer opens the problem in your own words, narrows the options, and ends in five minutes, ten at most.",
   None, ["RpEZoTy4", "X6bW5BcZ"]),
  ("İtiraz karşılığı", "Answering the objection",
   "“Pahalı” denince önce soru olarak geri verilir ve susulur. Sonra hemfikir olunur, sonra yalnızlaştırılır: bunun dışında seni durduran başka bir şey var mı.",
   "When you say “too expensive”, it is first handed back as a question, followed by silence. Then it is agreed with, then isolated: apart from this, is there anything else stopping you.",
   None, ["aX80eBu0", "kzmbhxdm"]),
  ("Aramaya çıkma sınavı", "The exam before calling",
   "Telefonu eline almadan önce üç parça istenir: kimi arayacağın, iyi iş ortağını neyden tanıyacağın (en az beş şey) ve otuz saniyelik tanıtımın. Kaydı bir insan dinler ve hükmü o verir.",
   "Before picking up the phone, three pieces are required: who you will call, how you will recognise a good client (at least five signs), and your thirty-second introduction. A human listens to the recording and gives the verdict.",
   None, ["lmoh62rA", "ormd8kWA"]),
  ("Tek görüşmede biter mi", "Does it close in one call",
   "İşin büyüklüğü ve karar süresi baştan ölçülür: küçük iş tek görüşmede kapanır, büyük iş çok adım ister.",
   "The size of the deal and the decision time are measured up front: a small job closes in one call, a big one takes several steps.",
   None, ["gHbs4M6D", "FKndB1AL"]),
  ("Teklifin ilk kaydı", "The first record of your offer",
   "Teklifini anlatman yeter: birkaç dakika serbestçe konuşursun, o konuşma dokuz başlıklı bir karar dosyasına çevrilir. Emin olunamayan isimler işaretlenir ve sana sorulur, eksik kalan yerler gizlenmez, ayrı bir başlık altında açıkta durur.",
   "Describing your offer is enough: you talk freely for a few minutes, and that talk is turned into a nine-part decision file. Names that can't be confirmed are flagged and asked back to you; gaps aren't hidden, they sit in the open under their own heading.",
   None, ["01M0TQ9YAACKRPRNQSFG1SJ1HN", "X6bW5BcZ"]),
  ("Paket kademeleri", "Package tiers",
   "Üç kademe olur: keşif, orta paket, üst paket. Ücretsiz ilk iş yok: ilk vaka Recla’nın kendi sitelerinin zinciridir, öncesi ve sonrası ölçülerek yazılır. Her kademenin içinde ne olduğu sayıyla yazılır: kaç düzeltme, kaç sayfa, hangi destek. Teslim süresi baştan net söylenir ve iş mümkünse erken teslim edilir.",
   "There are three tiers: a discovery, a middle package, a top package. There is no free first job: the first case is the chain of Recla’s own sites, with the before and after measured. What each tier contains is written in numbers: how many revisions, how many pages, which support. The delivery time is stated clearly up front, and the work is delivered early when possible.",
   None, ["01KYKP0G1ZW52501KF6JB523H8", "CaXfxjW8"]),
  ("Hizmet paketinin kurulması", "Building the service package",
   "İlk görüşmede sekiz şey sorulur: hedef, kitle, bugünkü durum, bütçe, rakipler, şu an ne işe yarıyor. Cevaplar kapsamı yazar; fiyat kapsamdan sonra, iki ya da üç seçenekle verilir. Trafik ya da satış getirmeyen kalem pakete girmez.",
   "Eight things are asked in the first call: the goal, the audience, today's situation, the budget, the competitors, what works right now. The answers write the scope; the price comes after the scope, as two or three options. Nothing that brings neither traffic nor sales goes into the package.",
   None, ["01KYKP0G1C7GDA3JZY8Q6QQEM0", "e5bkcnDJ", "FgQyJrmB", "01M1A5A5"]),
  ("Kanıt disiplini", "Proof discipline",
   "Sana “çalışıyor” denmez, ölçüm gösterilir. Görünmeyen bir davranış doğrulanamıyorsa geçici olarak zorlanır, sayıyla ölçülür, sonra o geçici kod geri alınır. Ölçüm tuhaf bir sonuç verdiyse önce ölçümün kendisi sorgulanır.",
   "You're not told “it works”; you're shown the measurement. If an invisible behaviour can't be verified, it is forced temporarily, measured in numbers, then that temporary code is removed. If a measurement gives a strange result, the measurement itself is questioned first.",
   None, ["01M0TQER954B12GZPNR0K228JT", "ormd8kWA"]),
  ("Teslim öncesi son okuma", "The final read before delivery",
   "Sayfa sana gönderilmeden önce bir kez de gözle okunur: yazım, her butonun gerçekten çalışması, doğru fiyatı göstermesi, masaüstü ve telefon ayrı ayrı. Bu okumayı sayfayı yapan robot değil, ayrı bir denetçi yapar.",
   "Before the page is sent to you it is read once more by eye: spelling, every button actually working, the right price showing, desktop and phone separately. A separate auditor does this reading, not the robot that built the page.",
   None, ["01KYKP0G1ZZ7DKGTMMHPXRB3D7", "ormd8kWA"]),
  ("Araştırma turu", "The research round",
   "Bir konu dört ila altı alt başlığa bölünür, her başlığa beş sekiz gerçek örnek linkiyle toplanır, tekrar eden örüntü çıkarılır. Kitle yaşına göre değil, ne istediğine göre tarif edilir. Maliyeti baştan ölçülür.",
   "A topic is split into four to six sub-headings, five to eight real examples are collected for each with their links, and the recurring pattern is drawn out. The audience is described by what it wants, not by its age. The cost is measured up front.",
   None, ["01M0TQYAQ1GEFZKBXNRQXMPNVV", "I8Lbr9v6"]),
 ],
 "optimized": [
  ("Sayfanın bölüm sırası", "The page's section order",
   "Üst bölüm üç iş yapar: vaat, anında güven, tek net eylem. Altında sıra sabittir: sorun, çözüm, faydalar, nasıl işliyor, kanıt, teklif, itirazlar, sık sorulanlar, son çağrı. Sayfa üç soruyla kabul edilir: beş saniyede ne, kime ve hangi tık net mi.",
   "The top section does three jobs: the promise, instant trust, one clear action. Below it the order is fixed: problem, solution, benefits, how it works, proof, offer, objections, common questions, final call. The page is accepted with three questions: within five seconds, is it clear what, for whom, and which click.",
   None, ["01M0TQE13BVPH5V7D2EETKW4KY", "VD3XtFoP"]),
  ("Metnin satan hâli", "The copy that sells",
   "Kaba metin bölüm bölüm yeniden yazılır. Fayda satırları senin sonucunla başlar, “böylece…” testinden geçer; “biz” dili “sen” diline çevrilir. Hiçbir değişiklik sana gösterilmeden dosyaya yazılmaz: önce hâli, sonra hâli ve gerekçesi yan yana durur.",
   "The rough copy is rewritten section by section. Benefit lines start with your outcome and pass the “so that…” test; “we” language becomes “you” language. No change is written to the file before you see it: the before, the after and the reason sit side by side.",
   None, ["01M0TQER954B12GZPNR0K228JT", "fKqscbp8"]),
  ("Tasarım yönü", "Design direction",
   "Beğendiğin üç beş siteyi verirsin; oradan metin ya da görsel değil, yalnız yerleşim, boşluk ve yazı ritmi alınır. Senin logon ve rengin çapadır, çatışma olursa uzlaştırma önerilir. Çıkan tasarım kararları tek bir dosyada toplanır ve koda geçilmeden önce onayına sunulur.",
   "You name three to five sites you like; only layout, spacing and type rhythm are taken from them, not copy or images. Your logo and colour are the anchor; if there's a clash, a reconciliation is proposed. The resulting design decisions are gathered in one file and put to you for approval before any code.",
   None, ["01M0TQDHPF41A79PKSZJFXQ0W4", "DruFs8PM"]),
  ("Son cila", "The final polish",
   "Sayfa önce telefonda düzeltilir, sonra masaüstünde. Taşan her yer, küçük kalan her dokunma alanı, okunmayan her punto teker teker ölçülür. Hareket varsa ölçülüdür ve hiçbir koşulda içeriği gizleyemez: animasyon hiç çalışmasa bile yazı yerinde durur.",
   "The page is fixed on the phone first, then on desktop. Every overflow, every tap target that's too small, every unreadable font size is measured one by one. Any motion is restrained and can never hide content: even if the animation never runs, the text stays in place.",
   None, ["01M0TQFBZYER9W5JSWEFADKA69", "D3O2L41m"]),
  ("Formdan gelen kutusuna", "From the form to the inbox",
   "Ziyaretçi dört alan doldurur (ad, e-posta, şirket, bir eleyici soru); gizli alan ve hız sınırı yığın gönderimi eler.",
   "The visitor fills in four fields (name, email, company, one qualifying question); a hidden field and a rate limit screen out bulk submissions.",
   None, ["01M0TQGYYMDBQXXVBNE8J3BB46", "Buqhb2Ij"]),
  ("Bulunurluk ve erişilebilirlik kapısı", "The findability and accessibility gate",
   "Yayından önce başlık sırası, görsel karşılıkları, sayıyla raporlanan renk karşıtlığı ve klavye erişimi ölçülür; sahte puan işaretlemesi eklenmez.",
   "Before launch, heading order, image alternatives, colour contrast reported in numbers, and keyboard access are measured; no fake rating markup is added.",
   None, ["01M0TQHGA891R175Y8RMWC1Q5B", "kETG9fgX"]),
  ("Kendi adresinde yayın", "Publishing at your own address",
   "Sayfa senin adresinde yayına çıkar ve kod senin kalır. Dışarı çıkmadan önce gizli bilgiler üç ayrı yöntemle aranır: kural gerçekten çalışıyor mu, gönderilecek dosyaların içinde gizli dosya var mı, dosyaların içinde gerçek bir anahtar geçiyor mu. Üçü de temiz değilse gönderilmez.",
   "The page goes live at your address and the code stays yours. Before anything leaves, secrets are searched for in three separate ways: does the rule really work, is there a hidden file among the files to be sent, does a real key appear inside the files. If all three aren't clean, nothing is sent.",
   None, ["01M0TQJQNTGJHSKVHM4EHPJH5P", "LjQsq9C8"]),
  ("Haftalık düzeltme turu", "The weekly fix round",
   "Son iki haftanın verisiyle tek değişiklik denenir; düşüşte üç olasılık sıraya dizilir, yeterli ziyaret olmadan hüküm verilmez.",
   "One change is tried with the last two weeks' data; on a drop, three possibilities are ranked, and no verdict is given without enough visits.",
   None, ["01M0TQKCS0HAHSPQ3SRSGVNGZ5", "D3O2L41m"]),
  ("Hazır örnek ve ilham defteri", "The ready example and the inspiration book",
   "Tek alana tek hazır örnek konuşmadan önce bekler; sana özel örnek ancak ilgi gösterdikten sonra yapılır.",
   "One ready example per field waits before any conversation; an example made for you comes only after you've shown interest.",
   None, ["01KYKP0G1ZGQG1JBXVJ19XRHGY", "jwarKBxg"]),
  ("Sayfanın sana devri", "Handing the page over to you",
   "İş bitince sayfa senin hesabına geçer. Ücretsiz bir hesap açman, adresinin devir alanına girilmesi ve isteği kabul etmen yeter. Devir tek yönlüdür: kabul ettiğin anda sayfa yalnız senin hesabından açılır, o yüzden son kontrol devirden önce yapılır.",
   "When the work is done, the page moves to your account. Opening a free account, entering your address in the transfer field and accepting the request is enough. The handover is one-way: the moment you accept, the page opens only from your account, so the final check happens before the handover.",
   None, ["01KYKP0G1Z5D866T51F9W6PRVA", "ZxsnZoDY"]),
  ("Elindeki içerikten e-posta", "Email from the content you already have",
   "Yeni konu aranmaz; elindeki referans ve en çok ilgi görmüş paylaşım mektuba çevrilir, onayın olmadan gönderilmez.",
   "No new topic is hunted for; the testimonial you already have and your most engaging post are turned into a letter, and nothing is sent without your approval.",
   None, ["01KYKP0G1Z2W8PJ6R843NSP55A", "eYc0AuQE"]),
  ("Kampanya türleri", "Campaign types",
   "Tanıtım, bülten, kayıt sonrası dizi, etkinlik ve geri bildirim ayrılır; acelede indirim değil bonus ve net tarih konur.",
   "Promotion, newsletter, post-signup sequence, event and feedback are kept apart; for urgency, a bonus and a clear date are used, not a discount.",
   None, ["01KYKP0G1Z4QM7GP9PXJ7RCS6N", "eYc0AuQE"]),
  ("Liste sağlığı", "List health",
   "Açılma oranı yüksek ama satış yoksa bu başarı sayılmaz. Listenin büyüklüğü değil, hangi tek soruna odaklandığı ölçülür. Gönderim sıklığı net seçilir ve sabitlenir; “üç ile beş arası” gibi belirsiz bir aralık bırakılmaz.",
   "A high open rate with no sales doesn't count as success. What's measured isn't the size of the list but which single problem it focuses on. The sending frequency is chosen clearly and fixed; no vague range like “three to five” is left open.",
   None, ["01KYKP0G1ZCNZW18MFDGG99JAD", "JlVREmr7"]),
  ("Görsellerin üretimi", "Producing the visuals",
   "Logon, renklerin ve ses tonun bir kez tanımlanır; her iş için başlık seçenekleri çıkar, son rötuşu sen yaparsın.",
   "Your logo, colours and tone of voice are defined once; headline options come out for every job, and you do the final touch.",
   None, ["01M0TR2ZJVYBQAS4THT9VP96ZG", "jIrinAUP"]),
 ],
 "systemized": [
  ("Kanal merdiveni", "The channel ladder",
   "Önce nişe ulaşılabilirlik ölçülür, sonra sırayla gidilir: mesaj, e-posta, telefon; posta ve ziyaret açık onayınla yapılır.",
   "First, how reachable the niche is gets measured; then the channels go in order: message, email, phone; mail and visits happen only with your explicit approval.",
   None, ["oojHJv6P", "reNTvFS0"]),
  ("Açılış denetimi", "Opening-line check",
   "Yazdığın ilk cümleler gönderilmeden önce on üç kırmızı kurala karşı taranır: özür, vakit isteme, slogan, cevabı belli soru, karşılık beklemeden süren monolog. Tek ölçü: bunu barda birine söyler miydin.",
   "Before your first lines are sent, they are scanned against thirteen red rules: apologising, asking for time, slogans, questions with obvious answers, a monologue that never waits for a reply. One test: would you say this to someone at a bar.",
   None, ["hFhGaa4m", "djbTXA5U"]),
  ("Randevunun tutması", "Making the appointment stick",
   "Gelmeyen randevu kurtarılmaz, önlenir: sorunun ciddiyeti mi çözüm güveni mi eksik, randevudan önce kapatılır.",
   "A no-show is prevented, not rescued: whether it's the seriousness of the problem or trust in the solution that's missing gets settled before the appointment.",
   None, ["XP1TXK4r", "n5sxiqNq"]),
  ("Sayı teşhisi", "Diagnosing the numbers",
   "“Cevap gelmiyor” denince önce metne değil sayıya bakılır: kaç kişiye ulaşıldı, sayı düşükse sorun mesaj değildir.",
   "When “nobody replies” comes up, the numbers are checked before the copy: how many people were reached; if the number is low, the message isn't the problem.",
   None, ["mclubWq1", "HodNXn88"]),
  ("Kapanış", "The close",
   "Sunum biter bitmez durulmaz; evrak çıkar, isim sorulur, imza ve gönderim onayı senin kalır.",
   "There's no pause when the presentation ends; the paperwork comes out, the name is asked for, and the signature and the send approval stay yours.",
   None, ["l3yoA0Ep", "UXM1QkBn"]),
  ("Sosyal hesaplardan aday listesi", "A prospect list from social accounts",
   "Bir alan seçilir ve o alandaki hesaplar sayısal ölçülerle elenir: takipçi aralığı, ne sıklıkla paylaştığı, etkileşimi, hesabın yaşı. Kalanlar sıfırla yüz arasında puanlanır ve sıcak olanlar ayrı bir sekmede durur. Hesap girişini sen kendi elinle yaparsın; hiçbir şifre koda girmez.",
   "A field is chosen and the accounts in it are screened by numeric measures: follower range, how often they post, engagement, the age of the account. The rest are scored from zero to a hundred, and the warm ones sit in a separate tab. You log in to the account with your own hands; no password ever goes into the code.",
   None, ["01KYKP0G226AXYM7Z35Q804YRN", "HodNXn88"]),
  ("İlk iş ortağı merdiveni", "The first-client ladder",
   "Sıra deneyimsizden deneyimliye kurulur: önce tanıdık çevre, sonra şehrindeki işletmeler, online’a ancak bir üç referansla geçilir.",
   "The order runs from inexperienced to experienced: first people you know, then businesses in your city; you move online only with one to three referrals.",
   None, ["01KYKP0G1B7BG3643KVPC13X56", "reNTvFS0"]),
 ],
}
def ek_satirlar(grup_adi):
    """Yerleşim satırlarını o bölümün sonuna basar; sistem() her satırı SISTEMLER'e kaydeder (kapılar sayar)."""
    return "".join(sistem(*s) for s in EK_SATIRLAR[grup_adi])
# 13. kurulu satır (F5, `site/skills/isletme-tanisi/SKILL.md` 22 Eyl 16:17'de yazıldı); kurulu satırlar listede önce gelir.
KURULU_ISLETME = ["“İşletmeni yaz” canlı teşhisi", "“Type your business” live diagnosis", "İşletmenin adı ve şehrinden on beş saniyede kaynak izli bir teşhis çıkar: alıcın nerede, üç gösterge, ilk proje, on beş saniyelik teklif, ilk paket. Sayıları ve kaynak izlerini model değil sunucu basar; üç kurgusal işletmede canlıda ölçüldü. Kutusu yatırımcı sayfasında.", "From your business name and city, a diagnosis with a Source Trail comes out in fifteen seconds: where your customer is, three gauges, the first project, the fifteen-second offer, the first package. The numbers and Source Trails are printed by the server, not the model; measured live on three fictional businesses. Its box is on the investor page.", "site/skills/isletme-tanisi"] + [["X6bW5BcZ", "y7Od6Ha0", "O77lZXzD", "SJ9l98kf"]]

# ————— içerik —————
P = []
P.append(JS_ISARET)
P.append('<main class="sayfa">')
P.append(__import__("kur_ortak").ust(m, kendi="/robots"))   # R4: ortak gezinme anatomisi (menü + dönüş + TR·EN menüde)

_HERO_BAS = m.n                                   # hero anahtarları da kesme işaretinden geçer (öz-denetim 8)
# hero · kaynak alanı adları ve iz dağılımı burada basılmaz (şef 25 Eyl 23:4x: tepe dörtlüden önce robot ya da kaynak alanı adı 0);
# dağılım kaynak alanları bölümünde (kur_kadro.kaynaklar, %%IZ_TR%%).
P.append('<section class="hero">'
  # K51 (ders kararı 27 Eyl): "kurdu/kuruyor" (nesne Recla) yalnız PCS Yazılım; robotlar Recla'yı "inşa ediyor". EN kalıp birebir.
  '<h1 class="giris">' + m.s("Recla’yı Recla’nın robotları inşa ediyor.", "Recla’s robots are building Recla.") + "</h1>" + k("a0GjG6td", "XJUqWH34") +
  # K59d (29 Eyl, ders 20260929-K59-ISIM-METINLERI-KARAR.md:45): cümle tek başına iddia; ölçülmüş sayı + kayıt bağlantısıyla aktarım
  # kanıtı (XJUqWH34 XJU:63-66 "Not fake authority, real transfers."). Sayı ve başlangıç ENVANTERDEN (elle yazılmaz): iş = görev
  # koşusu (ENS["gorev_kosu"]), başlangıç = görev robotlarının en eski "ilk" anı. Fayda fiili yok: canlıda ölçülmedi (K59 SONUC §3).
  '<p class="alt giris">' + m.s("%d iş, %s tarihinden bu yana, her adımı kayıtlı:" % (ENS["gorev_kosu"], _IS_ILK_TR),
                                "%d jobs since %s, every step on record:" % (ENS["gorev_kosu"], _IS_ILK_EN)) +
  ' <a href="/robots/hareket">' + m.s("kayıt defteri", "the log") + '</a>. ' + m.s(
     "%d robot (görev adıyla robotların %d koşusu yanında), %d rolde %d asistan robot koşusu, %d sistem ve %d araç: hepsi %s kadro envanterinde diskten ve kayıttan sayıldı; aynı işin tekrarları tek robot sayıldı, kuralı robot listesinin başında. Dökümleri aşağıda, robotların ve araçların ad ad listesi ayrı sayfada. Hizmet bölümlerindeki @@TOPLAM@@ satırın her birinin yanında ya “kurulu” ya “inşa ediliyor” yazar; ikisi arasında bir şey yok. Her hizmet satırının kaynak izi de yanında."
     % (ENS["robot"], ENS["gorev_kosu"], ENS["asistan_rol"], ENS["asistan_kosu"], ENS["sistem"], ENS["arac_tam"], ENV_TR),
     "%d robots (with the %d runs of the task-named robots beside them), %d assistant robot runs in %d roles, %d systems and %d tools: all counted from disk and records in the crew inventory of %s; repeats of the same job were counted as one robot, the rule is at the top of the robot list. The breakdowns are below, and every robot and tool by name is on a separate page. Each of the @@TOPLAM@@ rows in the service sections says either “installed” or “being built”; there is nothing in between. Each service row carries its Source Trail too."
     % (ENS["robot"], ENS["gorev_kosu"], ENS["asistan_kosu"], ENS["asistan_rol"], ENS["sistem"], ENS["arac_tam"], ENV_EN)) + "</p>" + k("UlyZHxIs", "XJUqWH34") +
  '<div class="sifir giris">'
    '<div><b data-sayac>' + str(ENS["robot"]) + '</b><span>' + m.s("robot", "robots") + "</span></div>"
    # K50: tekil robot sayısının yanında görev/koşu sayısı (aynı işin tekrarları tek robot; koşular burada)
    '<div><b data-sayac>' + str(ENS["gorev_kosu"]) + '</b><span>' + m.s("görev koşusu", "task runs") + "</span></div>"
    '<div><b data-sayac>' + str(ENS["asistan_rol"]) + '</b><span>' + m.s("asistan robot rolü", "assistant robot roles") + "</span></div>"
    '<div><b data-sayac>' + str(ENS["asistan_kosu"]) + '</b><span>' + m.s("asistan robot koşusu", "assistant robot runs") + "</span></div>"
    '<div><b data-sayac>' + str(ENS["sistem"]) + '</b><span>' + m.s("sistem · @@KURULU@@’%s kurulu hizmet" % __import__("kur_ortak").sayi_iyelik(len(O["skiller"])), "systems · @@KURULU@@ installed services") + "</span></div>"
    '<div><b data-sayac>' + str(ENS["arac_tam"]) + '</b><span>' + m.s("araç", "tools") + "</span></div>"
    '<div><b data-sayac>' + str(KART) + '</b><span>' + m.s("kaynak kaydı · iki alanın müfredatı", "source records · two fields' curriculum") + "</span></div>"
    '<div><b data-sayac>' + str(_ODEYEN) + '</b><span>' + m.s("ödeyen iş ortağı", "paying clients") + "</span></div>"
    '<div><b data-sayac>' + str(sum(KART_SUREN.values())) + '</b><span>' + m.s("kart, okuma sürüyor", "cards, still being read") + "</span></div>"
  "</div>"
  '<p class="aciklama giris">' + m.s(
     "Bu sayılar dosya ve koşu kayıtlarından iki ayrı anda sayıldı: kurulu hizmet, kaynak kaydı ve kart " + SAYIM_TR + " durumunu; robot, asistan robot, sistem ve ödeyen iş ortağı (iş ortağı defterinden) " + ENV_TR + " kadro envanterini gösterir. Robot sayfayı aynı sayımla bastı. “Kurulu” demek, o sistemin çalıştırılabilir bir dosyası var demek. Okuması süren " + ("alanların" if len(_SUREN) > 1 else "alanın") + " kartları ayrı sayılıyor; alan alan dağılım ve kaynak izlerinin sayısı sayfanın sonunda, kaynak alanları bölümünde. Kurulu satırlar sana ne verdiklerini anlatır; inşa edilenler yalnız kaynağın kuralını anlatır, çünkü henüz vaat edilecek bir şey yok. Cümlelerin yanındaki küçük kod o cümlenin kaynak izi. " + __import__("kur_ortak").IZ_NASIL_TR,
     "These numbers were counted from the files and run records at two separate moments: installed services, source records and cards show " + SAYIM_EN + "; robots, assistant robots, systems and paying clients (from the client ledger) show the crew inventory of " + ENV_EN + ". The robot printed the page from that same count. “Installed” means that system has a runnable file. The cards of the " + ("fields" if len(_SUREN) > 1 else "field") + " still being read are counted separately; the field-by-field breakdown and the Source Trail count are at the end of the page, in the source fields section. Installed rows tell you what they give you; the ones being built only state the source’s rule, because there is nothing to promise yet. The small code beside a sentence is its Source Trail. " + __import__("kur_ortak").IZ_NASIL_EN) + " " + k("SJ9l98kf", "XJUqWH34") + "</p>"
  "</section>")

# Kayıtlar · kadro · adlı robotlar (25 Eyl, robot/robots-envanter). Kullanıcı: "logs sayfasini da bulamiyorum" · "neyin ne oldugu
# belli degil ne olctu belli degil ne ogrendi belli degil next step belli degil". Günlük bağlantıları kayit_bag() biçiminde
# (sayi-esligi kapısı sayıyı günlükle karşılaştırır). Yeni bölümlerin metni kadro_kapisi'nden geçer ("ders", "kampüs", para 0).
_KD_ANAHTAR = []                               # yalnız kur_kadro'nun eklediği i18n anahtarları (kapı yalnız yeni metne bakar)
def _kd(f, *a):
    bas = m.n
    h = f(m, *a)
    yeni = ["k%d" % i for i in range(bas + 1, m.n + 1)]
    _KD_ANAHTAR.extend(yeni)
    for kk in yeni:                                    # kesme işareti tek biçim (’): görünür metin ve TR/EN sözlük birlikte
        m.tr[kk], m.en[kk] = _KD.kesme(m.tr[kk]), _KD.kesme(m.en[kk])
    return _KD.kesme(h)
# Sıra (kullanıcı 25 Eyl 23:0x-23:2x): kadro (tepe: The Reader · The Run Keyboard · Reader Robot · One Key Robotu · Reader'ın asistan
# robotları) sayfada adı geçen İLK kadro; kayıtlar bölümü robot adlarını taşıdığı için tepenin önünde durmaz, adlı robotlardan sonra gelir.
# Hero'nun TR/EN değerleri tek biçim (’); ipucu cümlesi (IZ_NASIL_*) ipucu kapısı gereği birebir kalır, ona dokunulmaz.
for _kk in ("k%d" % i for i in range(_HERO_BAS + 1, m.n + 1)):
    _iz_en = __import__("kur_ortak").IZ_NASIL_EN
    _on, _ip, _son = m.en[_kk].partition(_iz_en)
    m.tr[_kk], m.en[_kk] = _KD.kesme(m.tr[_kk]), _KD.kesme(_on) + _ip + _KD.kesme(_son)
# 5 Eki (#139 denetçi ✗ · şef da92227b): kalıcı kartların kayıt metninde günlüklerin AD İĞNELERİ (kur_log KelimeIgne: aday/işletme
# adının ayırt edici tek kelimesi) ████ olur, günlük sayfalarındaki kosu_html maskesiyle aynı. Yazmadan önce kayıt bölgesi kapısı ölçer.
import kur_log as _KL
_AD_IGNE = _KL.ad_kumesi()      # 3. tur: satış ad kümesi + AD KURALI (kelime başı, özel ad); alt dize maskesi sıradan kelimeyi gizliyordu
_KADRO_HTML = (_kd(_KD.kadro, ENV, k, set(KIM)) + _kd(_KS.bolum, KALICI, k, set(KIM), _AD_IGNE) + _kd(_KD.robotlar, ENV, k, set(KIM)) + _kd(_KD.robot_listesi, ENV, k, set(KIM), _KD.KADRO_YOL) +
               _kd(_KD.isci_asistan, ENV, k, set(KIM)) +
               _kd(_KD.kayitlar, kayit_bag, ("organizasyon", "site", "satis", "kurulum", "musteri-bulma"), SAYIM_TR, SAYIM_EN, SAAT))
P.append(_KADRO_HTML)

# Canlı hareket (24 Eyl, robots-canli). Kullanıcı 24 Eyl 19:4x, birebir: "recla.app/robots sayfasi neden calismiyor, yani sayfa
# aciliyor ama aktif calismiyor robotlar tonlarca is yapti, neden kanitlamiyorsun aktif". Bölüm basılı son durumla basılır
# (tools/kur/hareket-son.json; yoksa sayfa BASILMAZ), tarayıcıda /robots/hareket.json'dan (aynı köken, 0078) tazelenir.
# Sayılar HAREKET sayısıdır, koşu/hüküm değil: sayi-esligi kapısının kalıpları ("toplam N koşu", "(tamamı): N") burada yok.
import kur_hareket as _HK
HK_VERI = _HK.anlik_oku()
P.append(_HK.bolum(m, HK_VERI, k))

# "Üstteki iki rol" bölümü (Recla + Şef, iki ayrı kart) kaldırıldı (25 Eyl): Recla şefin kendisidir ($/CLAUDE.md §0),
# kartı yukarıdaki kadro bölümünde "Recla" katmanı; iki günlük bağlantısı "Kayıtlar" bölümünde, beşiyle birlikte.
# Sistemler (katman 4): akış · veritabanı · üretici · zamanlı iş · skill. Hizmet bölümlerinden (aşağıda) önce.
_SIS_HTML = _kd(_KD.sistemler, ENV, k, set(KIM))
_KADRO_HTML += _SIS_HTML
P.append(_SIS_HTML)

# run organized
P.append('<section class="bolum" id="organized"><div class="robot-bas"><h2 class="robot-ad">run organized</h2></div>'
  '<p class="robot-is">' + m.s("Teşhis eder, teklifi kurar, düzeni tutar.", "Diagnoses, builds the offer, keeps order.") + "</p>" + k("y7Od6Ha0") +
  '<p class="sayac">' + m.s("@@ORGANIZED-TR@@", "@@ORGANIZED-EN@@") + "</p>"
  '' + __import__("kur_ortak").rol_kosu_satiri(m, "organized") + ''
  '<div class="sistemler">' + grup("organized") +
  sistem("Teklif kurma", "Offer building",
         "İşletmenin kendi sayıları tek bir teklif belgesine dönüşür. Ne aldığın ve fiyatın nereden çıktığı aynı sayfada durur. Çalıştırıldı, 43 sınamanın hepsi geçti.",
         "The business’s own numbers turn into a single offer document. What you get and where your price came from sit on the same page. It has been run, and all 43 checks passed.",
         "satis/skills/teklif", ("X6bW5BcZ", "rRE438X3", "XJUqWH34", "CaXfxjW8")) +
  sistem("Karar görüşmesi", "Decision call",
         "Robot görüşmeden önce soruları, rakamı ve itiraz karşılıklarını hazırlar. Görüşme bitince ne olduğunu ve neden olduğunu karneden okursun.",
         "Before the call, the robot prepares the questions, the numbers and the answers to objections. When it ends, a scorecard tells you what happened and why.",
         "satis/skills/karar-gorusmesi", ("ev343gwu", "RPM72U4M", "UXM1QkBn")) +
  # 16. kurulu satır: `satis/skills/sesli-ajan` (şef kararı 23 Eyl 05:5x, KAYITLI_SKILL 15 → 16). Satırsız basım kur_r KAPI 1'de
  # duruyordu (main c668632 sayıyı artırdı, satırı eklemedi). Cümleler ölçülmüş olgudan: gerçek Cal.com randevusu yazıldı ve iptal
  # edildi (01-DURUM 23 Eyl 05:3x · skill test.sh). /robotla-konus PR #44'te, birleşmedi; telefonla arama Faz B: ikisi "henüz açık değil".
  sistem("Sesli teşhis asistanı", "Voice diagnosis assistant",
         "Teşhis görüşmesini sesli bir asistan ayarlar: Türkçe konuşur, ilk cümlede yapay zekâ olduğunu ve görüşmenin kaydedildiğini söyler, takvimdeki boş saatlerden on beş dakikalık görüşmeyi yazar, özetini bırakır. Gerçek bir randevu yazıp iptal etme sınaması geçti. Telefonla arama ve sitedeki konuşma düğmesi henüz açık değil.",
         "A voice assistant sets up the diagnosis call: it speaks Turkish, says in its first sentence that it is an AI and that the call is recorded, books the fifteen-minute call from the calendar’s open slots and leaves a summary. A test that wrote a real booking and cancelled it passed. Phone calling and the talk button on the site are not open yet.",
         "satis/skills/sesli-ajan", ("qfuuvKcC", "rIteXPSs", "a0GjG6td")) +
  sistem("Görev fişi", "Task brief",
         "Sana verilen söz baştan yazılıdır. Tek bir sonuç, bir de işin hangi ölçüte göre kabul edileceği.",
         "The promise made to you is written down before anything starts. One outcome, plus the test the work has to pass.",
         "organizasyon/skills/fis", ("bDTiubjH", "atNaOEp1")) +
  sistem("İlerleme raporu", "Progress report",
         "Her işin sonunda üç satır alırsın. Ne yapıldı, ne öğrenildi, sırada ne var.",
         "At the end of every job you get three lines. What was done, what was learned, what comes next.",
         "organizasyon/skills/rapor", ("IcFneFCE",)) +
  sistem("Denetçi", "Auditor",
         "İşi yapan robotun onayına kalmazsın. Ayrı bir denetçi çıkan işi sana verilen sözle karşılaştırır ve hükmünü yazar. Kusuru bulan robot onu düzeltmez.",
         "You are not left with the builder’s own sign-off. A separate auditor compares the result against your promise and writes a verdict. The robot that finds a defect does not fix it.",
         "organizasyon/skills/denetci", ("ormd8kWA",)) +
  sistem("Vaka dosyası", "Case file",
         "Her iş bitince önce, süreç ve sonra tablosu robotların kayıtlarından çıkar. Sonuç ölçülmediyse sonra bölümü boş kalır; yazılı ya da kayıtlı sözlü onayın yoksa adın basılmaz.",
         "When a job ends, a before, process and after table comes out of the robots’ own records. If the result hasn’t been measured, the after section stays empty; without your written or recorded verbal consent your name isn’t printed.",
         "organizasyon/skills/vaka", ("hdeDjMxG", "XJUqWH34", "VD3XtFoP")) +
  sistem("Pazar yürüyüşü", "Market walk",
         "İki hatta beş kutu ve üç eşik var. Alıcının farkındalığı pazarın olgunluğuyla karşılaştırılır. Henüz robotun elinde değil.",
         "Two lanes hold five boxes and three thresholds. The customer’s awareness is set against the market’s sophistication. Not yet in the robot’s hands.",
         None, ("I8Lbr9v6", "HShFAwmk", "c222SgTu", "zwJyUuIr", "RKa68Y2a", "O77lZXzD")) +
  sistem("Önde giden rakip analizi", "Top player analysis",
         "Parayla reklam veren rakip, işe yaradığının kanıtıdır; haritadaki ilk üç okunur ve ilke işletmeye tercüme edilir.",
         "A competitor paying for ads is proof that something works; the top three on the map get read and the principle is translated to the business.",
         None, ("zfp9ySbk", "n69uvLa0", "dO3z1G5V")) +
  sistem("Para getiren iş süzgeci", "MONEY IN filter",
         "Bir iş ancak trafik ya da dönüşüm getiriyorsa alınır. İyi bir ilk iş ortağı yedi soruyla ayıklanır.",
         "A job is taken only if it brings traffic or conversion. A good first client is filtered out with seven questions.",
         None, ("e5bkcnDJ", "TK8v52Wh")) +
  sistem("İçeriden görüşme", "Insider interview",
         "Robot altı bilgiyi ve zorunlu kıyas sorusunu hazırlar, görüşmeyi insan yapar.",
         "The robot prepares six facts and the mandatory comparison question; a human runs the interview.",
         None, ("XRBKfcUR", "QEE5jQzt")) +
  ek_satirlar("organized") +
  "</div></section>")

# run optimized
P.append('<section class="bolum" id="optimized"><div class="robot-bas"><h2 class="robot-ad">run optimized</h2></div>'
  '<p class="robot-is">' + m.s("Sayfayı, metni, reklamı, kurulumu dönüşüme ayarlar.", "Tunes the page, the copy, the ads and the setup for conversion.") + "</p>" + k("xcjCJlOG") +
  '<p class="sayac">' + m.s("@@OPTIMIZED-TR@@", "@@OPTIMIZED-EN@@") + "</p>"
  '' + __import__("kur_ortak").rol_kosu_satiri(m, "optimized") + ''
  '<div class="sistemler">' + grup("optimized") +
  # 4 Eki #138 (şef da92227b: "diskteki beceri sayısı ne diyorsa o"): iki beceri artık BEKLEYEN değil (SKILL.md başlığı taslak
  # demiyor); satır metni kendi SKILL.md'sinden. İnsider testi ← Robotlar/site/skills/insider-testi/SKILL.md description + §1 Zincir
  # (seçim ve "Neden?/Başka?" kaydı, bildirim) + §2 kurallar; izler §2 tablosundan: fKqscbp8 (iki biçim birlikte) · dkgzCY1z (sahne,
  # tur) · QEE5jQzt (önce kendi pürüzünü söyle).
  sistem("İnsider incelemesi", "Insider review",
         "Bir ad, başlık ya da teklif cümlesi iki biçim arasında kalınca karar hedef pazardaki gerçek kişilere bırakılır: iki biçim yan yana gösterilir, tek soru sorulur, seçim tek dokunuşla kaydedilir, ardından neden ve başka ne olduğu sorulur. Her yanıt kayda geçer ve bildirim olarak gelir.",
         "When a name, a headline or an offer line is stuck between two versions, the decision goes to real people in the target market: both versions are shown side by side, one question is asked, the choice is recorded with a single tap, then they are asked why and what else. Every answer is logged and arrives as a notification.",
         "site/skills/insider-testi", ("fKqscbp8", "dkgzCY1z", "QEE5jQzt")) +
  # Yayın bekçisi ← Robotlar/kurulum/skills/yayin-bekcisi/SKILL.md description + NE ZAMAN (birleşmiş olmak canlıda olmak değildir,
  # noaZRG23) + NE sıra 1-5 (durum → prova → uygula → rapor → bağımsız doğrulama); izler aynı tablodan: LjQsq9C8 · noaZRG23 · lX9YlG3M.
  sistem("Yayın bekçisi", "Release watch",
         "Bir değişiklik ana dala girince canlıda gerçekten yayında olup olmadığı ölçülür: yayındaki sürüm ana dalın son hâliyle karşılaştırılır, geride kaldıysa önce kendi dağıtımına süre tanınır, sonra yalnız ana dalın son hâli yayına alınır ve canlıda yeniden ölçülür. Sonucu işi yapan değil, ayrı bir doğrulayıcı onaylar.",
         "When a change reaches the main branch, whether it is really live is measured: the live version is compared with the latest main, if it lags it is first given time for its own deployment, then only the latest main is released and measured live again. The result is confirmed by a separate checker, not by the one who did the work.",
         "kurulum/skills/yayin-bekcisi", ("LjQsq9C8", "noaZRG23", "lX9YlG3M")) +
  sistem("Prototip sayfası", "Prototype page",
         "Elinde anlatacak bir metin değil, gösterecek bir sayfa olur. İşletmen için tek sayfalık, tek düğmeli bir örnek. Dört sayfa üretildi, kapı kusur bulmadı.",
         "What you hold is not a description but a page to show. A one-page, one-button example for your business. Four pages were produced, and the gate found no defects.",
         "site/skills/prototip", ("VD3XtFoP", "DkbEFBDI", "LjQsq9C8", "GsM5Mjkk")) +
  sistem(*KURULU_ISLETME) +
  sistem("Site kurulumu", "Website setup",
         "Sayfan yayına çıkmadan üç sınavdan geçer. Telefonda nasıl göründüğüne, ne kadar hızlı açıldığına ve formun gerçekten çalışıp çalışmadığına bakılır.",
         "Your page passes three tests before it goes live. What gets checked is how it looks on a phone, how fast it opens, and whether the form really works.",
         "kurulum/skills/site", ("nbjnnQSi", "BitpU5y9")) +
  sistem("Yazma süreci", "Writing process",
         "Sekiz hücrelik çerçeve. Modellenecek şey en eski yayında olan reklamdır: para hâlâ harcanıyorsa çalışıyordur.",
         "An eight-cell frame. The thing to model is the oldest ad still running: if money is still going in, it works.",
         None, ("Fmh06z0L", "HK7J3lxd", "fKqscbp8")) +
  sistem("Meta reklam kurulumu", "Meta ads setup",
         "Bütçen formülle çıkar ve kampanya ilk yedi gün rahat bırakılır. Erken müdahale ölçümü bozduğu için o hafta pazarlık konusu değil. Yayına, izlemenin çalıştığı görüldükten sonra geçersin. Robot reklamı kendi hesabından yürütür.",
         "Your budget comes out of a formula and the campaign is left alone for the first seven days. Early meddling ruins the measurement, so that week is not up for negotiation. You go live once tracking is seen working. The robot runs the ads from its own account.",
         "kurulum/skills/meta-ads", ("jIrinAUP",)) +
  sistem("Google reklam kurulumu", "Google ads setup",
         "Önce şehrindeki arama hacmi ölçülür. Eşiğin altındaysa bu kanal sana önerilmez. Üstündeyse bütçen tıklama maliyetinden çıkar ve ilk doksan gün veri satın alınır.",
         "First the search volume in your city is measured. Below the threshold, this channel is not recommended to you. Above it, your budget comes out of click cost and the first ninety days buy data.",
         "kurulum/skills/google-ads", ("jmTJB6AG",)) +
  sistem("İşletme profili ve harita sıralaması", "Business profile and map ranking",
         "Hedefin, “hizmet + şehir” aramasında harita listesinin ilk üçü. Yerine alıcı gelen işletmelerde işe yarar, elemeyi geçen sıraya girer.",
         "Your target is the top three of the map listing for a “service + city” search. It works for businesses customers come to, and whoever passes the screening goes in the queue.",
         "kurulum/skills/gmb-seo", ("kETG9fgX",)) +
  sistem("Yapay zekâ görünürlüğü teşhisi", "AI visibility diagnosis",
         # 25 Eyl (Cevap robotu, D7/H4): iki vakaya iç bağlantı; cümleler aynı kaldı (cevap sayfaları ilk cümleyi birebir alıntılıyor).
         "İşletmenin yapay zekâ aramalarında anılıp anılmadığını ölçer, sitesinin hazırlığını yazılı eşiklere göre denetler ve teşhisle planı çıkarır. Siteye yazmaz; ilk teşhisin adı çıkarılmış <a href=\"/vaka/danismanlik-gorunurluk\">vakası</a> yayında. Recla’nın kendi ölçümü de açık: <a href=\"/vaka/recla-geo\">Recla önce Recla için</a>.",
         "It measures whether the business is mentioned in AI search, checks the site's readiness against written thresholds, and produces a diagnosis and a plan. It does not write to the site; the first diagnosis is published as an <a href=\"/vaka/danismanlik-gorunurluk\">anonymised case</a>. Recla’s own measurement is public too: <a href=\"/vaka/recla-geo\">Recla first, for Recla</a>.",
         "kurulum/skills/geo", ("biCkn4qo", "tgbi10vb", "nbjnnQSi", "hdeDjMxG")) +
  # 17. kurulu satır: `kurulum/skills/canli-sistem` (C5, 1 Eki 18:42; şef kararı 1 Eki 20:4x, KAYITLI_SKILL 16 → 17). Cümleler C5'in
  # ölçülmüş sonucundan (Bilinc/orkestra/plan-anlik/20261001-C5-CANLI-SISTEM-SONUC.md: elle 1 örnek koşu, Verifier 35/35, gönderim 0,
  # takvimde değil; denetçi C5 GEÇTİ 28/28). Sahte canlılık yok: "takvimde değil" yazılır. Ders izi z6R1RS6r vtt :57-105 ·
  # Buqhb2Ij ASR :98 "We are not handling payments online at this point." (ödeme havaleyle) · Wxi5vXCh ASR :26-27.
  sistem("Canlı sistem kurulumu", "Live system setup",
         "Aday iş ortağı olunca sıradaki adımlar tek zincirde hazırlanır: kayıt kartı, teklif bağlantısı, havaleyle ödeme ve gelir defteri, takvim taslağı, hoş geldin e-postası taslağı. Sen onaylamadan hiçbir şey gönderilmez. Bir örnek kayıtla elle bir kez koştu ve ayrı denetçi 35 ölçünün hepsini geçti; henüz takvimde değil.",
         "When a prospect becomes a partner, the next steps are prepared in one chain: a record card, an offer link, bank-transfer payment and an income ledger, a calendar draft, a welcome email draft. Nothing is sent without your approval. It ran once by hand with a sample record, and a separate auditor passed all 35 checks; it is not on a schedule yet.",
         "kurulum/skills/canli-sistem", ("z6R1RS6r", "Buqhb2Ij", "Wxi5vXCh")) +
  sistem("Yapay zekâya kaynak olmak", "Becoming a source for AI",
         "Bulunur olmak ile soruya cevap olmak ayrı işler; üçüncüsü, yapay zekânın cevabında işletmeyi adıyla anması. Robot üçüncüsünü henüz yapamıyor.",
         "Being discoverable and being answer-ready are different jobs; the third is an AI naming the business in its answer. The robot cannot do the third one yet.",
         None, ("biCkn4qo", "tgbi10vb")) +
  sistem("Randevu, takvim ve ödeme", "Booking, calendar and payments",
         "Randevu sayfası, hatırlatma akışı ve ödeme bağlantısı. Anahtarlar işletmenin kendi hesabında kalır.",
         "The booking page, the reminder flow and the payment link. The keys stay in the business’s own account.",
         None, ("Buqhb2Ij", "A7xKdtVS", "vi8KIeQK", "jUr8cr0P")) +
  sistem("E-posta düzeni", "Email setup",
         "Karşılama dizisi ve teslim edilebilirlik. Tek tıkla çıkma bağlantısı her mektupta bulunur.",
         "The welcome sequence and deliverability. A one-click unsubscribe link appears in every message.",
         None, ("eYc0AuQE", "JlVREmr7")) +
  sistem("Site taşıma ve ölçüm", "Migration and measurement",
         "Adres değişince trafiğin ölmemesi için yönlendirme haritası çıkarılır.",
         "When addresses change, a redirect map is drawn so the traffic survives.",
         None, ("tmGQWDH0", "DruFs8PM")) +
  ek_satirlar("optimized") +
  "</div></section>")

# run systemized
P.append('<section class="bolum" id="systemized"><div class="robot-bas"><h2 class="robot-ad">run systemized</h2></div>'
  '<p class="robot-is">' + m.s("Gelen alıcıyı takip eder, tekrar ettirir; Recla’nın kendi iş ortağını da bulur, ulaşır, kapatır.", "Follows up with incoming customers and brings them back; for Recla’s own sales it also finds, reaches and closes customers.") + "</p>" + k("uhgWRc4g", "qSMgFypg", "HodNXn88") +  # özne kuralı: şef 23 Eyl 01:1x · Karar 5 §2 satır 2
  '<p class="sayac">' + m.s("@@SYSTEMIZED-TR@@", "@@SYSTEMIZED-EN@@") + "</p>"
  '' + __import__("kur_ortak").rol_kosu_satiri(m, "systemized") + ''
  '<div class="sistemler">' + grup("systemized") +
  sistem("Lead makinesi", "Lead machine",
         "Nişini ve şehrini söylersin, işletmeler ve karar vericiler listelenir, adreslerin geçerliliği sınanır. Sınamayı geçen adres henüz çıkmadı. Gönderme işi başka sistemde.",
         "You name a niche and a city; businesses and decision makers are listed and their addresses go through a check. No address has passed the check yet. Sending is a different system’s job.",
         "musteri-bulma/skills/lead-makinesi", ("bnMfjCpP", "XiV0bImT", "nlun6CvF", "pxc0C958", "hyPcJJpW", "HodNXn88")) +
  sistem("Ulaşma motoru", "Outreach engine",
         "Elindeki ritim on dört gün sürer ve dört e-posta iskeletiyle gelir. Her yol üç çıkıştan birine gider: ilerler, durur ya da kapanır. Türkiye’nin izin kuralları ayrı bir kapıdan geçer.",
         "The rhythm you get runs fourteen days and arrives with four email skeletons. Every path ends in one of three exits: it advances, it stops, or it closes. Türkiye’s consent rules go through a separate gate.",
         "musteri-bulma/skills/outreach", ("reNTvFS0", "NYO8E9eD", "WeGOs99b", "NxPwYXua", "s3Wbjw78", "JyW8M2wX")) +
  sistem("Konu satırı ve metin denetimi", "Subject line and copy check",
         "Açılmayan e-postanın içeriği önemsizdir.",
         "The body of an unopened email does not matter.",
         None, ("djbTXA5U", "hvcj0D2C")) +
  sistem("Gelen arama ajanı", "Inbound call agent",
         "Yalnız gelen ve sıcak aramalar için; soğuk aramayı insan yapar.",
         "For inbound and warm calls only; cold calling stays with a human.",
         None, ("rZvcYx40", "qfuuvKcC", "rIteXPSs")) +
  sistem("Görüşme sonrası takip", "Post-call follow-through",
         "Dönüş beş dakika içinde yapılır. Özet aynı gün yazılır ve taahhüt küçük basamaklarla büyür.",
         "The callback happens within five minutes. The recap goes out the same day, and commitment grows in small steps.",
         None, ("waxH48FI", "UXM1QkBn", "kzmbhxdm")) +
  sistem("Alıcıyı tutma ve büyütme", "Keeping and growing the client",
         "İlk iş bittikten sonrası baştan bellidir: ilişki ya beslenir ya kapanışa gider.",
         "What comes after the first job is settled up front: the relationship is either nurtured or taken to a close.",
         None, ("vnigEOnG", "jnEoe8Hn", "xStRR0oy")) +
  ek_satirlar("systemized") +
  "</div></section>")

# raf
RAF = [
 ("Tedarikçi risk taraması", "Vendor risk screening", "qfoPeG62"),
 ("Trend panosu", "Trends dashboard", "XXNjhRAM"),
 ("Sesten faturaya", "Voice to invoice", "UPb4iIxy"),
 ("Site hızı izleme", "Site speed monitoring", "QVxNjMuR"),
 ("Sayfa denetleyici", "Page inspector", "YctmS3iZ"),
 ("İlan platformu", "Listing platform", "K4guyxQH"),
 ("Alıcı profilleme", "Customer profiling", "I85R6hkK"),
 ("E-ticaret kurulumu", "E-commerce build", "M6IkHr49"),
 ("Lojistik panosu ve sürücü uygulaması", "Logistics dashboard and driver app", "sfPMDbIt"),
 ("Sözleşme tuzağı denetimi", "Contract trap review", "01KZRKNR8F"),
 ("Üç sesli ajan", "Three voice agents", "lA9VGaNT"),
 ("Özel ulaşma aracı", "Custom outreach tool", "iJAXvjbZ"),
 ("Otomatik ulaşma makinesi", "Automated outreach machine", "B8AaLbl6"),
 ("Kendi işini kovalayan ajan", "An agent that chases its own work", "F0P3yCiK"),
]
raf_html = "".join('<li><span class="urun">' + m.s(a, b) + "</span> " + k(i) + "</li>" for a, b, i in RAF)
P.append('<section class="bolum"><h2 class="gozetim">' + m.s("Rafın geri kalanı", "The rest of the shelf") + "</h2>"
  # 26 Eyl (#73 öz-denetim 2, Robotlar/site/kayit/20260926-000554): çevrilmemiş "building by Recla’s robots" ürünler "başlanmadı"
  # iken "kuruyor" diyordu; iki dilli ve durumla uyumlu.
  # Öz-denetim 4: robot kartı kalıbında "Recla’nın robotları · başlanmadı" diye okunuyordu; başlık ürünleri anlatır.
  '<div class="raf-bas"><h3 class="robot-ad">' + m.s("Robotların sırasındaki ürünler", "Products queued for the robots") + '</h3>'
  '<span class="durum yok">' + m.s("başlanmadı", "not started") + '</span></div>'
  '<p class="duz" style="margin-top:8px">' + m.s(
     "Kaynakta anlatılan on dört satılabilir ürün daha var. Hiçbiri canlı iş ortağı sonucu olmadan “vaka” diye anlatılmaz; hepsi kaynak izli sistem tarifi olarak durur.",
     "The source describes fourteen more sellable products. None of them is presented as a “case” without a live client result; they stand as system outlines with a Source Trail.") + "</p>" + k("XJUqWH34") +
  '<details class="tik"><summary>' + m.s("On dört ürün", "The fourteen products") +
  '<span class="rozet">' + m.s("hiçbiri başlamadı", "none started") + "</span></summary>"
  '<div class="ic"><ul class="raf">' + raf_html + "</ul></div></details></section>")

# Araçlar ve sahipleri · numaralı robotlar (6. Robot; "1–5. Robot · zamanla açıklanacak") · kaynak alanları. Kullanıcı (25 Eyl):
# "tool sahipleri" · 6. Robot ve 1-5 araçlardan sonra, kaynak alanlarından önce (23:0x).
_ARAC_HTML = (_kd(_KD.araclar, ENV, k, set(KIM), _KD.KADRO_YOL) + _kd(_KD.numarali, ENV, k, set(KIM)) +
              _kd(_KD.kaynaklar, ENV, k, set(KIM), set(KART_BITEN), ("%%IZ_TR%%", "%%IZ_EN%%")) + _kd(_KD.ek_kategoriler, ENV, k, set(KIM)))   # "@" kadro_kapisi'nde @kullanıcı adı sayılır
_KADRO_HTML += _ARAC_HTML
P.append(_ARAC_HTML)
# KAPI: yeni bölümlerin görünür metni ve TR/EN sözlük değerleri ("ders", "kampüs", para sözcükleri, e-posta, yol, adres 0).
_KD.kadro_kapisi(_KADRO_HTML, [m.tr[a] for a in _KD_ANAHTAR], [m.en[a] for a in _KD_ANAHTAR])
# SIRA KAPISI: tepe dörtlü bitişik ve ilk; numaralı robotlar araçlardan sonra (kırmızı örnekler: envanter.py --sina K12).
_KD.hiyerarsi_kapisi(_KADRO_HTML)
_KD.rozet_kapisi(_KADRO_HTML, m.en)

# dürüstlük
P.append('<section class="bolum"><h2 class="gozetim">' + m.s("Söylemediğimiz şey yok", "Nothing left unsaid") + "</h2>"
  '<div class="durustluk">'
  "<p>" + m.s("Bugüne kadar hiçbir iş ortağına sonuç üretmedik. Kurulu @@KURULU-YAZI-TR@@ hizmetin kanıtı, Recla’nın kendi işinde çalışmış olmaları; bu bir vekil kanıttır, iş ortağı sonucu değildir.",
              "We have produced results for no client yet. The proof for the @@KURULU-YAZI-EN@@ installed services is that they ran on Recla’s own work; that is a proxy, not a client result.") + "</p>"
  "<p>" + m.s("Recla acemi değil, erken. Aradaki farkı sayfanın kendisi gösteriyor: yukarıdaki her hizmet satırının yanında kaynak izi duruyor, her sayı diskten ve kayıttan sayıldı.",
              "Recla is not a beginner, it is early. The page itself shows the difference: every service row above carries its Source Trail, and every number was counted from disk and records.") + "</p>"
  "</div>" + k("UlyZHxIs", "XJUqWH34") +
  '<p class="aciklama">' + m.s(
     "Bu sayfayı bir robot üretti. Sayıları diskten kendisi saydı ve satırları yazdı; sonra ayrı bir denetçi robot çıkan işi fişiyle karşılaştırdı. Her işin fişi ve denetçi hükmü yapım günlüklerinde duruyor; bağlantıları yukarıda, adlı robotlardan sonraki “Kayıtlar” bölümünde.",
     "A robot produced this page. It counted the numbers from disk itself and wrote the rows; then a separate auditor robot compared the result against the brief. Every brief and audit verdict is kept in the build logs; their links are above, in the “Records” section after the named robots.") + " " + k("ormd8kWA", "IcFneFCE") + "</p>" +
  '<p class="aciklama">' + m.s(
     "Sistemlerin kurulma sırası da Recla’nın icadı değil: önce teklif, sonra karar görüşmesi, sonra ulaşma. Kaynak bu sırayı üç ayrı yerde veriyor.",
     "Even the order in which systems get built is not Recla’s invention: offer first, then the decision call, then outreach. The source gives that order in three separate places.") + " " + k("n59XOLgp", "jwarKBxg", "qSMgFypg") + "</p>"
  "</section>")

# SSS — sayfaya gelenin gerçekten sorduğu dört soru (satır 2) + FAQPage kaynağı (satır 13)
SSS = [
 # 25 Eyl (robot/robots-envanter): eski cevap "Sistemi üç robot kurar" diyordu; "3" şema bölümlerinin sayısıydı. Sayı artık envanterden.
 ("Bu sistemleri kim kurdu?", "Who built these systems?",
  "Recla işi tek sonuçlu görevlere böler ve asistan robotlarına dağıtır; kaynak kayıtlarını okuyup karta çeviren de onun asistan robotlarıdır. Sistemleri %d adlı robot kurar ve çalıştırır; her iş ayrı bir denetçiye kontrol ettirilir. İnsanın yaptığı tek şey onay vermek." % ENS["adli_robot"],
  "Recla splits the work into single-outcome tasks and hands them to its assistant robots; reading the source records and turning them into cards is also done by its assistant robots. %d named robots build and run the systems, and every job is checked by a separate auditor. The only thing a human does is approve." % ENS["adli_robot"],
  ("01M080C5", "ormd8kWA")),
 ("“Kurulu” tam olarak ne demek?", "What exactly does “installed” mean?",
  "O sistemin çalıştırılabilir bir dosyası var demek. Sayfadaki sayıları robot diskten sayar; kurulu satır sayısı diskteki dosya sayısına eşit değilse sayfa basılmaz, üretici durur.",
  "It means that system has a runnable file. The robot counts the numbers on this page from disk; if the number of installed rows does not equal the number of files on disk, the page is not printed and the generator stops.",
  ("lX9YlG3M",)),
 ("İş ortağı sonucu neden sıfır?", "Why are client results zero?",
  "Çünkü bu sistemler henüz hiçbir iş ortağına teslim edilmedi. Elimizdeki kanıt vekil kanıt: sistemler Recla’nın kendi işinde çalıştı. Vekil kanıt kabul edilir, yalan hiçbir koşulda edilmez.",
  "Because these systems have not been delivered to any client yet. What we have is proxy evidence: the systems ran on Recla’s own work. A proxy is acceptable; a lie is not.",
  ("XJUqWH34", "UlyZHxIs")),
 ("Beni robot mu arayacak?", "Will a robot call me?",
  # 24 Eyl (mutabakat 20 §1 satır 18): eski cümle "Sesli ajan ... çalışır" diyordu, oysa /robotla-konus canlıda 404 (PR #44
  # birleşmedi) ve telefon numarası yok (satis/skills/sesli-ajan/SKILL.md "Telefon numarası ... YOK (Faz A)"). 12-MAGICIAN
  # satır 14: çalışan sisteme bağlı olmayan söz "inşa ediliyor" der. "Sesli teşhis asistanı" satırı diskten "kurulu" basıldığı
  # için cümle ikisini ayırır: dosya kurulu, arama kanalı inşa ediliyor. Kapsam cümlesi "Gelen arama ajanı" satırıyla aynı.
  "Hayır. Teşhisi robot hazırlar, görüşmeyi insan yapar. Sesli asistanın dosyası kurulu, arama kanalı inşa ediliyor: telefonla arama ve sitedeki konuşma düğmesi henüz açık değil. Kanalın kapsamı yalnız gelen ve sıcak aramalar; soğuk arama robot işi değil.",
  "No. The robot prepares the diagnosis; a human runs the call. The voice assistant’s file is installed; its calling channel is being built: phone calling and the talk button on the site are not open yet. The channel’s scope is inbound and warm calls only; cold calling is not a robot’s job.",
  ("rIteXPSs", "qfuuvKcC")),
]
sss_html = "".join(
  "<details><summary>" + m.s(q_tr, q_en) + "</summary><div class=\"cevap\">" + m.s(c_tr, c_en) + " " + k(*ids) + "</div></details>"
  for q_tr, q_en, c_tr, c_en, ids in SSS)
P.append('<section class="bolum sss"><h2 class="gozetim">' + m.s("Sık sorulanlar", "Frequently asked") + "</h2>" + sss_html + "</section>")

# CTA
P.append('<section class="son">'
  '<a class="pill" href="/#teshis-formu">' + m.s("On beş dakikalık teşhis", "The fifteen-minute diagnosis") + "</a>"
  '<p class="altyazi">' + m.s(
     "Ad, telefon ve işletme adı yeter. Teşhisi yukarıdaki robotlar hazırlar, görüşmeyi insan yapar. Beş dakika içinde dönülür.",
     "Your name, phone and business name are enough. The robots above prepare the diagnosis; a human runs the call. You are called back within five minutes.") + " " + k("qfuuvKcC", "UXM1QkBn") + "</p></section>")

P.append('<p class="imza">' + m.s(
   "Bu sayfadaki sayılar, dosya ve koşu kayıtlarının " + OLCUM_TR + " saat " + SAAT + " durumunu gösterir; kadro sayıları (robot, asistan robot, oturum, sistem, araç) " + ENV_TR + " envanterinden. Robotlar sistem ekledikçe sayfa yeniden sayılarak basılır.",
   "The numbers on this page show the files and run records as they stood on " + OLCUM_EN + " at " + SAAT + "; the crew numbers (robots, assistant robots, sessions, systems, tools) come from the inventory of " + ENV_EN + ". As the robots add systems, the page is counted again and reprinted.")
   + "<br>" + kunye() + "</p>")
P.append("</main>")

TOGGLE = """
(function(){
  var TR=__TR__, EN=__EN__;
  function uygula(l){ var d=l==="en"?EN:TR;
    document.querySelectorAll("[data-i18n]").forEach(function(e){ var kk=e.getAttribute("data-i18n"); if(d[kk]!=null) e.innerHTML=d[kk]; });
    document.querySelectorAll("[data-tr]").forEach(function(e){ e.textContent=e.getAttribute(l==="en"?"data-en":"data-tr"); });
    document.documentElement.lang=l;
    document.querySelectorAll("[data-dil]").forEach(function(b){ b.setAttribute("aria-pressed", b.getAttribute("data-dil")===l?"true":"false"); });
    try{ localStorage.setItem("rc-dil",l); }catch(e){}
  }
  var l="tr"; try{ l=localStorage.getItem("rc-dil")||"tr"; }catch(e){}
  document.documentElement.lang="tr"; if(l==="en") uygula("en");
  document.querySelectorAll("[data-dil]").forEach(function(b){ b.addEventListener("click",function(){ uygula(b.getAttribute("data-dil")); }); });
})();
"""

# D4 (GEO düzeltme listesi · 25 Eyl, GEO Teknik robotu): başlık 50-60, açıklama 150-160 karakter. Ders: TBhS34km
# kareler-ocr.jsonl:212 "Keep title/description within typical length (title ~50-60 chars, description - 150-160)."
# Önce: başlık 25 ("Recla’nın kadrosu · Recla"), açıklama 174. Sözcükler sayfanın kendi cümlelerinden: "robotlar", "sistemler",
# "kayıtlar" bölüm adları; açıklamadan yalnız ", kayıtları açık" düştü (anlam aynı, kayıt bağlantıları sayfanın başında).
# Uzunluk kapısı aşağıda (KAPI 5): aralık dışıysa sayfa BASILMAZ.
BASLIK = "Recla’nın kadrosu: robotlar, sistemler ve kayıtları"
# 25 Eyl: eski açıklama "Recla’yı kuran üç robot" diyordu (grup sayısı). Sayı yazılmaz: arama sonucunda bayatlamasın.
# 26 Eyl (#73 magician 13): açıklama <160 karakter (12-MAGICIAN §3 M13); 174'ten kısaltıldı, kapı aşağıda.
# 27 Eyl (#74 birleşmesi): 151 karakter, D4 aralığı 150-160 da tutuyor; iki kapı birlikte.
# 27 Eyl (K51): "kuran robotlar" → "inşa eden robotlar" (kurdu yalnız PCS Yazılım); 151 → 155 karakter.
DESC = ("Recla’yı inşa eden robotlar, asistan robotları ve sistemleri diskten ve kayıttan sayıldı. "
        "Her hizmet satırı kaynak izini taşıyor. İş ortağı sonucu henüz yok.")
if not len(DESC) < 160 or not len(BASLIK + " · Recla") < 60:
    raise SystemExit("kur_r: başlık %d / açıklama %d karakter; magician 13: başlık <60, açıklama <160. BASILMADI"
                     % (len(BASLIK + " · Recla"), len(DESC)))
head = ('<!doctype html><html lang="tr"><head><meta charset="utf-8">'
  '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">'
  '<link rel="canonical" href="https://recla.app/robots"><meta name="robots" content="index,follow">'
  '<meta property="og:type" content="website"><meta property="og:url" content="https://recla.app/robots">'
  '<meta property="og:title" content="' + BASLIK + ' · Recla"><meta property="og:description" content="' + DESC + '">'
  '<meta property="og:image" content="https://recla.app/public/og-cover.png"><meta name="twitter:card" content="summary_large_image">'
  '<meta name="theme-color" content="#F6F4EF" media="(prefers-color-scheme: light)">'
  '<meta name="theme-color" content="#1B1A17" media="(prefers-color-scheme: dark)">'
  '<link rel="icon" type="image/svg+xml" href="/icon.svg">'
  '<style>:root{color-scheme:light dark}html,body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style>\n'
  "<title>" + BASLIK + " · Recla</title>\n"
  '<meta name="description" content="' + DESC + '">\n'
  "<style>\n" + CSS + EK_CSS + _HK.CSS + _KS.CSS + __import__("kur_ortak").MENU_CSS + __import__("kur_ortak").ALT_CSS + "</style></head><body>\n")

def jsonld():
    # Kurum düğümü öteki sekiz sayfayla AYNI kaynaktan (F7b · kETG9fgX NAP birebir · nbjnnQSi): önce burada ayrı, adressiz ve
    # tüzel adsız bir Organization vardı.
    # 25 Eyl (D6): kurum düğümü artık ŞİRKETİ (PCS Yazılım) anlatır; sayfanın açıklaması şirketin açıklaması değildir,
    # yalnız WebPage düğümünde durur (önce buraya da "description=DESC" ekleniyordu).
    org = dict({"@context": "https://schema.org"}, **ld_kurum())
    sayfa = {"@context": "https://schema.org", "@type": "WebPage", "name": BASLIK,
             "url": "https://recla.app/robots", "description": DESC, "inLanguage": ["tr", "en"],
             "isPartOf": {"@type": "WebSite", "name": "Recla", "url": "https://recla.app/"},
             # Geçici gün: basılı gövde tamamlanınca sayfa_tarihi() üzerine yazar (aşağıda, kapılardan önce).
             "dateModified": "%04d-%02d-%02d" % (__import__("datetime").date.today().timetuple()[:3])}
    sss = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q_tr,
         "acceptedAnswer": {"@type": "Answer", "text": c_tr}} for q_tr, q_en, c_tr, c_en, ids in SSS]}
    # D6: hizmeti PCS Yazılım verir (provider), Recla markasıyla (brand, kurum düğümünün içindeki #marka). serviceType
    # görünür metne dayanır: "Pazarlama teşhisi" sitenin görünür metninde yok; "müşteri kaçağı teşhisi" / ve /randevu'da var.
    hizmet = {"@context": "https://schema.org", "@type": "Service",
              "name": "On beş dakikalık alıcı kaçağı teşhisi",
              "serviceType": "Alıcı kaçağı teşhisi", "provider": {"@id": "https://recla.app/#kurum"},
              "brand": {"@id": "https://recla.app/#marka"},
              "areaServed": "TR", "url": "https://recla.app/#teshis-formu",
              # Kullanıcı 29 Eyl 19:1x "ucretsiz yok artik" (hafıza ucretsiz-ilk-is-yok; #120 ile aynı dil): fiyat/ücretsiz iddiası yok.
              "offers": {"@type": "Offer", "description": "On beş dakika, tek görüşme; kurulum ayrı fiyatlanır."}}
    return "".join('<script type="application/ld+json">' + json.dumps(x, ensure_ascii=False) + "</script>\n"
                   for x in (org, sayfa, sss, hizmet))

# Kesme işareti tek biçim (’) BÜTÜN sözlükte (denetçi 20260926-195327-pr73: EN'de hizmet bölümleri ve rol dökümü düz ' taşıyordu;
# kadro ve hero kıvrıktı). Yalnız /robots'un sözlüğü: aynı metinler / ve /yatirimci'de kendi basımlarıyla kalır.
# Kilitli ipucu cümlesi (IZ_NASIL_*) birebir kalır; kaynak alıntıları (RC_SOZ) sözlükte değil, dokunulmaz.
for _kk in list(m.en):
    for _dil, _ip in ((m.tr, __import__("kur_ortak").IZ_NASIL_TR), (m.en, __import__("kur_ortak").IZ_NASIL_EN)):
        _on, _a, _son = _dil[_kk].partition(_ip)
        _dil[_kk] = _KD.kesme(_on) + _a + _KD.kesme(_son)

# 5 Eki (#138 onarım 3 · şef da92227b): /robots'un sayı kutuları SAYMAZ. Ortak hareket.js (a3) kutuyu görünür olunca 0'dan 900 ms
# sayıyordu; bu sürede kutu aynı ekrandaki paragraftan farklı sayı gösterdi (ekran görüntüsü: paragraf "2085 robot" ↔ kutu "1902
# robot", bütün kutular aynı 0,912 oranında: sayımın ortası). Ara değer yanlış bilgidir (XJUqWH34) ve K1 "iki yer arası çelişki 0"
# ekranda bozulur. Ortak dosya DEĞİŞMEZ (65 sayfaya gömülü; kilitli supervise çıktısı bayt değişir, supervise-kilit kırılır: ölçüldü),
# yalnız bu sayfanın gömülü kopyasında a3 bloğu "işaretle, metne dokunma"ya iner. Blok bulunamazsa basım DURUR.
import re as _re_h
_A3 = _re_h.compile(r'  /\* a3 · sayaç:.*?\n  \},0\.5\);\n', _re_h.S)
if len(_A3.findall(__import__("kur_ortak").HAREKET)) != 1:
    raise SystemExit("kur_r: hareket.js a3 sayaç bloğu bulunamadı (tek olmalı); /robots sayı kutuları sayardı. BASILMADI")
HAREKET_SAYMASIZ = _A3.sub('  /* a3 · sayaç (/robots kopyası): değer HTML\'de basılı ve OLDUĞU GİBİ kalır; sayma yok (kur_r HAREKET_SAYMASIZ). */\n'
                           '  kur("[data-sayac]",function(b){ b.setAttribute("data-acildi","1"); },0.5);\n', __import__("kur_ortak").HAREKET)

kuyruk = (__import__("kur_ortak").ortak_alt(kendi="/robots") + jsonld() + "<script>\n" + __import__("kur_ortak").MENU_JS + "\n</script>\n<script>\nwindow.RC_KIMLIK = " + json.dumps(KIM, ensure_ascii=False) + ";\n"
          "window.RC_SOZ = " + json.dumps(SOZ, ensure_ascii=False).replace("\u2014", "\\u2014") + ";\n" + DAVRANIS + "\n</script>\n"
          "<script>\n" + TOGGLE.replace("__TR__", json.dumps(m.tr, ensure_ascii=False)).replace("__EN__", json.dumps(m.en, ensure_ascii=False)) + "\n</script>\n" +
          "<script>\n" + _HK.js() + "\n</script>\n" +
          "<script>\n" + _KS.js(KALICI) + "\n</script>\n" +
          "<script>\n" + HAREKET_SAYMASIZ + "\n</script>\n")

YAZI_TR = {1:"bir",2:"iki",3:"üç",4:"dört",5:"beş",6:"altı",7:"yedi",8:"sekiz",9:"dokuz",10:"on",
           11:"on bir",12:"on iki",13:"on üç",14:"on dört",15:"on beş",16:"on altı",
           17:"on yedi",18:"on sekiz",19:"on dokuz",20:"yirmi"}   # 17-20: 1 Eki (KAYITLI_SKILL 17, C6) basım KeyError: 17
YAZI_EN = {1:"one",2:"two",3:"three",4:"four",5:"five",6:"six",7:"seven",8:"eight",9:"nine",10:"ten",
           11:"eleven",12:"twelve",13:"thirteen",14:"fourteen",15:"fifteen",16:"sixteen",
           17:"seventeen",18:"eighteen",19:"nineteen",20:"twenty"}
SAY = {"kurulu": sum(1 for g, a, sk, k in SISTEMLER if k), "toplam": len(SISTEMLER)}
for g in ("organized", "optimized", "systemized"):
    satirlar = [x for x in SISTEMLER if x[0] == g]
    SAY[g] = (sum(1 for x in satirlar if x[3]), len(satirlar))

# KAPI 1: sayfada anılan skill kümesi ile diskteki küme birebir olmalı (08:06 tuzağı bir daha olmasın)
fazla = O["skiller"] - KULLANILAN
assert not fazla, "diskte kurulu skill var ama sayfada satırı yok: " + ", ".join(sorted(fazla))
# KAPI 2: kurulu satır sayısı = diskteki skill sayısı
assert SAY["kurulu"] == len(O["skiller"]), "kurulu satır %d ≠ diskteki skill %d" % (SAY["kurulu"], len(O["skiller"]))
# KAPI 3: grup sayaçları toplamı genel toplamı vermeli
assert sum(SAY[g][1] for g in ("organized", "optimized", "systemized")) == SAY["toplam"]
assert sum(SAY[g][0] for g in ("organized", "optimized", "systemized")) == SAY["kurulu"]

doc = head + "\n".join(P) + "\n" + kuyruk + "</body></html>\n"
YER = {
  "@@KURULU@@": str(SAY["kurulu"]),
  "@@KURULU-YAZI-TR@@": YAZI_TR[SAY["kurulu"]],
  "@@KURULU-YAZI-EN@@": YAZI_EN[SAY["kurulu"]],
  "@@ROBOT@@": str(ENS["robot"]),          # önce grup sayısıydı (3): "3 robot" buradan geliyordu
  "@@TOPLAM@@": str(SAY["toplam"]),
}
for g, etiket in (("organized", "ORGANIZED"), ("optimized", "OPTIMIZED"), ("systemized", "SYSTEMIZED")):
    k, t = SAY[g]
    # 26 Eyl (#73 öz-denetim 2): "sistem" kadro envanterinin 60 sistemiyle çakışıyordu (24+26+13 = 63 hizmet satırı ≠ 60 sistem).
    YER["@@%s-TR@@" % etiket] = "%d hizmet satırından %s kurulu" % (t, {1: "1’i", 2: "2’si", 3: "3’ü", 4: "4’ü", 5: "5’i", 6: "6’sı", 7: "7’si", 8: "8’i", 9: "9’u", 10: "10’u"}[k])
    YER["@@%s-EN@@" % etiket] = "%d of %d service rows installed" % (k, t)
# Kaynak izinin sayı cümlesi (MEKANIZMA-ADI §3.2 · §5): sayfadaki tekil kimlikler kart klasörüne göre sayılır. "Her satır 511'den"
# yazılamaz: /robots'ta Business Mastery ve Profit Systems kimlikleri de var. Sayılar basılı gövdeden, elle yazılmaz.
from kur_ortak import iz_cumlesi
YER["%%IZ_TR%%"], YER["%%IZ_EN%%"] = (_KD.kesme(x) for x in iz_cumlesi(doc))   # kaynak alanları bölümünde (hero'dan taşındı)
for a, b in YER.items():
    doc = doc.replace(a, b)
assert "@@" not in doc and "%%IZ_" not in doc, "doldurulmamış yer tutucu kaldı"
# Ölü CSS (öz-denetim 3. tur D7): ortak.css üç sayfanın; /robots kullanmadığını taşımaz. Ayıklama basılı gövdeye göre.
from kur_ortak import sayfa_ayikla
doc, _once = sayfa_ayikla(doc, "robots.html")
print("robots.html ölü CSS sınıfı: %d → 0" % _once)
# Sayfa tarihi TEK KAYNAKTAN (24 Eyl, PR #51 öz-denetim 7. tur engel 2): dateModified basım günü değil, bu içeriğin git'te ilk
# göründüğü gün (içerik yeniyse basım günü). sitemap.xml'in /robots lastmod'u aynı işlevden basılır (kur_cerceve); iki gün
# ayrışırsa kur_cerceve basımı durur. Önce basım günüydü: sayfa 24 Eyl, sitemap 23 Eyl diyordu.
from kur_ortak import sayfa_tarihi, tarih_yaz
doc, _n = tarih_yaz(doc, sayfa_tarihi("robots.html", doc))
assert _n == 1, "robots.html: dateModified %d kez yazıldı (1 olmalı)" % _n
css_kapisi(doc, "robots.html")
hareket_kapisi(doc, "robots.html")
kunye_kapisi(doc, "robots.html")
terim_kapisi(doc, "robots.html")
k51_kapisi(doc, "robots.html")          # K51 (27 Eyl, #87): "Recla'yı kurdu/kuruyor" yalnız PCS Yazılım; robotlar "inşa ediyor"
# KAPI 5 (D4, 25 Eyl): başlık 50-60 · açıklama 150-160 (TBhS34km); aralık dışıysa BASILMAZ.
from kur_ortak import uzunluk_kapisi
uzunluk_kapisi(BASLIK + " · Recla", DESC, "robots.html")
# SAYFA SIRA KAPISI (şef 25 Eyl 23:4x): hero'dan tepe 4'e kadar robot ya da kaynak alanı adı 0; ilk anılan tepe adı The Reader.
_KD.sayfa_sira_kapisi(doc)

# ——— /robots/kadro: robotlar ve araçlar AD AD (27 Eyl, #78 hız) ———————————————————————————————————————————————————————
# /robots 589.117 bayt, Lighthouse mobil perf 80-82, LCP 3,6-3,9 sn; ağırlığın yarısı iki ad listesiydi (kur_kadro.KADRO_YOL notu).
# Liste silinmez, bu sayfaya taşınır: AYNI üretici, AYNI envanter (ENV), AYNI koşu; /robots'taki özet ve bağlantı yukarıda. Kabuk
# günlük sayfalarının kabuğu (kur_log.sayfa deseni: meta · kafa · ld · dil_ui · ust · yol izi · kuyruk), i18n sözlüğü bu sayfanın
# kendisi. Kapılar /robots'unkilerin hepsi: kadro · rozet · sayfa sırası (tepe kartı yok: aralık hero → ilk ad listesi) · css ·
# hareket · çip · künye · terim · uzunluk · h1 1. İKİ sayfa da geçerse ikisi birlikte yazılır (yarım basım yok).
import html as _html
from kur_ortak import Metin as _Metin, meta as _meta, kafa as _kafa, ld as _ld, dil_ui as _dil_ui, ust as _ust, kuyruk as _kuyruk, cip_kapisi
KADRO_REL = "robots/kadro/index.html"
KADRO_URL = "https://recla.app" + _KD.KADRO_YOL
# KİKS §EI3: CIKTI KA22 yolundaysa (<kök>/old/robots.html) kadro sayfası ka22_yol'un verdiği yere (eski /robots alt sayfaları arşivde:
#   _arsiv/old/robots/kadro); başka bir çıktı dizininde (sınama) yanına
_KOK = CIKTI.parent.parent.parent if CIKTI.parent.parent.name == "_arsiv" else CIKTI.parent.parent   # EK 14: <kök>/_arsiv/old/robots.html
KADRO_CIKTI = K22.yol(_KOK, KADRO_REL) if CIKTI.parent.name == "old" else CIKTI.parent / KADRO_REL
km = _Metin()
def _kkd(f, *a):
    """_kd'nin alt sayfa eşi: kesme işareti tek biçim (’) görünür metinde ve bu sayfanın TR/EN sözlüğünde."""
    bas = km.n
    h = f(km, *a)
    for kk in ("k%d" % i for i in range(bas + 1, km.n + 1)):
        km.tr[kk], km.en[kk] = _KD.kesme(km.tr[kk]), _KD.kesme(km.en[kk])
    return _KD.kesme(h)
# Başlık 50-60 · açıklama 150-160 (uzunluk_kapisi, TBhS34km). Sayı yazılmaz: arama sonucunda bayatlamasın (/robots DESC ile aynı kural).
KADRO_BASLIK = "Recla’nın kadrosu ad ad: görev robotları ve araçlar · Recla"
# C5 (öz-denetim 1): söz sayfada olana göre: robot satırında koşu ve tarih, araç satırında çağrı (önce "koşu, çağrı ve tarih her satırın yanında").
# 27 Eyl (K51): "kuran" → "inşa eden" (+4); ", ad ad" düştü (başlıkta var), 159 → 156 karakter.
KADRO_DESC = ("Recla’yı inşa eden robotların ve kullandıkları araçların tam listesi, kadro envanterinden. "
              "Robot satırında koşu ve tarih, araç satırında çağrı sayısı yazar.")
_kiz = ('<nav class="iz" aria-label="Konum"><a href="/">recla.app</a><span aria-hidden="true">›</span>'
        '<a href="/robots">' + km.s("robotlar", "robots") + '</a><span aria-hidden="true">›</span>'
        '<span aria-current="page">' + km.s("kadro, ad ad", "crew, by name") + "</span></nav>")
_khero = _kkd(lambda mm: '<section class="hero"><h1>' + mm.s("Robotlar ve araçlar ad ad", "Every robot and tool by name") + "</h1>"
    '<p class="duz">' + mm.s(
        "Kadronun tepesi The Reader; tepe kartları, adlı robotlar, sistemler ve bütün sayılar robotlar sayfasında. Bu sayfa aynı kadro "
        "envanterinin (%s) iki ad listesini taşır: görev adıyla her robot ile GEO ekibi ve adı yayında olan her araç. İki liste robotlar sayfasındaki özetle aynı sayımdan "
        "aynı anda basılır." % ENV_TR,
        "The top of the crew is The Reader; the top cards, the named robots, the systems and every number are on the robots page. This "
        "page carries the two name lists of the same crew inventory (%s): every robot by its task name with the GEO robot team, and every tool whose name is published. Both lists are "
        "printed at the same moment, from the same count as the summary on the robots page." % ENV_EN) + " " + _CIP("a0GjG6td", "XJUqWH34") + "</p>"
    '<p class="kayit-bag"><a href="/robots">' + mm.s("Robotlar sayfasına dön: kadro, sistemler ve sayılar", "Back to the robots page: crew, systems and numbers") +
    "</a></p></section>")
_KLISTE = _kkd(_KD.robot_listesi, ENV, _CIP, set(KIM)) + _kkd(_KD.arac_listesi_bolumu, ENV, _CIP, set(KIM))
# S9-3 · K59b (kullanıcı 29 Eyl 02:43 "Müşteri sayfasından çıksın"): görev adı ders başlığından türeyen satırlarda iç dil
# ("Deploy/Command Your Subagents Army" → "… Subagents Army robotu") kapalı <details> açılınca görünüyordu. Ad listesinde
# "Subagents Army" → "Subagents"; kalan iç dil kur_hareket.ic_maske ile (tek sözlük); çevrilemeyen kalırsa BASILMAZ.
# Ders başlığının kendisi (RC_KIMLIK baloncuk sözlüğü: kaynak adı) değişmez.
def _k59b_hucre(m_):
    t_ = re.sub(r"(?i)(?<![A-Za-z])(subagents)\s+army(?![A-Za-z])", r"\1", m_.group(1))
    y_ = _HK.ic_maske(t_)
    if y_ is None:
        sys.exit("K59b: kadro satırında çevrilemeyen iç dil (%s…). /robots/kadro BASILMADI" % t_[:24])
    return "<td>" + y_ + "</td>"
_KLISTE = re.sub(r"<td>([^<]*)</td>", _k59b_hucre, _KLISTE)
_KD.kadro_kapisi(_khero + _KLISTE, list(km.tr.values()), list(km.en.values()))
_KD.rozet_kapisi(_KLISTE, km.en)
_kimza = ('<p class="imza">' + km.s(
    "Listeler " + ENV_TR + " kadro envanterinden basıldı; sayılar o anın ölçümüdür. Zamanlı basım işi kurulu değil: robotlar iş ekledikçe "
    "sayılar değişir, bu sayfa ve robotlar sayfası elle koşulan bir sonraki basımda aynı sayımla birlikte yenilenir.",
    "The lists were printed from the crew inventory of " + ENV_EN + "; the numbers are that moment's measurement. No scheduled print job "
    "is installed: as the robots add work the numbers change, and this page and the robots page are refreshed together from the same "
    "count at the next print run by hand.")
    + "<br>" + kunye() + "</p>")
# Çip lejantı + ipucu cümlesi (ipucu kapısı: çipli sayfada ikisi birebir; kesme işaretine dokunulmaz, günlüklerle aynı cümle).
_klejant = '<section class="bolum">' + __import__("kur_ortak").legend(km) + "</section>"
_kiz_css = (".iz{display:flex;flex-wrap:wrap;gap:2px 6px;font-size:13px;color:var(--soluk);margin:-14px 0 22px}"   # kur_log.LOG_CSS ile aynı
            ".iz a{color:var(--soluk);text-underline-offset:2px}.iz [aria-current]{color:var(--murekkep);font-weight:600}\n")
_kdugum = {"@type": "WebPage", "@id": KADRO_URL + "#sayfa", "url": KADRO_URL, "name": KADRO_BASLIK, "description": KADRO_DESC,
           "inLanguage": ["tr", "en"], "isPartOf": {"@id": "https://recla.app/#site"}, "about": {"@id": "https://recla.app/#kurum"},
           "breadcrumb": {"@id": KADRO_URL + "#iz"},
           # Geçici gün: gövde tamamlanınca sayfa_tarihi() üzerine yazar (robots.html ile aynı yol; sitemap lastmod kur_cerceve'den).
           "dateModified": "%04d-%02d-%02d" % (_dt.date.today().timetuple()[:3])}
_kiz_ld = {"@type": "BreadcrumbList", "@id": KADRO_URL + "#iz", "itemListElement": [
    {"@type": "ListItem", "position": 1, "name": "Recla", "item": "https://recla.app/"},
    {"@type": "ListItem", "position": 2, "name": "Robotlar", "item": "https://recla.app/robots"},
    {"@type": "ListItem", "position": 3, "name": "Kadro, ad ad", "item": KADRO_URL}]}
_kesc = lambda x: _html.escape(x, quote=True)
kdoc = (_meta(KADRO_URL, "index,follow", _kesc(KADRO_BASLIK), _kesc(KADRO_DESC), _kesc(KADRO_BASLIK))
        + _kafa(_kesc(KADRO_BASLIK), _kesc(KADRO_DESC), EK_CSS + _kiz_css)
        + _ld(sayfa=_kdugum, ekstra=[_kiz_ld]) + "</head><body>" + JS_ISARET + _dil_ui()
        + '<main class="sayfa">' + _ust(km) + _kiz + _khero + _KLISTE + _klejant + _kimza + "</main>"
        + _kuyruk(km, "", canli=False, kutu=False) + "</body></html>\n")
kdoc, _kolu = sayfa_ayikla(kdoc, KADRO_REL)
kdoc, _n = tarih_yaz(kdoc, sayfa_tarihi(KADRO_REL, kdoc))
assert _n == 1, "%s: dateModified %d kez yazıldı (1 olmalı)" % (KADRO_REL, _n)
css_kapisi(kdoc, KADRO_REL)
hareket_kapisi(kdoc, KADRO_REL)
cip_kapisi(kdoc, KADRO_REL)
kunye_kapisi(kdoc, KADRO_REL)
terim_kapisi(kdoc, KADRO_REL)
k51_kapisi(kdoc, KADRO_REL)
uzunluk_kapisi(KADRO_BASLIK, KADRO_DESC, KADRO_REL)
_KD.sayfa_sira_kapisi(kdoc, 'id="robot-listesi"')
if kdoc.count("<h1") != 1:
    raise SystemExit("%s: h1 sayısı %d (1 olmalı). BASILMADI" % (KADRO_REL, kdoc.count("<h1")))
# BAĞLANTI KAPISI: /robots'tan alt sayfaya düz bağlantı (JS kapalıyken de) ve /robots'ta ad ad satır 0; alt sayfada satır = envanter.
_bag_n = doc.count('href="%s"' % _KD.KADRO_YOL) + doc.count('href="%s#' % _KD.KADRO_YOL)
_satir = lambda d, r: len(re.findall(r, d))
if _bag_n < 2 or _satir(doc, r'<tr data-r=') or _satir(doc, r'<tr data-a>') \
   or _satir(kdoc, r'<tr data-r="gorev">') != len(ENV["gorev_robotlari"]) or _satir(kdoc, r'<tr data-r="ordu">') != len(ENV["ordu"]) \
   or _satir(kdoc, r'<tr data-a>') != len(ENV["arac_tam"]):
    raise SystemExit("kur_r: ad ad listelerin yeri tutmuyor (bağlantı %d · /robots satır %d+%d · alt sayfa görev %d/%d · ordu %d/%d · araç %d/%d). BASILMADI"
                     % (_bag_n, _satir(doc, r'<tr data-r='), _satir(doc, r'<tr data-a>'), _satir(kdoc, r'<tr data-r="gorev">'), len(ENV["gorev_robotlari"]),
                        _satir(kdoc, r'<tr data-r="ordu">'), len(ENV["ordu"]), _satir(kdoc, r'<tr data-a>'), len(ENV["arac_tam"])))
# GİZLİ İĞNE KAPISI (5 Eki, #139 denetçi ✗ · şef da92227b): kayıttan basılan bölümler (kalıcı koşular · hareket) beş günlüğün gizli
# iğnelerinden (dizin, slug, aday/işletme adı parçaları; kur_log) birini taşıyorsa /robots BASILMAZ. Kamu metni bu bölgeleri saymaz
# (kur_log.KAYIT_BOLGE): bir koşu özeti adın kelimesini "kamu kelimesi" yapıp iğneyi söndüremez.
_kb = _KL.kayit_bolge_sorunlari(doc, _AD_IGNE)
if _kb:
    raise SystemExit("kur_r: %s (kayıt bölümü). BASILMADI" % _kb[0])
# Yayımlanan kayıt dosyaları da (robots/kalici.json · pano.json · <rol>/kosular.json; llms.txt tam kelime): ad iğnesi geçerse BASILMAZ
# (#139 denetçi 2. tur ✗: maske yalnız HTML kartındaydı, JSON'da ad HAM'dı). Kaynakta maske tools/robot/kalici.py ad_maskesi.
import kaynak_kimlik as _KKM   # KİKS §EE2: kaynak kimliği kamu metninden kalkar (tools/kur/kaynak_kimlik.py)
doc, kdoc = _KKM.gizle(doc)[0], _KKM.gizle(kdoc)[0]
_yd = _KL.yayin_dosya_sorunlari(os.environ.get("RECLA_HEDEF") or _KS.DEPO, _AD_IGNE, sabit=False)   # sayfa.veri() kökü; llms.txt kur_cevap'ta
if _yd:
    raise SystemExit("kur_r: yayımlanan dosyada %s. BASILMADI" % _yd[0])
CIKTI.parent.mkdir(parents=True, exist_ok=True)   # KA22: old/ yoksa aç
CIKTI.write_text(doc, encoding="utf-8")
KADRO_CIKTI.parent.mkdir(parents=True, exist_ok=True)
KADRO_CIKTI.write_text(kdoc, encoding="utf-8")
_ksiz = re.findall(r"TRW|The Real World|Real World|kamp[üu]s|Dojo|puzzle|cheatsheet", kdoc, re.I)
print("%s: %d karakter · %d bayt · ders kimliği %d · i18n %d · sızıntı %d · em dash %d · ölü CSS sınıfı %d → 0" %
      (KADRO_REL, len(kdoc), len(kdoc.encode("utf-8")), len(re.findall(r'<code class="k">', kdoc)), len(re.findall(r'data-i18n=', kdoc)),
       len(_ksiz), kdoc.count("—"), _kolu))

sizinti = re.findall(r"TRW|The Real World|Real World|kamp[üu]s|Dojo|puzzle|cheatsheet", doc, re.I)
print("robots.html: %d karakter · ders kimliği %d · i18n %d · sızıntı %d · em dash %d" %
      (len(doc), len(re.findall(r'<code class="k">', doc)), len(re.findall(r'data-i18n=', doc)), len(sizinti), doc.count("—")))
if sizinti: print("SIZINTI:", set(sizinti))
