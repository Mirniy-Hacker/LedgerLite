**English** · [Українська](README.uk.md)

# LedgerLite

**Lightweight mobile-first Mini-CRM for tracking client invoices, multi-step partial payments, and overdue balances with role-based access control.**

**[Open the demo](https://ledgerlite-hy4b.onrender.com/)** · [User guide](DEMO_GUIDE.md)

LedgerLite answers three questions for a small team: who owes us, how much, and for how long. A manager issues invoices and records payments in parts, while the balance, the status and the overdue days are worked out automatically. The owner sees the whole picture across the team.

<p>
  <img src="docs/en/desktop-overview.png" width="800" alt="The owner's overview: key figures, payment trend, debt by age, overdue invoices" />
</p>
<p>
  <img src="docs/en/desktop-invoice.png" width="800" alt="An invoice card opened over the list" />
</p>
<p>
  <img src="docs/en/mobile-overview.png" width="195" alt="The overview on a phone" />
  <img src="docs/en/mobile-debts.png" width="195" alt="Debts on a phone" />
  <img src="docs/en/mobile-invoice.png" width="195" alt="An invoice card on a phone" />
  <img src="docs/en/mobile-payment.png" width="195" alt="Recording a payment on a phone" />
</p>

The company names and notes in the demo are sample data in Russian, shown exactly as entered.

## What it does

- **Overview**: issued, received, debt and overdue amounts, a month-by-month trend, debt by age, the longest overdue invoices and the latest payments. On a computer it all fits on one screen; on a phone the blocks switch with tabs. The owner also compares managers.
- **Debts**: total debt, overdue amount, money received this month and debt split by age. You can call the client or record a payment straight from the list.
- **Invoices and payments**: any number of partial payments, automatic balance and status, and a history of every action. A payment entered by mistake is voided with a reason and stays in the history.
- **Clients**: contacts, notes, debt, invoices, payments and payment behaviour. The owner can hand a client over to another manager together with all the invoices.
- **Roles**: a manager works only with their own clients, the owner sees everything.
- **Fewer page changes**: invoices and clients open as a card over the list, so filters and your place in it are kept. Actions are available in the row, in the ⋮ menu and on right click.
- **Any screen**: from a 320 px phone to a 21:9 monitor. Tables choose their columns by the available width, and cards turn from tabs into tiles.
- **Three languages**: Ukrainian, English and Russian.

| Status | How it is set |
|---|---|
| Issued | when the invoice is created |
| Awaiting payment | the manager marks that the client has the invoice |
| Partially paid, Paid | only automatically, from the recorded payments |
| Refunded | only by the owner, with a reason; can be cancelled |

“Refunded” is an accounting mark. The application does not move money: the invoice is closed and leaves the debts, and its payments stay in the history.

## The rules behind it

- **Overdue** starts on the day after the due date, in the `APP_TIME_ZONE` time zone. Paid and refunded invoices are not debt.
- **The responsible manager** belongs to the client, and invoices and payments follow the client. There is one source, so access and reports cannot disagree.
- **Analytics** is calculated on the server from records already filtered by access. A manager gets only their own figures: the team section is absent from their API response, and someone else's identifier in a filter gives zeros.
- **Double payments** are prevented in three ways: an idempotency key in every new invoice and payment form, a lock on the invoice during the operation, and a question if a payment with the same amount and date already exists.
- **A lost connection** does not create duplicates: sending the same invoice or payment again returns the record already created, and without a network the form reports the error at once.
- **Overpayment** is impossible: the service checks it, and a PostgreSQL constraint backs it up.
- There is one currency per installation, set by `APP_CURRENCY`.

## Languages

The interface is in Ukrainian by default, with English and Russian available. The switch is in the profile menu and on the sign-in page, and the choice is remembered in the browser. Dates and number formats follow the language; the currency does not. Whatever people type in, such as names, descriptions and comments, is never translated.

- **Interface texts** live in typed catalogues in [`frontend/src/i18n`](frontend/src/i18n), with the three versions of a text side by side. A missing translation fails the build.
- **Server messages** go through Django gettext, and the language is taken from the `Accept-Language` header the interface sends.

**To add an interface text**, add an entry with `uk`, `en` and `ru` to a file in `frontend/src/i18n/messages` and show it with `t()`. Nouns after a number use `count()`, which picks the plural form.

**To add a server message**, wrap the source text (Russian in this code base) in `gettext`, translate it in each `backend/locale/*/LC_MESSAGES/django.po` and run `python manage.py compilemessages`, which needs GNU gettext. A test checks that the catalogues are complete and compiled.

**To add a language**, extend `LANGUAGES` and `Plural` in `frontend/src/i18n/index.tsx`; the compiler then lists every text to translate. On the server, add it to `LANGUAGES` in `settings.py` and create its catalogue in `backend/locale`.

## Architecture

React 19, TypeScript, HeroUI 3, Tailwind CSS 4 and Motion; Django 5.2 LTS with Django REST Framework; PostgreSQL. One Docker image serves both the API and the interface from the same address, so signing in works with ordinary protected cookies, without CORS or tokens kept in the browser.

```
backend/
  accounts/       users, roles, signing in, attempt limits
  crm/
    access.py     who sees what: every request starts here
    services.py   all changes: rights, lock, rule, history record
    selectors.py  reading: filters, sorting, balances, the debts report
    analytics.py  figures for a period: totals, months, debt age, manager comparison
    models.py     data and database constraints
    wording.py    amounts and history notes in the reader's language
  locale/         translations of server messages
frontend/src/
  api/            types, requests, cache
  components/     table, tabs, menus, side panel, charts
  features/       invoices and clients: cards, actions, forms
  i18n/           language choice and text catalogues
  lib/            dates, money, filters
  pages/          screens
```

Notifications, integrations and further analytics can be built on the `InvoiceEvent` table, which already holds every event of every invoice. New operations are added to `services.py` without touching the screens.

## Security

- **Rights are checked on the server** for every request. Records of other managers do not exist for a manager: the API answers 404, not “access denied”.
- **Session cookie**: `HttpOnly`, `SameSite=Lax` and, over HTTPS, `Secure`. Requests that change data are protected against CSRF.
- **Browser protection**: a Content Security Policy with `script-src 'self'`, HSTS, and no embedding in frames.
- **Sign-in attempts** are limited to 10 per minute per username from one address and 20 per minute per address. The limits also cover `/admin/`.
- **No leftovers**: API responses are not cached (`no-store`), and the interface clears its cache when the user changes.
- **Financial operations** run in one transaction with a row lock on the invoice and an idempotency key for each new invoice and payment. Database constraints reject overpayment and a status that does not match the payments.
- **History is append-only**: the interface and the API only add events. Payments are voided, not deleted.
- **Secrets** come from environment variables. Without `SECRET_KEY` the application does not start in production.

## Running it

You need Docker.

```bash
cp .env.example .env      # replace every value
docker compose up --build
```

Open http://localhost:8000. The usernames are `manager` and `owner`, the passwords are the ones in your `.env`. Demo data is created on the first start.

`APP_CURRENCY` (`UAH` by default) and `APP_TIME_ZONE` (`Europe/Kyiv`) are environment variables of the application. With Docker Compose, add them to `environment` of the `app` service.

<details>
<summary>Development without the application image</summary>

You need Python 3.11+, Node.js 24 and the database from `docker compose up db`.

```bash
cd backend
python -m venv .venv && . .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
export DEBUG=1 DATABASE_URL=postgres://ledgerlite:PASSWORD@127.0.0.1:5432/ledgerlite
python manage.py migrate && python manage.py createcachetable && python manage.py seed_demo
python manage.py runserver

cd frontend                                       # in a second terminal
npm ci && npm run dev                             # http://localhost:5173
```

`seed_demo` prints random passwords unless they are set in `DEMO_MANAGER_PASSWORD` and `DEMO_OWNER_PASSWORD`.
</details>

## Tests

```bash
cd backend && python manage.py test               # rules, rights, analytics isolation, parallel payments, languages
                                                  # needs DEBUG and DATABASE_URL, as above

cd frontend && npx playwright install chromium
export DEMO_MANAGER_PASSWORD=... DEMO_OWNER_PASSWORD=...
npx playwright test                               # browser scenarios at 390 px and on a desktop, against localhost:8000
E2E_BASE_URL=https://... npx playwright test smoke   # read-only, safe for a public demo
```

`flows` and `resilience` create data, so run them only against a local copy.

GitHub Actions runs the server tests and builds the interface with type checking on every push to `main` and every pull request. The browser scenarios are run locally.

## Deployment

The application is set up for the free tiers of Render (the container) and Neon (PostgreSQL that does not expire; Render's own free database is deleted after 30 days).

1. In [Neon](https://console.neon.tech), create a project in the Frankfurt region, press **Connect**, turn off **Connection pooling** and copy the connection string.
2. Open [Deploy to Render](https://render.com/deploy?repo=https://github.com/Mirniy-Hacker/LedgerLite) and fill in `DATABASE_URL`, `DEMO_MANAGER_PASSWORD` and `DEMO_OWNER_PASSWORD`. The rest is described in [render.yaml](render.yaml).
3. Migrations and demo data are applied on start. After that, Render deploys every commit to `main` automatically.

On the free tier the service goes to sleep after 15 minutes without visitors, and the next visit takes about a minute to open.

For real use, remove `DEMO_MODE` and create the owner with `python manage.py createsuperuser`. Manager accounts are created in `/admin/`. Financial data is deliberately absent there, so that it cannot be changed around the rules and the history.

## Who did what

- **Developer** ([Mirniy-Hacker](https://github.com/Mirniy-Hacker)): the task, the requirements for roles, statuses and security, the choice of stack and tools, acceptance.
- **AI** (Claude Code): architecture, code, interface design, tests and documentation, following that brief.
