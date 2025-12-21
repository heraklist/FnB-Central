# 🎉 FnB Full Cost Calculator v0.1.0 - Initial Release

## 📋 Overview

First stable release of the **FnB Full Cost Calculator** - a comprehensive desktop application for restaurants, catering businesses, and private chefs to accurately calculate recipe costs, manage events, and generate professional quotes.

Built with **Tauri 2**, **React 19**, and **TypeScript 5.8** for maximum performance and reliability.

---

## ✨ Key Features

### 🍽️ Three Business Modes
- **Restaurant Mode**: Labour costs, overheads per portion, packaging, target food cost %
- **Catering Mode**: Staff rates (hourly/daily), transport, disposables, markup %
- **Private Chef Mode**: Chef fees, assistant fees, food markup %

### 📦 Core Functionality
- **Ingredient Management**: Full CRUD with categories, waste tracking, price history, unit conversions (kg↔g, L↔ml)
- **Recipe Management**: Multi-ingredient recipes with servings, prep time, auto-calculated costs per mode
- **Event Management**: Full event planning with client details, calendar/list views, status workflow, PDF quote generation
- **Reports & Analytics**: Period filtering, KPI cards, monthly trend charts, top recipes ranking
- **Settings**: Mode-specific configuration, fixed costs, company info, backup/restore

### 🔒 Data & Reliability
- **SQLite Database**: Local storage with migrations system
- **63 Unit Tests**: Comprehensive test coverage for cost calculations, validation, unit conversions
- **Error Boundaries**: Graceful error handling
- **Database Indexes**: Optimized query performance
- **Transaction Support**: Data integrity guaranteed

---

## 📥 Download & Installation

### Windows Installers

Two installer options available:

| File | Type | Size | Description |
|------|------|------|-------------|
| `fnb-cost-calculator_0.1.0_x64-setup.exe` | NSIS | ~17.5 MB | **Recommended** - Flexible install location |
| `fnb-cost-calculator_0.1.0_x64_en-US.msi` | MSI | ~17.5 MB | Alternative Windows installer |

### Installation Options

**Option A: Per-User Install (Recommended)**
- Double-click installer (no admin needed)
- Installs to: `C:\Users\[YourUsername]\AppData\Local\fnb-cost-calculator`
- No UAC prompts, fastest setup

**Option B: System-Wide Install**
- Right-click → "Run as administrator"
- Installs to: `C:\Program Files\fnb-cost-calculator`
- Available for all PC users

### ⚠️ Security Note: Unsigned Installer

**The installers are NOT code-signed** (certificates cost €150-400/year). Windows SmartScreen may show warnings:

1. Click "More info" → "Run anyway" (the app is safe but unsigned)
2. Or temporarily disable Smart App Control (Settings → Windows Security)

The source code is fully open and auditable on GitHub. For detailed instructions, see [INSTALLATION.md](INSTALLATION.md).

---

## 🔐 File Integrity (SHA256 Checksums)

Verify your download authenticity:

```
fnb-cost-calculator_0.1.0_x64_en-US.msi
SHA256: AE94564E933A177B19B5C669F85B98EC8859CA230C7B07A2791BE452C5D8...

fnb-cost-calculator_0.1.0_x64-setup.exe
SHA256: 2A929336616381E2B60F2680DFA11A97E748D090684A9ECD10DFFE78B7C5...
```

To verify in PowerShell:
```powershell
Get-FileHash .\fnb-cost-calculator_0.1.0_x64-setup.exe -Algorithm SHA256
```

---

## 📦 What's Included

- **Desktop Application**: Native Windows executable
- **SQLite Database**: Local data storage (no cloud required)
- **Sample Data**: Pre-configured categories and settings
- **Documentation**: README, Installation Guide, Backup Instructions

---

## 🗃️ Data Location

User data stored at:
```
%APPDATA%\com.herax.fnb-cost-calculator\
```

Includes:
- `fnb_cost_calculator.db` - SQLite database
- Application settings
- Backup files

---

## 🐛 Known Issues

- **Windows SmartScreen warnings**: Due to unsigned executable (safe to bypass - see above)
- **Antivirus false positives**: Some AVs may flag unsigned apps (add to exclusions if needed)
- **Windows 7/8**: Not officially supported (Windows 10/11 required)

---

## 📚 Documentation

- **[README.md](README.md)**: Full feature overview and development guide
- **[INSTALLATION.md](INSTALLATION.md)**: Detailed installation instructions & troubleshooting
- **[BACKUP_INSTRUCTIONS.md](BACKUP_INSTRUCTIONS.md)**: Data backup procedures
- **[CHANGELOG.md](CHANGELOG.md)**: Version history

---

## 🧪 Technical Details

### Tech Stack
- **Frontend**: React 19, TypeScript 5.8, Tailwind CSS 4, Vite 7
- **Backend**: Tauri 2, Rust (latest stable)
- **Database**: SQLite 3 via rusqlite
- **Testing**: Vitest with 63 unit tests

### System Requirements
- **OS**: Windows 10/11 (64-bit)
- **RAM**: 256 MB minimum
- **Disk**: ~50 MB for application + database
- **Display**: 800x600 minimum

---

## 🚀 Getting Started

1. Download installer (`.exe` or `.msi`)
2. Run installer (per-user or system-wide)
3. Handle SmartScreen warning ("More info" → "Run anyway")
4. Launch from Start Menu
5. Configure your business mode in Settings tab
6. Start adding ingredients and recipes!

---

## 🤝 Support & Feedback

- **Issues**: [GitHub Issues](https://github.com/heraklist/FnB-Full-Cost-Calculator/issues)
- **Source Code**: [GitHub Repository](https://github.com/heraklist/FnB-Full-Cost-Calculator)
- **License**: MIT

---

## 🔮 Roadmap

Future enhancements planned:
- Code signing certificate (eliminate SmartScreen warnings)
- macOS and Linux builds
- Multi-language support (Greek, English)
- Cloud sync option
- Export to Excel/CSV
- Recipe import from other formats

---

## 🙏 Acknowledgments

Built with modern open-source technologies:
- [Tauri](https://tauri.app/) - Desktop framework
- [React](https://react.dev/) - UI library
- [Rust](https://www.rust-lang.org/) - Backend language
- [Vite](https://vitejs.dev/) - Build tool
- [Tailwind CSS](https://tailwindcss.com/) - Styling

---

**Made with ❤️ for the F&B industry**

For questions or contributions, visit the [GitHub repository](https://github.com/heraklist/FnB-Full-Cost-Calculator).
