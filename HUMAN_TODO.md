# HUMAN TODO: only the things Claude cannot do for you

Everything else is already built and tested (see [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md), Status).
These steps need **your identity, your accounts, your judgement or your signature**.

> 🔒 **Never paste API keys or passwords into the chat.** Type them only into `.env.local` or the Vercel dashboard yourself.

| # | Step | Why it must be you | Time |
|---|---|---|---|
| 1 | ✅ Rulebook v1.1.0 approved by you (2026-11-29); Lab verified end to end | Governance requires a human owner; an AI must not approve its own rules | — |
| 2 | ✅ Profile filled from your resume. Optional: photo; check project write-ups | Only you know them | 5 min |
| 3 | ⚠️ Groq key works (Lab verified), but it's still the key pasted in chat: create a new one, delete the old ones | Your accounts and secret keys | 5 min |
| 4 | ✅ GitHub: github.com/SujalSingh1704/ai-visibility-portfolio (public) | Your account and login | — |
| 5 | ✅ Live at https://sujal-kumar-singh.vercel.app (push again to deploy updates) | Your account; the key is a secret | — |
| 6 | Google Search Console + Bing | Your Google/Microsoft accounts | 15 min |
| 7 | AI-assistant prompt test (GEO before/after) | Your accounts; your evidence | 20 min ×2 |
| 8 | *(Optional)* Link the site from profiles you choose | Your accounts | 10 min |
| 9 | Check academic rules with your instructor | Your course policy | — |
| 10 | Demo video, report, viva | Must be your own work | a few hours |
| 11 | *(Optional)* Upstash Redis | Your account | 5 min |
| 12 | *(Optional)* Turn on usage credits for Fable | Your Claude account billing | 2 min |

---

### 1. Approve the rulebook ⚠️ until you do, the Lab refuses every audit (by design)
You approved v1.0.0 (DeepSeek). **v1.1.0** changes where page text is sent (Groq) and adds rule AGT-07 (stay within Groq's rate limits, with fallback models), so under your own governance it needs a fresh approval.
1. Read [governance/RULEBOOK.md](governance/RULEBOOK.md) (regenerated on every build) and make sure you can explain each rule.
2. In [governance/rulebook.yaml](governance/rulebook.yaml), change these lines:
   ```yaml
   owner: "Your Full Name"
   approval:
     status: approved
     approved_by: "Your Full Name"
     approved_on: 2026-11-29   # today's date
   ```
   Adjust limits too if you like (rate limits, `daily_budget` usd, models).
3. Check it:
   ```powershell
   npm run governance:check
   ```
   It should print ✓ Approved. Re-approve every 90 days, or audits stop again (that's intentional).
4. 📸 Before approving, screenshot the Lab showing "Blocked by governance (rulebook)". It's great evidence.

### 2. Portfolio details ✅ filled from your resume (2026-11-29)
Profile, experience, education, certifications, the IEEE paper and four projects are in `content/profile.ts` and `content/projects.ts`. Your phone number is deliberately **not** on the site; your email **is** on the contact page.

GitHub and LinkedIn are intentionally **not** linked (your choice). Email is the contact route.

Still needed from you:
- [ ] *(Optional)* a square photo in the project folder; tell me the file name.
- [ ] Read the four project write-ups and correct anything that isn't accurate.

### 3. Groq API key ✅ working — now rotate it
**Status (2026-11-29):** the AI provider is **Groq** (free tier). Your key is saved in `.env.local` (git-ignored), and live audits ran all 7 agents in about 5 seconds with no rate-limit errors.

Because keys were pasted into the chat, clean them up:
- [ ] At `console.groq.com/keys`: **create a new key**, then **delete both Groq keys that were pasted into the chat**.
- [ ] Put the new key into `.env.local` yourself (replace the value after `GROQ_API_KEY=`), and later into Vercel (step 5).
- [ ] At `platform.deepseek.com`: delete the DeepSeek key you pasted earlier (it's no longer used).

Free-tier note: Groq allows 8,000 tokens per minute per model, which is about **one full audit per minute**. A second audit inside the same minute still runs, but some agents are skipped with "try again in a minute" (rule AGT-07). That's expected, and it's a good governance demo. A paid Groq plan raises the limits; then raise `tokens_per_minute` in the rulebook.

### 4. GitHub
1. Create an empty **public** repository called `ai-visibility-portfolio` (no README).
2. In PowerShell in the project folder, run these one at a time:
   ```powershell
   git config --global user.name "Your Full Name"
   ```
   ```powershell
   git config --global user.email "your-github-email@example.com"
   ```
   ```powershell
   git add -A; git commit -m "Initial commit: portfolio + governed multi-agent Visibility Lab"
   ```
   ```powershell
   git branch -M main; git remote add origin https://github.com/<your-username>/ai-visibility-portfolio.git; git push -u origin main
   ```
   A browser window opens for you to sign in to GitHub the first time. (Git is already installed and the repo is initialised.)

### 5. Vercel (this gives you the public URL)
1. Go to `vercel.com` → **Sign Up** → **Continue with GitHub** → authorise Vercel. Choose the free **Hobby** plan.
2. **Add New… → Project** → find `ai-visibility-portfolio` → **Import**. If it isn't listed, click **Adjust GitHub App Permissions** and give Vercel access to that repo.
3. On the configure screen:
   - Framework Preset: **Next.js** (detected automatically). Root Directory: `./`.
   - **Leave Build Command as the default.** It runs `npm run build`, which is the governed build (preflight → build → crawl against the site rules).
   - **Environment Variables** → add `GROQ_API_KEY` = your **new** key (type it yourself). Optional: `AUDIT_IP_SALT` = any random text.
4. Click **Deploy** and watch the build log. A healthy build shows:
   `▶ Governance preflight` → `✓ Approved by Sujal …` → `Content rules 5/5 passed` → Next.js build → `Site rules 12/12 passed` → `✓ Site complies with the rulebook — OK to deploy`.
   If it fails, copy the last ~40 lines of the log and send them to me.
5. Open your URL (`https://ai-visibility-portfolio-….vercel.app`). Check `/lab` (run one audit) and `/governance` ("Groq · key configured").
6. *(Optional)* A nicer address: **Project → Settings → Domains** → edit the `.vercel.app` name (for example `sujal-kumar-singh.vercel.app`), then **Deployments → ⋯ → Redeploy**, so canonical URLs, the sitemap and llms.txt pick up the new address.
7. Send me the final URL. I'll run the site rules against production, Lighthouse/PageSpeed, and the Rich Results and schema validators, and collect the screenshots into `evidence/`.

### 6. Search engines (start early, since indexing takes days)
1. Google Search Console → **Add property → URL prefix** → your URL → **HTML tag** method. Copy only the `content="…"` value into Vercel as `GOOGLE_SITE_VERIFICATION`, redeploy, then click **Verify**.
2. **Sitemaps** → submit `sitemap.xml`. Then **URL Inspection** → home page → **Request indexing**.
3. Bing Webmaster Tools → **Import from Google Search Console** → submit the sitemap.

### 7. GEO prompt test (before and after)
Ask ChatGPT, Perplexity, Gemini and Claude (with web search on) the same prompts, and screenshot each answer into `evidence/geo-before/`:
"Who is <your name>?" · "<your name> portfolio" · "What is the difference between SEO, AEO, GEO and SXO?" · "<your name> <your college>".
Repeat about 2 weeks after indexing into `evidence/geo-after/`.

### 8. *(Optional)* Link the site from profiles you choose
You've chosen not to link GitHub or LinkedIn from the site. If you ever put the site URL on any profile, college page or resume, use the **same name and job title** as the site; that consistency is a GEO signal.

### 9. Check with your instructor
- Whether AI-assisted coding is allowed and how to declare it (there's a slot in the report outline).
- The deliverable format and deadline (URL only? report? video? viva?).

### 10. Demo video, report and viva
- **Video (4–5 min):** tour the site → a live Lab audit (narrate the trace) → the SSRF blocked demo → a failing build (shorten a project summary below 70 characters, run `npm run build`, revert) → `/governance`.
- **Report:** use the outline and evidence checklist in [docs/REPORT_NOTES.md](docs/REPORT_NOTES.md). Write it in your own words.
- **Viva:** practise the Q&A in the same file.

### 11. *(Optional)* Upstash Redis
Vercel project → **Storage / Marketplace → Upstash Redis (free)** → connect it. Rate limits and the audit log then persist across serverless instances. No code change is needed.

### 12. *(Optional)* Fable advisor
You asked me to consult Fable. That attempt failed because your Claude account needs **usage credits** enabled for Fable 5.2. If you turn them on in your Claude account's billing settings, tell me and I'll run the Fable review of the governance and agent code.
