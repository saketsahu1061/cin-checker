# CIN & LLPIN Checker

A fast, simple web tool that checks Indian **Corporate Identity Numbers (CIN)** and **LLP Identification Numbers (LLPIN)** right in your browser.

Paste a list of numbers (one per line) to see if they are valid, what each part means, and exactly what is wrong if a number is invalid.

---

## What It Does

- **Checks every part of a CIN or LLPIN:** Instead of just saying "Invalid", it tells you exactly which part is wrong (like a bad state code, future year, missing hyphen, or wrong length).
- **Decodes company details:** Shows whether the entry is a Company or LLP, Listed or Unlisted, State/ROC office, Year of Incorporation, and Company Type (Private, Public, OPC, Government, etc.).
- **Handles messy Excel pastes:** Automatically cleans up hidden spaces and quotes. If you paste multiple columns (like company name + CIN), it flags the row—or you can turn on **"Extract CIN/LLPIN from messy rows"** to pull the IDs out automatically.
- **Works on phones and laptops:** Shows a clean table on laptops (`1024px` and wider) and switches to easy-to-read cards on phones and tablets.
- **Handles large lists:** Supports up to 50,000 lines without freezing your browser, showing 100 results per page.
- **Safe CSV export:** Downloads your filtered results as a `.csv` file and protects Excel/Google Sheets from formula-injection issues (like inputs starting with `=`, `+`, `-`, or `@`).

---

## How to Use

1. Paste your CINs or LLPINs into the text box, one per line (or click **Load Examples** to try it out).
2. Click **Check** to see the results.
3. Use the tabs (**All**, **Valid**, **Warnings**, **Invalid**) to filter the list.
4. Click **Export CSV** to download the filtered results.

---

## Project Structure

This project uses plain HTML, CSS, and native JavaScript ES modules. There is no backend server and no build step required, so your data never leaves your browser.

```text
cin-checker/
├── index.html               # Main web page
├── styles.css               # Styling and mobile/desktop layout
├── data/
│   └── mcaCodes.js          # Official MCA State/ROC and Company Type lists
├── core/                    # Pure validation logic (runs in browser and Node.js)
│   ├── normalizer.js        # Cleans up messy Excel pastes
│   ├── validator.js         # Checks CIN and LLPIN rules
│   └── csvExport.js         # Creates safe CSV files
├── ui/
│   ├── app.js               # Handles buttons, filters, and pagination
│   └── render.js            # Draws the desktop table and mobile cards
├── tests/
│   └── validator.test.js    # Automated tests for real CINs and edge cases
└── package.json             # Lets Node.js run the test suite
```

---

## Running Locally

Because the app uses JavaScript modules, open it using a local web server instead of double-clicking `index.html`:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

---

## Running Tests

Requires **Node.js 18 or newer** (no extra packages needed):

```bash
npm test
```

The tests check real Indian company CINs (such as Reliance Industries, Infosys, and Eternal), legacy state codes, new 2026 ROC codes, LLPINs, hyphenated CINs, messy Excel pastes, and CSV formula protection.

---

## Data Sources

The State/ROC codes and Company Type codes in `data/mcaCodes.js` are based on:

- **MCA Notification S.O. 4850(E)** (effective 16 Feb 2026) — New ROC jurisdiction codes (`DC`, `MR`, `ME`, `UW`, `WR`).
- **FalconEbiz CIN Guide** — State, Union Territory, legacy (`OR`, `TG`, `UR`), and ROC codes.
- **IncorpX & Bajaj Finserv CIN Guides** — Official 12 MCA company type codes (`PTC`, `PLC`, `OPC`, `NPL`, `FTC`, `FLC`, `GOI`, `SGC`, `GAP`, `GAT`, `ULL`, `ULT`).

---

## Known Limits

- **Format check only:** A "Structurally Valid" result means the number follows official MCA rules. It does **not** check live MCA records to see if a company is currently active or registered.
- **LLPIN details:** LLPINs (like `AAA-1234`) are simple serial numbers and do not contain state, year, or company type information. Listing status for LLPs is shown as `Not applicable`.
- **Industry code (NIC):** The 5-digit industry code in a CIN is checked for valid digits (`00001`–`99999`), not matched against the full industry name directory.
- **Row limit:** Capped at `50,000` lines per check to keep mobile browsers fast and responsive.
