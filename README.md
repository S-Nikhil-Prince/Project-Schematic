<div align="center">

# ⚡ Schematic Lab

**Zero-install, browser-based digital circuit schematic editor, real-time logic simulator, and waveform viewer.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6.svg?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-Bundler-646CFF.svg?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![PRs Welcome](https://img.shields.io/badge/PRs-Welcome-brightgreen.svg?style=for-the-badge)](#-contributing)

[Live Demo](https://schematic-lab.vercel.app) • [Features](#-features) • [Quick Start](#-quick-start) • [Project Structure](#-project-structure) • [Roadmap](#-roadmap) • [Contributing](#-contributing)

</div>

---

## 📖 Overview

Traditional Electronic Design Automation (EDA) suites require heavy workstations, complex OS setups, and expensive licenses—creating friction for electronics students, VLSI learners, and hardware engineers who want to test digital logic quickly.

**Schematic Lab** brings schematic capture, live signal propagation, and waveform inspection directly into any modern web browser with zero installation.

> 💡 **Tip:** Replace the placeholder below with a screenshot or GIF of your circuit canvas and waveform viewer (`public/demo.png`).
>
> `![Schematic Lab Workspace](public/demo.png)`

---

## ✨ Features

| Capability | Description |
| :--- | :--- |
| **🎛️ Interactive Schematic Canvas** | Place, wire, and arrange combinational and sequential digital logic gates on a responsive workspace. |
| **🔄 Smart Component Picker** | Swap placed logic elements on the fly with an in-canvas viewport-clamped replacement picker. |
| **⚡ Real-Time Logic Simulation** | Toggle input switches and observe live signal propagation across nets and output probes. |
| **📈 Integrated Waveform Viewer** | Inspect signal transitions and timing relationships visually without external simulation tools. |
| **📸 Snapshot Export** | Export clean, high-resolution circuit snapshots with branded watermark overlays for reports and sharing. |

---

## 🛠️ Tech Stack

- **Language:** TypeScript
- **Frontend & Rendering:** HTML5 Canvas, Modern Web UI
- **Build Tooling:** Vite
- **Hosting:** Vercel

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** `v18+`
- **npm** `v9+`

### Run Locally

```bash
# 1. Clone the repository
git clone [https://github.com/S-Nikhil-Prince/](https://github.com/S-Nikhil-Prince/)<your-repo-name>.git
cd <your-repo-name>

# 2. Install dependencies
npm install

# 3. Start the Vite development server
npm run dev
```

Open the local URL printed in your terminal (default: `http://localhost:5173`).

### Production Build

```bash
npm run build
```

---

## 📂 Project Structure

```text
├── public/          # Static assets, icons, and preview media
├── src/             # Schematic canvas, simulation engine, waveform viewer, and UI
├── index.html       # Application entry point
├── package.json     # Dependencies and npm scripts
├── tsconfig.json    # TypeScript compiler configuration
├── vite.config.ts   # Vite build configuration
└── LICENSE          # MIT License
```

---

## 🗺️ Roadmap

- [x] Interactive schematic capture and live digital logic simulation
- [x] Integrated timing waveform viewer
- [x] In-canvas component replacement picker and watermarked snapshot export
- [ ] Multi-bit bus routing and splitter/combiner blocks
- [ ] One-click Verilog & SystemVerilog netlist and testbench export
- [ ] Reusable custom sub-circuits (IC packaging)

---

## 🤝 Contributing

Contributions, bug reports, and feature ideas are welcome!

1. **Fork** the project
2. **Create** your feature branch (`git checkout -b feat/amazing-feature`)
3. **Commit** your changes (`git commit -m "feat: add amazing feature"`)
4. **Push** to the branch (`git push origin feat/amazing-feature`)
5. **Open** a Pull Request

---

## 📄 License

Distributed under the **MIT License**. See [`LICENSE`](LICENSE) for more information.

---

<div align="center">

Built with ❤️ by **[Nikhil Prince Sodadasi](https://github.com/S-Nikhil-Prince)**

</div>
