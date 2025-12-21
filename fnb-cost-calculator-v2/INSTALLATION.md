# Installation Guide

## Windows Installation

### Download

Download the latest release from: [GitHub Releases](https://github.com/heraklist/FnB-Full-Cost-Calculator/releases)

Two installer options are available:
- **NSIS Installer** (`.exe`) - Recommended
- **MSI Installer** (`.msi`) - Alternative

### Installation Steps

1. **Download** the installer file
   - `fnb-cost-calculator_0.1.0_x64-setup.exe` (NSIS - recommended)
   - OR `fnb-cost-calculator_0.1.0_x64_en-US.msi` (MSI)

2. **Run the Installer**
   
   You have two options:
   
   **Option A: Per-User Install (Recommended - No Admin Required)**
   - Simply double-click the installer
   - Default location: `C:\Users\[YourUsername]\AppData\Local\fnb-cost-calculator`
   - No UAC prompts, no admin privileges needed
   
   **Option B: System-Wide Install (Requires Admin)**
   - Right-click the downloaded file → "Run as administrator"
   - Click "Yes" when UAC prompts appear
   - Default location: `C:\Program Files\fnb-cost-calculator`
   - Available for all users on the PC

3. **Handle Windows SmartScreen Warning** (if appears)
   
   The app is **not code-signed** (code signing certificates cost €150-400/year), so Windows may show security warnings.
   
   **For NSIS (.exe):**
   - If "Windows protected your PC" appears:
     - Click "More info"
     - Click "Run anyway"
   
   **For MSI:**
   - If Smart App Control blocks it:
     - The installer is safe but unsigned
     - You may need to temporarily disable Smart App Control:
       - Settings → Privacy & security → Windows Security → App & browser control → Smart App Control → Off
       - Restart Windows
       - Run installer
       - Re-enable Smart App Control if desired

4. **Complete Installation**
   - Follow the installation wizard prompts
   - Choose installation location (or keep default):
     - Per-user: `C:\Users\[YourUsername]\AppData\Local\fnb-cost-calculator`
     - System-wide: `C:\Program Files\fnb-cost-calculator`
   - Click "Install" and wait for completion

5. **Launch the Application**
   - Find "F&B Cost Calculator" in Start Menu
   - Or use Desktop shortcut if created

### Uninstallation

**Windows 10/11:**
- Settings → Apps → Apps & features
- Find "fnb-cost-calculator" or "F&B Cost Calculator"
- Click ... → Uninstall

**Alternative:**
- Control Panel → Programs and Features
- Right-click "fnb-cost-calculator" → Uninstall

### Antivirus / Windows Defender

If your antivirus software flags the installer:
- This is a **false positive** (common for unsigned executables)
- The source code is open and auditable on GitHub
- You can temporarily disable antivirus during installation
- Or add the installer to your antivirus exclusions

### Troubleshooting

**"Error opening file for writing"**
- Close any running instances of the app (check Task Manager)
- Uninstall previous version completely
- Delete the installation folder manually if it remains:
  - Per-user: `C:\Users\[YourUsername]\AppData\Local\fnb-cost-calculator`
  - System-wide: `C:\Program Files\fnb-cost-calculator`
- Try per-user install (without admin) instead of system-wide

**SmartScreen blocks installation**
- See step 3 above for handling SmartScreen warnings
- The app is safe but unsigned for cost reasons

**"This app can't run on your PC"**
- Ensure you downloaded the x64 version for 64-bit Windows
- Windows 7/8 may not be supported (Windows 10/11 required)

### Data Location

User data is stored at:
```
%APPDATA%\com.herax.fnb-cost-calculator\
```

This includes:
- SQLite database (`fnb_cost_calculator.db`)
- Application settings
- Backup files

### Future Updates

When code signing is implemented, SmartScreen warnings will no longer appear. For now:
- Always download from official GitHub releases
- Verify file integrity with provided SHA256 checksums (in release notes)
- Check the repository for latest security updates

### Support

- **Issues**: [GitHub Issues](https://github.com/heraklist/FnB-Full-Cost-Calculator/issues)
- **Documentation**: [README.md](README.md)
- **Backup Guide**: [BACKUP_INSTRUCTIONS.md](BACKUP_INSTRUCTIONS.md)

---

**Why is the app unsigned?**

Code signing certificates for Windows cost €150-400 per year from Certificate Authorities (Sectigo, DigiCert, SSL.com). For open-source projects, this is a significant expense. The alternative is accepting SmartScreen warnings, which users can safely bypass by clicking "More info" → "Run anyway". The source code is fully auditable on GitHub.
