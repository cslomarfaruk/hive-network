<div align="center">

# Hive Social Media Platform

**A full-featured, real-time social ecosystem engineered for high-engagement feeds, low-latency messaging, social graphs, and live multiplayer gaming.**  
*Designed and built continuously from university 2nd year through graduation as a flagship exploration of real-time web architecture.*

<br/>

🌐 **[Launch Live App (hive.devcsl.tech)](https://hive.devcsl.tech)** &nbsp;&bull;&nbsp;
⚡ **[One-Click Guest Login](https://hive.devcsl.tech)** &nbsp;&bull;&nbsp;
📖 **[Engineering Case Study](https://devcsl.tech/projects/hive-social-media)** &nbsp;&bull;&nbsp;
💼 **[Author Portfolio](https://devcsl.tech)**

<br/>

`React 18` &bull; `TypeScript` &bull; `Firebase Firestore` &bull; `Vite` &bull; `Tailwind CSS` &bull; `Docker` &bull; `Cloudinary`

</div>

---

## 🎮 Try the Live Platform (One-Click Guest Access)

To make it effortless for technical recruiters, engineers, and visitors to evaluate the live platform without signing up:

1. Open the live deployment: **[https://hive.devcsl.tech](https://hive.devcsl.tech)**
2. Click the **"Try as Guest"** button on the login screen.
3. You will immediately be authenticated into an active sandbox profile to test:
   - Real-time feed posting, commenting, and reactions.
   - Interactive friends list and profile customization.
   - Real-time instant messaging.
   - Live multiplayer games (Connect 4 and 9x9 Ultimate Tic-Tac-Toe).

---

## 🏛️ System Architecture & Real-Time Sync

Hive is built on a responsive, event-driven frontend connected to Cloud Firestore real-time listeners and Cloudinary media pipelines.

```mermaid
flowchart TD
    subgraph Client ["React 18 & TypeScript Frontend"]
        UI["UI View Layer & Theme Provider"]
        Feed["Interactive Social Feed"]
        Chat["Low-Latency Chat Module"]
        Games["Multiplayer Game Hub"]
        Cropper["Client-Side Canvas Cropper"]
    end

    subgraph BaaS ["Firebase Real-Time Ecosystem"]
        Auth["Firebase Authentication (Email / Google / Guest)"]
        Firestore["Cloud Firestore NoSQL DB (Real-Time Snapshot Listeners)"]
        Rules["Firestore Security Rules (RBAC & Ownership Validation)"]
    end

    subgraph Media ["Media & External AI"]
        Cloudinary["Cloudinary CDN (Unsigned Media Uploads)"]
        Gemini["Google Gemini AI API (Smart Feed & Content Helpers)"]
    end

    UI --> Auth
    Feed <-->|onSnapshot Listeners| Firestore
    Chat <-->|Real-Time WebSockets Sync| Firestore
    Games <-->|Turn-Based Match Sync| Firestore
    Cropper -->|Direct Stream| Cloudinary
    Feed -.-> Gemini
    Firestore --- Rules
```

---

## ⚡ Core Feature Modules

### 1. Real-Time Social Feed & Content Creation
- **Rich Post Composer:** Supports text formatting, media attachments, and AI-assisted drafting.
- **Client-Side Image Cropping:** Integrates `react-easy-crop` to let users adjust aspect ratios for avatars and post images directly in the browser before upload, minimizing bandwidth overhead.
- **Interactive Feedback Loop:** Like counters, share modals, and nested comment threads with real-time updates across open sessions.

### 2. Low-Latency Instant Messaging (<100ms)
- **Direct & Group Chats:** One-on-one conversation threads and multi-participant chat rooms.
- **Real-Time Presence & Typing Indicators:** Dynamic indicators showing when a conversation partner is typing or active.
- **Message Controls:** Edit sent messages, delete messages, and render rich link previews.

### 3. Integrated Multiplayer Games Hub
Hive integrates real-time web games directly into the social network:
- **Connect 4:** Real-time 2-player grid matching with live turn synchronization and win condition matrix verification.
- **9x9 Ultimate Tic-Tac-Toe:** Strategic multi-board game engine with local and online multiplayer modes.
- **Leaderboards & Social Sharing:** Share game victories directly to your Hive profile feed.

```mermaid
sequenceDiagram
    autonumber
    actor Player1 as Player A
    participant Hive as Hive Real-Time Engine
    participant DB as Cloud Firestore
    actor Player2 as Player B

    Player1->>Hive: Initiates Game Match (Connect 4 or Tic-Tac-Toe)
    Hive->>DB: Creates match document (Status: WAITING, Turn: Player A)
    Player2->>Hive: Accepts game challenge
    DB-->>Player2: Match state synced (Status: IN_PROGRESS)

    loop Game Turn Cycle
        Player1->>Hive: Makes move (Row X, Col Y)
        Hive->>Hive: Validates move legality & calculates win matrix
        Hive->>DB: Updates board array & toggles active player turn
        DB-->>Player2: Real-time snapshot updates Opponent UI (<100ms)
        Player2->>Hive: Makes counter-move
        Hive->>DB: Updates board array & toggles turn
        DB-->>Player1: Real-time snapshot updates Host UI
    end

    Hive->>DB: Detects 4-in-a-row / Win condition (Status: FINISHED)
    Hive-->>Player1: Displays Victory Modal & "Share to Feed" option
    Hive-->>Player2: Displays Defeat Summary
```

### 4. Adaptive Theme System
- Fully integrated **Dark / Light / System** mode switching powered by Tailwind CSS and custom CSS custom properties.
- Detects the user's OS color preference (`prefers-color-scheme`) and persists user overrides in `localStorage`.

---

## 🛠️ Technical Stack Breakdown

```
Frontend Framework:    React 18 (Vite 5 Runtime), TypeScript
Styling & Design:      Tailwind CSS 4, Lucide React Icons, Motion
Real-Time Database:    Cloud Firestore (Snapshot Listeners, Batched Writes)
Authentication:        Firebase Auth (Google OAuth, Email/Password, Sandbox Guest)
Media Processing:      Cloudinary CDN (Direct Unsigned Uploads), React Easy Crop
Multiplayer Logic:     Real-Time Document State Sync, Custom Matrix Win Algorithms
AI Integrations:       Google Gemini AI (@google/genai)
Containerization:      Docker Compose, Nginx Alpine Reverse Proxy
```

---

## 💻 Local Development Setup

### Prerequisites
- Node.js 18+ or 20+
- npm or yarn

### 1. Clone & Install
```bash
git clone https://github.com/cslomarfaruk/hive-network.git
cd hive-network
npm install
```

### 2. Environment Configuration
Copy `.env.example` to `.env` and fill in your Firebase and Cloudinary credentials:
```bash
cp .env.example .env
```

Edit `.env` with your parameters:
```ini
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_CLOUDINARY_CLOUD_NAME=your_cloud_name
VITE_CLOUDINARY_UPLOAD_PRESET=your_preset
```

### 3. Run Development Server
```bash
npm run dev
```
Open `http://localhost:5173` in your browser.

### 4. Run with Docker Compose
```bash
docker compose up -d --build
```
The application will be served at `http://localhost:80` through Nginx.

---

## 🔒 Source-Available & Evaluation License

This project is proprietary software and is **not open source**. All intellectual property rights are reserved by the author.

- **Permitted:** Public inspection, code review, architectural evaluation, and hiring assessment.
- **Prohibited:** Commercial deployment, SaaS hosting, redistributing, or selling any part of this codebase without an express commercial license purchased from the author.

To inquire about commercial licensing, source code purchase, or custom deployments:
- **Author:** Omar Faruk
- **Portfolio:** [devcsl.tech](https://devcsl.tech)
- **LinkedIn:** [linkedin.com/in/csl-omarfaruk](https://linkedin.com/in/csl-omarfaruk)
- **Email:** [cslomarfaruk@gmail.com](mailto:cslomarfaruk@gmail.com)
- **WhatsApp:** [+880 1839 467728](https://wa.me/8801839467728)

See [LICENSE](LICENSE) for full legal terms.
