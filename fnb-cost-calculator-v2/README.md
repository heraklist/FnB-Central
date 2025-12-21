# 🍳 FnB Full Cost Calculator

A comprehensive **Food & Beverage cost calculation** desktop application built with Tauri 2, React 19, and TypeScript. Designed for restaurants, catering businesses, and private chefs to accurately calculate recipe costs, manage events, and generate professional quotes.

![Version](https://img.shields.io/badge/version-1.2.0-blue)
![Tauri](https://img.shields.io/badge/Tauri-2.0-orange)
![React](https://img.shields.io/badge/React-19-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue)
![License](https://img.shields.io/badge/license-MIT-green)

## ✨ Features

### 🍽️ Three Business Modes
- **Restaurant Mode**: Labour costs, overheads per portion, packaging, target food cost %
- **Catering Mode**: Staff (hourly/daily rates), transport, disposables, markup %
- **Private Chef Mode**: Chef fees, assistant fees, food markup %

### 📦 Ingredient Management
- Full CRUD with categories (Κρέατα, Λαχανικά, Γαλακτοκομικά, etc.)
- Waste percentage tracking
- Price history with statistics (min, max, avg)
- Unit conversions (kg↔g, L↔ml)
- Supplier notes

### 📖 Recipe Management
- Multi-ingredient recipes with servings & prep time
- Auto-calculated costs per mode
- Recipe scaling modal
- Category organization

### 🎪 Event Management
- Full event planning with client details
- Calendar view & list view
- Status workflow (Draft → Quote Sent → Confirmed → Completed)
- Per-person or fixed-menu pricing modes
- Staff, transport & equipment cost tracking
- PDF quote generation

### 📊 Reports & Analytics
- Period filtering (Month/Quarter/Year)
- KPI cards (events count, revenue, profit margin)
- Monthly trend charts
- Top 5 recipes ranking

### ⚙️ Settings
- Mode-specific configuration
- Fixed monthly costs management
- Company info for PDF quotes
- Backup/Restore functionality
- Import from F&B Recipe Manager Pro (JSON/CSV)

## 🏗️ Project Structure

```
fnb-cost-calculator-v2/
├── src/                          # Frontend (React)
│   ├── components/
│   │   ├── tabs/                 # Tab components
│   │   │   ├── IngredientsTab.tsx
│   │   │   ├── RecipesTab.tsx
│   │   │   ├── EventsTab.tsx
│   │   │   ├── ReportsTab.tsx
│   │   │   └── SettingsTab.tsx
│   │   ├── shared/               # Reusable components
│   │   ├── Toast.tsx
│   │   └── ErrorBoundary.tsx
│   ├── hooks/                    # Custom React hooks
│   │   ├── useIngredients.ts
│   │   ├── useRecipes.ts
│   │   ├── useEvents.ts
│   │   └── useSettings.ts
│   ├── lib/                      # Utilities
│   │   ├── costCalculations.ts   # Shared cost logic
│   │   ├── validation.ts         # Input validation
│   │   ├── fixedCosts.ts
│   │   └── tauri.ts              # Tauri API wrapper
│   ├── types/                    # TypeScript types
│   └── test/                     # Test setup
├── src-tauri/                    # Backend (Rust)
│   ├── src/
│   │   ├── commands/             # Tauri commands
│   │   │   ├── ingredients.rs
│   │   │   ├── recipes.rs
│   │   │   ├── events.rs
│   │   │   ├── settings.rs
│   │   │   ├── backup.rs
│   │   │   └── price_history.rs
│   │   ├── db/                   # Database layer
│   │   └── models/               # Rust models
│   └── migrations/               # SQLite migrations
│       ├── 001_init.sql
│       ├── 002_modes.sql
│       ├── 003_events.sql
│       ├── 004_price_history.sql
│       └── 005_indexes.sql
└── docs/                         # Documentation
    ├── BACKUP_INSTRUCTIONS.md
    └── DATABASE_SCHEMA.md
```

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+)
- [Rust](https://www.rust-lang.org/tools/install) (latest stable)
- [Tauri CLI](https://tauri.app/v1/guides/getting-started/prerequisites)

### Download & Install

**For End Users:**

Download the latest installer from [Releases](https://github.com/heraklist/FnB-Full-Cost-Calculator/releases):
- **Windows**: `fnb-cost-calculator_x.x.x_x64-setup.exe` or `.msi`

**Installation Steps:**
1. Download the installer (`.exe` or `.msi`)
2. Right-click → **Run as Administrator**
3. If Windows SmartScreen appears:
   - Click "More info" → "Run anyway"
   - (The app is unsigned but safe — signing certificates are expensive!)
4. Follow the installation wizard
5. Launch from Start Menu or Desktop

**Note**: The installer is not code-signed yet, so Windows Defender/SmartScreen may show warnings. This is normal for unsigned apps. You can safely proceed with "Run anyway".

### Development Setup

```bash
# Clone the repository
git clone https://github.com/heraklist/FnB-Full-Cost-Calculator.git
cd FnB-Full-Cost-Calculator/fnb-cost-calculator-v2

# Install dependencies
npm install

# Run in development mode
npm run tauri dev

# Build for production
npm run tauri build
```

### Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite dev server |
| `npm run build` | Build frontend |
| `npm run tauri dev` | Run Tauri in development |
| `npm run tauri build` | Build production binary |
| `npm test` | Run tests in watch mode |
| `npm run test:run` | Run tests once |
| `npm run test:coverage` | Run tests with coverage |

## 🧪 Testing

The project uses [Vitest](https://vitest.dev/) for unit testing:

```bash
# Run all tests
npm run test:run

# Watch mode
npm test

# Coverage report
npm run test:coverage
```

### Test Coverage
- **63 tests** covering:
  - Cost calculations (food cost, pricing, event totals)
  - Validation helpers
  - Unit conversions

## 📦 Tech Stack

### Frontend
- **React 19** - UI framework
- **TypeScript 5.8** - Type safety
- **Vite 7** - Build tool
- **Tailwind CSS 4** - Styling

### Backend
- **Tauri 2** - Desktop framework
- **Rust** - Backend logic
- **SQLite** - Database (via rusqlite)

### Testing
- **Vitest** - Test runner
- **@testing-library/react** - Component testing

## 🗃️ Database

SQLite database stored at:
- **Windows**: `%APPDATA%/com.fnb-cost-calculator.app/fnb_cost_calculator.db`
- **macOS**: `~/Library/Application Support/com.fnb-cost-calculator.app/`
- **Linux**: `~/.config/com.fnb-cost-calculator.app/`

See [BACKUP_INSTRUCTIONS.md](docs/BACKUP_INSTRUCTIONS.md) for backup procedures.

## 🔄 Changelog

### v1.2.0 (Current)
- ✅ Component extraction (App.tsx refactored from 2907 → 125 lines)
- ✅ DRY refactoring with shared cost calculations
- ✅ Unit tests with Vitest (63 tests)
- ✅ Error boundaries
- ✅ Database indexes for performance
- ✅ Transaction support in Rust commands

### v1.1.0
- Events management with PDF export
- Calendar view
- Price history tracking
- Reports & analytics

### v1.0.0
- Initial release
- Three business modes
- Ingredients & recipes management
- Basic settings

## 📄 License

MIT License - see [LICENSE](LICENSE) for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📧 Contact

- GitHub: [@heraklist](https://github.com/heraklist)

---

Made with ❤️ for the F&B industry
