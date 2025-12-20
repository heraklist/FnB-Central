# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.2.0] - 2024-12-20

### Added
- **Error Boundaries**: React error boundary component with Greek UI
- **Unit Tests**: 63 Vitest tests for cost calculations and validation
- **Database Indexes**: Performance optimization migration (005_indexes.sql)
- **Validation Helpers**: Input validation utilities (`validation.ts`)
- **Shared Cost Calculations**: DRY refactored cost logic (`costCalculations.ts`)
- **Backup Documentation**: Database backup instructions

### Changed
- **Component Extraction**: Refactored monolithic `App.tsx` (2907 → 125 lines)
  - Extracted `IngredientsTab.tsx` (~360 lines)
  - Extracted `RecipesTab.tsx` (~520 lines)
  - Extracted `EventsTab.tsx` (~720 lines)
  - Extracted `ReportsTab.tsx` (~300 lines)
  - Extracted `SettingsTab.tsx` (~450 lines)
- **DRY Refactoring**: Eliminated ~240 lines of duplicate cost calculation code
- **Bundle Size**: Reduced by ~2KB through code deduplication

### Fixed
- Division by zero guards in cost calculations
- Transaction support in recipe and event Rust commands

### Security
- Added proper database transaction handling

## [1.1.0] - 2024-12-15

### Added
- **Events Management**: Full event planning with client details
- **Calendar View**: Visual event calendar
- **PDF Export**: Generate professional quotes
- **Price History**: Track ingredient price changes over time
- **Reports & Analytics**: KPIs, charts, and statistics
- **Status Workflow**: Draft → Quote Sent → Confirmed → Completed

### Changed
- Enhanced settings with company info for PDFs
- Improved navigation with status counts

## [1.0.0] - 2024-12-01

### Added
- Initial release
- **Three Business Modes**: Restaurant, Catering, Private Chef
- **Ingredient Management**: CRUD with categories, waste %, suppliers
- **Recipe Management**: Multi-ingredient recipes with cost calculations
- **Settings**: Mode-specific configuration, fixed costs
- **Data Import**: Support for F&B Recipe Manager Pro (JSON/CSV)
- **Backup/Restore**: Full database backup functionality

### Technical
- Tauri 2 + React 19 + TypeScript 5.8
- SQLite database with migrations
- Tailwind CSS 4 styling

---

## Roadmap

### [1.3.0] - Planned
- [ ] Multi-language support (EN/GR)
- [ ] Recipe templates/duplication
- [ ] Ingredient alerts (low stock, price changes)
- [ ] Export reports to Excel

### [1.4.0] - Planned
- [ ] Cloud sync option
- [ ] Mobile companion app
- [ ] Barcode scanning for ingredients
- [ ] Supplier management module
