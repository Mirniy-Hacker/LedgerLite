**English** · [Українська](DEMO_GUIDE.uk.md)

# LedgerLite: user guide

Live demo: https://ledgerlite-hy4b.onrender.com/ · [About the project](README.md)

**Contents**

1. [What LedgerLite is](#1-what-ledgerlite-is)
2. [Signing in and roles](#2-signing-in-and-roles)
3. [Languages](#3-languages)
4. [Finding your way around](#4-finding-your-way-around)
5. [Overview](#5-overview)
6. [Debts](#6-debts)
7. [Invoices](#7-invoices)
8. [Clients](#8-clients)
9. [Forms](#9-forms)
10. [Invoice statuses](#10-invoice-statuses)
11. [How the figures are calculated](#11-how-the-figures-are-calculated)
12. [Walkthrough: from a new client to a refund](#12-walkthrough-from-a-new-client-to-a-refund)
13. [Limitations](#13-limitations)
14. [Troubleshooting](#14-troubleshooting)

---

## 1. What LedgerLite is

LedgerLite is a small CRM for a team that invoices clients and is paid in parts. It shows who owes money, how much, and for how long.

A manager looks after their own clients, issues invoices and records payments. The balance, the status and the overdue days are calculated automatically. The owner sees the whole team, compares managers and records refunds.

<img src="docs/en/desktop-overview.png" width="800" alt="The owner's overview: key figures, payment trend, debt by age, overdue invoices" />

---

## 2. Signing in and roles

Enter your **Username** and **Password** and press **Sign in**. A session lasts 7 days. **Sign out** is in the profile menu.

The demo has two accounts, `manager` and `owner`. The author provides the passwords on request: [Mirniy-Hacker](https://github.com/Mirniy-Hacker) on GitHub. Company names, contacts and notes in the demo are sample data in Russian. The database is shared by everyone who tries the demo, so do not enter real personal data.

| Action | Manager | Owner |
|---|---|---|
| See clients, invoices and payments | their own | all |
| Create clients and invoices | under their own name | for any manager |
| Record and void payments | on their own invoices | on any invoice |
| Edit clients and invoices | their own | any |
| See analytics | their own figures | the whole team and each manager |
| Hand a client over to another manager | no | yes, with all the invoices |
| Record and cancel a refund | no | yes |

The server checks these rights on every request. For a manager, a colleague's record looks as if it did not exist.

---

## 3. Languages

The interface is available in Ukrainian (the default), English and Russian.

- **On the sign-in page** the language button is next to the logo.
- **After signing in** open the profile menu and choose under **Language**.

The screen changes at once and stays where it was. The choice is remembered in this browser, so another device starts in Ukrainian.

Dates and number formats follow the language, and the currency stays the same. The calendar in date fields belongs to the browser and uses the browser's own language. Names, descriptions, comments and reasons are shown exactly as people entered them.

---

## 4. Finding your way around

| Element | What it does |
|---|---|
| Side menu (at the bottom on a phone) | Opens **Overview**, **Debts**, **Invoices** and **Clients**. The number next to **Debts** is the count of overdue invoices |
| **Collapse** | Leaves only the icons in the side menu; the choice is remembered. On a tablet the menu is always collapsed |
| **+** on a phone | **New invoice** or **New client** |
| Your name at the bottom left (initials at the top on a phone) | Profile menu: role, **Language**, **Sign out** |
| Click on an invoice or a client name | Opens a card over the list. Filters and your place in the list are kept |
| ⋮ or right click on a row | Actions for that record |
| **Open page** (the arrows icon in a card) | Opens the full page of the invoice or client |

Lists show 20 records at a time, and **Show more** loads the next ones. On screens narrower than a computer monitor all filters are under **Filters**; **Reset filters** clears them.

Filters, sorting and the open card are kept in the page address. You can send the link to a colleague, and the browser's Back button closes the card.

---

## 5. Overview

- **Period**: **3 months**, **6 months** (the default) or **12 months**. The owner can also filter by **Manager**.
- **Key figures**: **Issued**, **Received**, **Debt** and **Overdue**. The last two open the matching list.
- **Payment trend**: issued and received amounts by month. Point at a month to see the exact figures.
- **Managers** (owner only): figures for each manager and their **Overdue share**. Click a name to narrow the whole overview to that person, and click again to return to the team.
- **Debt by age**: how long the debt has been overdue. Click a line to open those invoices in **Debts**.
- **Longest overdue**: the invoices to deal with first. **All** opens the full list.
- **Latest payments**: **More** shows up to 20 of them.
- **Create**: a new invoice or client.

On a phone or tablet the blocks are arranged in tabs with shorter names: **Trend**, **Debt age**, **Managers**, **Overdue** and **Payments**.

---

## 6. Debts

- **Summary**: **Total debt**, **Overdue**, money **Received** this month and a bar of debt by age. Click an age group to keep only its invoices, and click again to see all.
- **Search**: client, phone or invoice.
- **Filters**: **Debt age**; the owner also has **Manager**.
- **Sort**: **Days overdue**, **Debt amount** or **Client, A–Z**.
- **List**: clients with their unpaid invoices underneath. The arrow folds one client; on a tablet or computer, the button at the top folds or unfolds all of them.
- **Actions**: the phone icon calls the client, and **Payment** records a payment on the invoice. In a narrow list the **Payment** button is only an icon.

---

## 7. Invoices

### The list

- **Search**: client, number or description.
- **Invoice status**: **All statuses**, **Unpaid**, **Overdue**, **Issued**, **Awaiting payment**, **Partially paid**, **Paid**, **Refunded**. **Unpaid** combines every invoice that still has a balance.
- **Sort**: by date, due date, balance, amount or client, in both directions. In a table you can also click a column heading.

The set of columns depends on the width of the table. On a wide monitor the client, number, description and dates have columns of their own; in a narrow table they are gathered into two lines.

### The invoice menu

Only the actions possible in the current status are shown:

- **Record payment**, **View invoice**, **View client**, **Edit invoice**;
- **Sent, awaiting payment** for an **Issued** invoice, and **Move back to “Issued”** for one that is **Awaiting payment**;
- **Copy number**, **Open invoice page**;
- **Record refund** and **Cancel refund**, for the owner only.

On a phone, an unpaid invoice has the payment button in its row instead of ⋮. The other actions are in the invoice card.

### The invoice card

<img src="docs/en/desktop-invoice.png" width="800" alt="An invoice card opened over the list" />

The top of the card shows the status, the amount **Left to pay**, the due date and how much has been paid. **Record payment** is the main action. **Mark as sent** is shown while the invoice is **Issued**; it only changes the status and does not send anything.

Below are three tabs:

- **Payments**: date, method, author, comment and the balance after each payment. The **Void payment** icon (⊘) cancels a payment recorded by mistake.
- **Client**: contacts, the client's total debt and **Other unpaid invoices**.
- **History**: every action with its date, author and change of status.

On a tablet or computer the full page shows all of this at once and adds **Payment progress**, a chart of how the balance went down against the due date.

---

## 8. Clients

### The list

- **Search**: name, contact or phone. A phone number is found in any format.
- **Filters**: the owner has **Manager**.
- **Sort**: by name, debt, overdue amount or number of invoices.
- **Client menu**: **View client**, **New invoice**, **Edit client**, **Call**, **Copy phone**, **Open client page**.

### The client card

The card shows the **Debt** and the **Overdue** amount, the **New invoice** and **Call** buttons, and three tabs: **Invoices**, **Payments** and **Details**. Unpaid invoices come first, and **Show closed** adds the rest.

On a tablet or computer the full page shows more:

- contacts and a **Copy contacts** button;
- debt, overdue amount, and amounts issued and received over 12 months;
- **Unpaid** invoices with the nearest or most overdue due date first, then **Closed invoices**;
- the monthly trend and **Latest payments**;
- **Payment behaviour**: how many payments of the last 12 months came **On time** or **Late**, and the average delay;
- **Debt by age** and **Details** with the note and the date the client was added.

---

## 9. Forms

**New invoice**

- **Client**, **What the invoice is for**, **Amount**, **Invoice date** and **Due date**. The 7, 14 and 30 day buttons set the due date for you.
- **Already sent, awaiting payment** creates the invoice in the **Awaiting payment** status.
- The owner can also choose the **Responsible manager**. **Any, follows the client** is the usual choice.

**Edit invoice** changes the description, the amount and the dates. The amount cannot be lower than what is already paid.

**Record payment**

- **Payment amount**, with **Full balance** and **Half** buttons. The amount left after the payment is shown below it.
- **Date**, not later than today.
- **Method**: **Bank transfer**, **Card**, **Cash** or **Other**.
- **Comment**, optional.

If a payment with the same amount and date is already on the invoice, the form asks before recording another one.

**New client**

- **Company or name** is required. **Contact person**, **Phone**, **Email** and **Note** are optional.
- The owner also selects the **Responsible manager**. Changing the manager later moves all of the client's invoices and payments too.

---

## 10. Invoice statuses

| Status | When |
|---|---|
| **Issued** | the invoice has been created |
| **Awaiting payment** | a manager has marked that the client has the invoice |
| **Partially paid** | part of the amount has been paid |
| **Paid** | the whole amount has been paid |
| **Refunded** | the owner has recorded a refund with a reason |

**Partially paid** and **Paid** are set only by payments and cannot be chosen by hand. If the only payment is voided, the invoice returns to **Awaiting payment**.

There is no separate “overdue” status: overdue days are calculated on every request.

---

## 11. How the figures are calculated

**Debt**

- **Paid** is the sum of all payments on the invoice that have not been voided.
- **Balance** is the invoice amount minus what is paid. A refunded invoice has no balance.
- **Debt** is the sum of the balances of unpaid invoices.

**Overdue**

- Days overdue = today − due date. On the due date itself the invoice is not overdue yet.
- “Today” is decided by the server in the time zone of the installation (Kyiv by default).
- The groups are **Not due yet**, **1–30 days**, **31–60 days** and **Over 60 days**.

**Analytics**

- A period of N months is the current month and the N − 1 months before it, from the first day.
- **Issued** is counted by the invoice date and **Received** by the payment date, so the two may refer to different invoices.
- **Debt** and **Overdue** are always as of today, whatever the period.
- **Overdue share** is the overdue debt divided by the whole debt.
- **Payment behaviour** compares the date of each payment with the due date of its invoice. The average delay counts only late payments.
- Voided payments and refunded invoices are left out everywhere. A refund therefore also changes the figures of past months.

### Example

Today is 20 June. A client has three invoices:

| Invoice | Issued | Due | Amount | Paid | Balance |
|---|---|---|---|---|---|
| A | 1 May | 15 May | 10,000 | 4,000 on 10 May | 6,000 |
| B | 10 June | 24 June | 5,000 | nothing | 5,000 |
| C | 2 April | 16 April | 8,000 | 8,000 on 20 April | 0 |

- **Debt**: 6,000 + 5,000 = 11,000. Invoice C is paid and adds nothing.
- **Overdue**: 6,000. Invoice A is 36 days late and falls into **31–60 days**; invoice B is **Not due yet**.
- **Overdue share**: 6,000 ÷ 11,000 = 55%.
- **Issued** over 3 months (April to June): 10,000 + 5,000 + 8,000 = 23,000.
- **Received** over 3 months: 4,000 + 8,000 = 12,000.
- **Payment behaviour**: one payment on time, one late, 4 days late on average.

---

## 12. Walkthrough: from a new client to a refund

1. **Add a client.** Open **Clients**, press **New client**, fill in **Company or name** and press **Add client**. For a manager, the client becomes theirs automatically.
2. **Create an invoice.** Press **New invoice** in the client card. Enter what it is for, the amount 10,000 and a due date in 14 days, then press **Create invoice**. The number is assigned automatically, and the status is **Issued**.
3. **Mark it as sent.** Send the invoice to the client in your usual way, then press **Mark as sent**. The status becomes **Awaiting payment**.
4. **Record the first payment.** Press **Record payment** and enter 4,000. The status becomes **Partially paid**, with 6,000 left.
5. **Watch the due date.** If it passes, the invoice appears as overdue on **Overview** and in **Debts** with the number of days.
6. **Correct a mistake.** Press ⊘ next to a wrong payment, enter the **Reason** and press **Void**. The balance is recalculated, and the payment stays in the list, crossed out.
7. **Close the invoice.** Press **Record payment**, then **Full balance**, and record it. The status becomes **Paid**, and the invoice leaves the debts.
8. **Record a refund.** As the owner, choose ⋮ → **Record refund** and enter the **Reason**. The invoice can no longer be edited or paid, and its payments are kept. Return the money to the client separately: LedgerLite only updates the records.
9. **Cancel the refund if needed.** As the owner, choose ⋮ → **Cancel refund**. The status is restored from the payments.

---

## 13. Limitations

- One currency per installation.
- No bank transfers, notifications or integrations with other services.
- A refund covers the whole invoice; partial refunds are not supported.
- No export and no attachments.
- No self-registration or password reset in the interface. An administrator creates accounts in `/admin/`.
- Clients and invoices cannot be deleted in the interface.
- Light theme only.

The interface has no unit tests, and its browser scenarios (Playwright) run locally, not in CI. See [Tests](README.md#tests).

---

## 14. Troubleshooting

- **The demo takes about a minute to open.** It runs on a free server that goes to sleep after 15 minutes without visitors. Wait for the page to load.
- **“No connection to the server.”** Check the internet connection and press the button in the same form again. If the first attempt did reach the server, an invoice or payment is not created twice.
- **“Too many attempts.”** Sign-in attempts are limited. The message says how many seconds to wait.
- **“Nothing here.”** The record does not exist or belongs to another manager.
- **There is no “Record refund” in the menu.** Only the owner has it, and only for invoices with payments.
- **An invoice cannot be edited or paid.** Its status is **Refunded**. The owner can cancel the refund.
- **The interface is in Ukrainian on another device.** The language is remembered separately in each browser. Choose it again there.
