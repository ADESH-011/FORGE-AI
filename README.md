# Clarion travel planner

The active website is in the root `index.html`. Open it directly in a browser or with VS Code Live Server to use the complete offline demo. The same document is served by Next.js at `/` and `/index.html` when you run the app. Edit the inline theme, screen templates or `clarion-demo-rides` fare table, save, and refresh the browser.

Start with the **Delhi NCR demo**. Compare a cab, an auto-rickshaw and a bike taxi from New Delhi Railway Station, Ajmeri Gate, to India Habitat Centre, Gate 3. The travel desk runs locally without accounts or keys.

```sh
npm ci
npm run dev
```

Open the local URL printed by Next.js. **Compare rides** opens the proportional timelines. Add a second traveller and set an arrival deadline to see which rides still fit. The **Check fare in Uber** link opens the provider separately.

[Planner setup, demo walkthrough, provider credentials and photo credits](planner/README.md)

The default root commands target the Next.js app in `planner/`. The prior voice prototype remains available through `npm run voice:dev`; its original project notes follow.

---

# CLARION — Autonomous Conversational Voice AI Co-Pilot

> Built with **Agora SD-RTN RTC Audio**, **Google Gemini Multimodal Reasoner**, and **Model Context Protocol (MCP)** for real-world execution.

[![Creator](https://img.shields.io/badge/Creator-Tanmay_(Adesh_Srivastava)-FF5A4E?style=flat-square)](mailto:clarion.ai@gmail.com)
[![Email](https://img.shields.io/badge/Contact-clarion.ai%40gmail.com-141B2D?style=flat-square)](mailto:clarion.ai@gmail.com)
[![Voice Latency](https://img.shields.io/badge/Voice_Latency-<25ms_SD--RTN-emerald?style=flat-square)](https://www.agora.io/)
[![Intelligence](https://img.shields.io/badge/Reasoner-Gemini_Flash-141B2D?style=flat-square)](https://ai.google.dev/)
[![Protocol](https://img.shields.io/badge/Tools-Model_Context_Protocol_(MCP)-FF5A4E?style=flat-square)](https://modelcontextprotocol.io/)

---

## ⚡ Overview

**CLARION** is an autonomous conversational Voice AI co-pilot designed for real-world action execution. Rather than simply speaking or generating text, Clarion acts in the physical and digital world through standardized **Model Context Protocol (MCP)** tools.

Whether booking a premier cab, tracking live train telemetry, synchronizing executive calendars, or looking up dark-store prices across quick-commerce apps, Clarion executes with sub-25ms voice latency powered by Agora's Software Defined Real-time Network (SD-RTN).

---

## 🧠 Two Intelligence Engines: Clarion P1 vs Clarion P2

Clarion offers two selectable model tiers with custom efficiency tuning (**Low**, **Medium**, and **High**):

| Feature | ✦ Clarion P1 (`Normal Work`) | 🔥 Clarion P2 (`Extreme Work`) |
| :--- | :--- | :--- |
| **Primary Focus** | Everyday assistance, rapid voice queries, instant answers | Multi-step autonomous chains, complex situational planning |
| **Response Latency** | Sub-25ms Agora ultra-low latency voice | Deep cognitive reasoning & cross-service verification |
| **Execution Scope** | Single-step actions (Uber cab, calendar alert, quick price check) | Chained execution (*"Book cab to station + check platform + set reminder"*) |
| **Reasoning Engine** | Gemini High-Velocity Stream | Gemini Autonomous Multi-Tool Orchestration |
| **Efficiency Modes** | Low (Instant) / Medium (Balanced) / High (Deep) | Low / Medium / High (Maximum verification depth) |

---

## 🛠️ Real-World Autonomous Capabilities (MCP Tools)

Clarion connects to real-world services via the **Model Context Protocol**:

1. 🚖 **Autonomous Cab Dispatch (`cab_dispatch`)**
   - Dispatches rides (Uber Premier / Go / XL / Auto / Black).
   - Real-time surge pricing analysis and estimated arrival calculation.
   - Streams live driver coordinates and license plate confirmation.

2. 🚆 **Real-time Rail Intelligence (`transit_tracker`)**
   - Live IRCTC telemetry and GPS tracking (e.g., Vande Bharat Express).
   - Expected arrival times, delay forecasts, and platform gate routing.

3. 📅 **Autonomous Calendar Sync (`calendar_sync`)**
   - Hands-free natural language event scheduling.
   - Computes travel buffers, parses boarding windows, and configures push reminders.

4. 🛍️ **Quick Commerce Price Lookup (`local_pricing`)**
   - Scans nearby dark stores (Blinkit, Zepto, Instamart, Amazon).
   - Real-time stock verification, unit pricing comparison, and fastest delivery window identification.

---

## 🏗️ Architecture

```
[ User Microphone ]
        │  (Agora SD-RTN <25ms Audio Stream)
        ▼
[ Agora RTC SDK Engine ]
        │  Audio Telemetry & Spectral Volume Analysis
        ▼
[ VoiceAgentOrchestrator ]
        │  Multi-Turn Dialogue State & Intent Classifier
        ├─────────────────────────────────────────────────┐
        ▼                                                 ▼
[ ✦ Clarion P1: Rapid Reasoner ]         [ 🔥 Clarion P2: Extreme Chainer ]
        │                                                 │
        └─────────────────┬───────────────────────────────┘
                          │ (Structured MCP Tool Calls)
                          ▼
             [ Model Context Protocol (MCP) ]
        ┌─────────────────┼─────────────────┐
        ▼                 ▼                 ▼
  🚖 Uber / Ola    🚆 Rail Tracker   📅 Calendar & Stores
        │                 │                 │
        └─────────────────┴─────────────────┘
                          │
                          ▼
            [ Live Action Cards & Stream ]
```

---

## 🎨 Design & Experience

- **Editorial Ink Navy & Electric Coral Palette**: Built on `#141B2D` (Ink Navy), `#F4F1EA` (Pearl White), and `#FF5A4E` (Electric Coral) across both dark and light modes with circular ripple view-transitions.
- **3D Luminous Core**: 60fps canvas-rendered 3D revolving geometry with true $Z$-depth sorting, coral rim-lighting, and soundwave particle reactivity.
- **Typography**: Crisp geometric hierarchy using **Plus Jakarta Sans**, **Montserrat**, and **JetBrains Mono**.
- **Dual-State Interface**:
  - *Hero Studio View*: Split editorial hero, luminous 3D centerpiece, interactive composer, quick-action chips, and capability grid.
  - *Active Chat View*: Transitions smoothly into a focused chat box with live MCP tool cards, reasoning traces, and a `New Chat` reset button.

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
# 1. Install dependencies
npm install

# 2. Start local development server
npm run dev
```

Visit `http://localhost:5173/` in your browser.

### Build for Production

```bash
npm run build
npm run preview
```

---

## 👨‍💻 Creator & Attribution

- **Developer**: **Tanmay (Adesh Srivastava)**
- **Email**: [clarion.ai@gmail.com](mailto:clarion.ai@gmail.com)
- **Built for**: Agora Voice AI Hackathon

---

## 📄 License

MIT License © 2026 Tanmay (Adesh Srivastava). All rights reserved.
