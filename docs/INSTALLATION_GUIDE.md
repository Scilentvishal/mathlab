# MathLab Installation Guide

## Option 1: Windows Desktop Application (Offline Edition)

### System Requirements (Target)
- **OS**: Windows 10 (version 1803+) or Windows 11, 64-bit
- **RAM**: 4 GB minimum target (see `docs/BENCHMARKS.md` for validation status)
- **Graphics**: Integrated graphics (no dedicated GPU required)
- **Prerequisites for end users**: None — end users do **not** need Node.js, Python, or Rust.

### Installing from Release Artifacts
1. Download one of the Windows installers from GitHub Releases / CI artifacts:
   - `MathLab_<version>_x64-setup.exe` (lightweight NSIS installer; downloads WebView2 silently if missing)
   - `MathLab_<version>_x64-setup.exe` (offline build bundling the WebView2 offline installer)
   - `MathLab_<version>_x64_en-US.msi` (Windows Installer MSI for institutional deployment)
2. Double-click the installer and follow the standard Windows setup wizard.
3. Launch **MathLab** from the Start Menu or Desktop shortcut. All lessons, visualizations, calculations, and progress storage run completely offline.
4. **Uninstalling**: Open **Windows Settings → Apps → Installed apps → MathLab → Uninstall** (or run the NSIS uninstaller).

> **Note on Windows SmartScreen**: Until a commercial Authenticode code-signing certificate is configured in GitHub Actions secrets (`WINDOWS_CERT_BASE64`, `WINDOWS_CERT_PASSWORD`), Windows SmartScreen may show an "Unknown publisher" prompt. Never disable Microsoft Defender or SmartScreen; obtain a code-signing certificate for public commercial distribution.

### Building the Windows Installer from Source
Prerequisites on Windows 10/11 64-bit:
1. Node.js 20+ (`https://nodejs.org/`)
2. Rust stable toolchain (`https://rustup.rs/`)
3. Visual Studio Build Tools with the **Desktop development with C++** workload

Commands:
```powershell
npm ci
npm run tauri:build          # Lightweight NSIS EXE + MSI
npm run tauri:build:offline  # Offline NSIS EXE with bundled WebView2
```

Installers are written to:
- `src-tauri/target/release/bundle/nsis/`
- `src-tauri/target/release/bundle/msi/`

## Option 2: Web Application (Vercel)

1. Connect the repository to Vercel (auto-detects `vercel.json`).
2. Build command: `npm run build` · Output directory: `dist`.
3. Or preview locally:
   ```bash
   npm ci
   npm run build
   npm run preview
   ```
