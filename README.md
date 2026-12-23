# 🧾 FileMyTax.in

A guided Indian Income Tax Return (ITR) filing assistant that helps users calculate tax liability, compare regimes, manage deductions, and file returns for multiple taxpayers under one account.

<div align="center">
  <img src="./public/logo.png" alt="FileMyTax.in Logo" width="200" />
</div>

## 🚀 Core Features

*   **Multi-Taxpayer Management**: One account to manage tax returns for multiple individuals (e.g., family members).
*   **A Conversation, Not a Form**: One plain question at a time for ITR-1, skipping whatever doesn't apply. ITR-2 and ITR-4 are planned.
*   **Smart Tax Regime Comparison**: Side-by-side comparison of Old vs. New tax regimes to maximize savings.
*   **Comprehensive Income Sources**: Salary or pension, one house, interest, dividends, family pension, and tax-free long-term share gains (112A).
*   **Document Checklist**: List your Form 16, 26AS, AIS, and investment proofs. Files are never uploaded.

## 🛠️ Technology Stack

This project is built with modern, high-performance web technologies:

*   **React 19**: Frontend UI library
*   **TypeScript**: Static typing
*   **Vite**: Build tool and dev server
*   **Lucide React**: Iconography
*   **React Router**: Navigation

## 📖 How the Experience Works

A personal assistant rather than a dashboard: no sidebar, one question on screen, and a live tax figure throughout.

*   `src/journey/questions.ts`: the whole conversation in order. Add a question here.
*   `src/journey/topics.ts`: the "which of these apply?" answers that decide which questions appear.
*   `src/ui/Rosette.tsx`: the banknote-style seal that draws itself as chapters are completed.
*   `src/ui/glossary.ts`: plain meanings. Text wrapped in `<Explain>` links these words by itself.
*   `src/tax/ideas.ts`: legal ways to pay less, priced by the tax engine.
*   `src/filing/portal.ts`: direct links to the income tax portal and the figures to match there. The steps are in `src/pages/FilingGuide.tsx`.
*   `src/plan/`: the guided planner for the current year, from pay split to advice. Its rules are in `src/tax/rules/ay2027_28.ts`.
*   `src/pages/`: home, meeting a new person, filing and tracking, tax working, papers, people, and your data.

Colours come from Indian banknotes and are defined in `src/index.css`. The typeface is Anek Latin, hosted with the app.

## 💻 Getting Started

### Prerequisites

*   Node.js (v18 or higher recommended)
*   npm

### Installation

1.  Clone the repository (if applicable) or navigate to the project directory:
    ```bash
    cd FileMyTax.in
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```

### Running the Application

Start the development server:
```bash
npm run dev
```

### Building for Production

Create a production build:
```bash
npm run build
```

## 📝 Scripts

*   `npm run dev`: Starts the Vite development server.
*   `npm run build`: Compiles TypeScript and builds the application for production.
*   `npm test`: Runs the tax and ITR-1 export tests.
*   `npm run lint`: Runs ESLint to check for code quality and style issues.
*   `npm run preview`: Locally previews the production build.

## 🧮 How Tax Is Calculated

*   `src/tax/rules/`: one file per assessment year, with official sources noted. Add a year by adding a file.
*   `src/tax/compute.ts`: the calculation. Tests use the official Budget 2025-26 tax table.
*   `src/itr/itr1.ts`: the ITR-1 export, tested against the department's published schema in `src/itr/fixtures/`.

The exported file is a draft until the app has a software ID from the income tax department. Set it at build time as `VITE_ITR_SOFTWARE_ID`.

Drafts are saved unencrypted in the browser. Aadhaar and bank details are never saved.
