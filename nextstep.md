# Next Steps — Inter-Airport Maroc MVP

Roadmap after the **Supabase backend integration**. Use this as the ordered plan from “it works” to “production-ready”.

---

## Where we are (done)

| Area | Status |
|------|--------|
| Supabase client (`src/supabaseClient.ts`) | ✅ Done |
| Env vars (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) | ✅ Done |
| Schema + seed (`supabase-schema.sql`) | ✅ Done |
| Data layer (`src/services/db.ts`) — CRUD + joins | ✅ Done |
| Realtime on `demandes` + `stocks` | ✅ Done |
| Demo fallback (`mockDb.ts`) when Supabase is missing | ✅ Done |
| Manager / Technician dashboards | ✅ Done |
| Connection smoke test (`npm run test:supabase`) | ✅ Done |
| RLS policies | ⚠️ Open (public `FOR ALL`) |
| Supabase Auth (login / session) | ❌ Not done |
| Atomic stock transfers | ❌ Not done |

**Current identity model:** users are switched from a profile dropdown + `localStorage`. Profiles are created with random UUIDs and are **not** linked to `auth.users`.

---

## Priority order

### 1. Verify live Supabase (do this first)

Before new features, confirm the cloud project is healthy.

1. Open the Supabase SQL Editor and run `supabase-schema.sql` (if not already applied).
2. Confirm Realtime is enabled for `demandes` and `stocks` (Dashboard → Database → Publications).
3. Run:
   ```bash
   npm run test:supabase
   ```
4. Start the app (`npm run dev`) and check the navbar: **not** “Mode Démo”.
5. Smoke-test the full flow:
   - Technicien A creates a **demande**
   - Technicien B **proposes** stock
   - Manager **validates**
   - Technicien A **confirms reception**
   - Check `transfert_logs` and stock quantities

**Exit criteria:** multi-browser / multi-profile flow works against real Supabase without falling back to mock data.

---

### 2. Seed real user profiles in Supabase

The schema seeds sites, pieces, and stocks — **not profiles**. Without rows in `profiles`, the UI shows “Aucun profil utilisateur”.

**Do now (SQL or Table Editor):**

```sql
INSERT INTO public.profiles (id, nom_complet, role, site_id) VALUES
  (gen_random_uuid(), 'Manager National', 'Manager', 'd11e2f9d-7212-4fb8-8d0c-11234c89da1b'),
  (gen_random_uuid(), 'Tech Casablanca', 'Technicien', 'd11e2f9d-7212-4fb8-8d0c-11234c89da1b'),
  (gen_random_uuid(), 'Tech Oujda', 'Technicien', 'c53f3e9c-197e-4cfc-a492-9646c05daef4'),
  (gen_random_uuid(), 'Tech Nador', 'Technicien', 'b27f4d2c-81e1-456f-8013-6447881023a8');
```

Later (step 3), replace these free-form IDs with real `auth.users` IDs.

---

### 3. Supabase Auth (login) — highest product priority

Replace the profile switcher with real authentication.

| Task | Detail |
|------|--------|
| Enable Auth | Email/password (or magic link) in Supabase Auth |
| Link profiles | `profiles.id` = `auth.users.id` (FK optional but recommended) |
| Sign-up / invite flow | Manager invites tech, or admin creates users in dashboard |
| Login UI | Login page; remove “impersonate any profile” for production |
| Session | `supabase.auth.getSession()` + `onAuthStateChange` in `App.tsx` |
| Logout | Clear session + redirect |
| Role gate | Load `profiles` for `auth.uid()`; render Manager vs Technicien |

**Suggested files to touch:**

- `src/supabaseClient.ts` — keep client; add auth helpers if useful
- `src/App.tsx` — session state instead of `localStorage` user id
- New: `src/components/Login.tsx` (or `AuthGate.tsx`)
- `src/services/db.ts` — `createProfile` should use Auth user id, not `crypto.randomUUID()` alone

**Trigger on new user (recommended SQL):**

```sql
-- After Auth signup, auto-create a blank profile row (role/site set by manager later)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, nom_complet, role, site_id)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'nom_complet', NEW.email), 'Technicien', NULL);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

---

### 4. Real Row Level Security (RLS)

Today every table has `USING (true) WITH CHECK (true)` — fine for a demo, **unsafe for production** (anyone with the anon key can read/write everything).

**Target policy model:**

| Table | Who can read | Who can write |
|-------|--------------|---------------|
| `sites`, `pieces` | All authenticated | Manager only (or service role) |
| `profiles` | Authenticated (maybe limited columns) | Manager; user can update own name |
| `stocks` | Authenticated | Technicien on **own site**; Manager all sites |
| `demandes` | Authenticated | Create if own site; propose/validate by role/status |
| `transfert_logs` | Authenticated (Manager full; Tech own site) | Insert via trusted path only |

**Implementation tip:** express rules with `auth.uid()` + join to `profiles`:

```sql
-- Example: technicians only update stock of their airport
CREATE POLICY "tech_update_own_site_stock" ON public.stocks
  FOR UPDATE TO authenticated
  USING (
    site_id = (SELECT site_id FROM public.profiles WHERE id = auth.uid())
  );
```

Drop the permissive MVP policies once Auth + new policies are live.

---

### 5. Atomic stock operations (race-condition fix)

Client-side read → check → update on stock is **not safe** under concurrency (two techs proposing the same last unit).

**Next technical step:**

1. Add Postgres functions (RPCs), e.g.:
   - `decrement_stock(p_site_id, p_piece_id, p_amount)`
   - `valider_demande(p_demande_id)` — reserve stock + set status in one transaction
   - `confirmer_reception(p_demande_id)` — credit requester + log + close demande
2. Call them from `db.ts` via `supabase.rpc(...)`.
3. Use `SELECT … FOR UPDATE` or conditional `UPDATE … WHERE quantite >= amount` inside the function.

This is the most important **data integrity** step after Auth/RLS.

---

### 6. Product / UX improvements

After backend hardening, improve the app surface:

1. **Loading / error states** — surface Supabase errors in the UI (today many paths only `console.error` and fall back to mock).
2. **Disable silent mock fallback in production** — if Supabase fails, show an error, do not mix live + localStorage data.
3. **Filters & search** — stock by site/piece, demandes by status.
4. **Notifications** — toast already exists; optional browser/email alerts on new demandes for managers.
5. **Export** — `jspdf` is already a dependency; export stock snapshot / transfer history PDF.
6. **Barcode** — scan or print `code_barre` for warehouse use.
7. **Mobile layout** — technicians often work on phone/tablet at the site.

---

### 7. Deploy

| Step | Notes |
|------|--------|
| Host frontend | Vercel, Netlify, or Cloudflare Pages |
| Env vars | Set `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` in host dashboard |
| Never expose service role key | Only anon key in the browser |
| Custom domain (optional) | Point DNS at the host |
| HTTPS | Required for Auth redirects |

---

### 8. Tests & quality

| Level | What to add |
|-------|-------------|
| Keep | `npm run test:supabase` smoke test |
| Unit | Pure helpers (status transitions, quantity rules) |
| Integration | RPC functions against a staging Supabase project |
| E2E (optional) | Playwright: login → demande → propose → validate → receive |
| CI | `npm run lint` + connection test with secrets in GitHub Actions |

---

## Suggested sprint plan

### Sprint A — “Live & usable” (1–2 days)
- [ ] Schema applied + Realtime verified  
- [ ] Profiles seeded  
- [ ] Full workflow tested on real data  
- [ ] Fix any query/RLS errors from the smoke test  

### Sprint B — “Secure identity” (3–5 days)
- [ ] Supabase Auth login/logout  
- [ ] Profile linked to `auth.users`  
- [ ] Role-based dashboard from session  
- [ ] First real RLS policies (at least: authenticated-only, role-based stock write)  

### Sprint C — “Correct stock math” (2–4 days)
- [ ] RPC functions for validate / receive / decrement  
- [ ] Remove multi-step client updates that can race  
- [ ] Manual concurrency test (two tabs, last unit)  

### Sprint D — “Ship” (2–3 days)
- [ ] Deploy frontend  
- [ ] Production env vars  
- [ ] Tighten RLS, remove demo impersonation  
- [ ] README update (real runbook, not AI Studio boilerplate)  

---

## Do not do yet (or keep optional)

- Gemini / AI features — not required for stock entraide core  
- Complex multi-warehouse hierarchy — current site model is enough  
- Native mobile app — responsive web first  
- Full offline mode — Realtime + online is the MVP path  

---

## Quick reference — key project files

```
supabase-schema.sql          → tables, seed, RLS (MVP), Realtime
src/supabaseClient.ts        → client + isSupabaseConfigured()
src/services/db.ts           → all Supabase / mock data operations
src/services/mockDb.ts       → localStorage demo
src/App.tsx                  → state, handlers, realtime subscriptions
src/components/*Dashboard.tsx→ Manager / Technician UI
tests/supabase-connection.test.ts
```

---

## Immediate action (today)

1. Run `npm run test:supabase`  
2. Seed at least one Manager + two Techniciens (different sites)  
3. Walk the demande → proposition → validation → réception path  
4. Start **Sprint B: Supabase Auth** once the live path is green  

When Auth is in place, the next document to update is this file: mark Sprint A complete and expand Sprint B into concrete tickets (Login page, session hook, RLS SQL migration file).
