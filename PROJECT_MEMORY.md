# Hive Project - Memory

> **Agent Note:** Read this document first to understand the architecture, state management, design system, and structure of the Hive project before making modifications. Update this document when major structural or architectural changes occur.

## 1. Project Overview
Hive is a social media web application built with React and Firebase. It features user authentication (email/password + Google), a home feed with posts, user profiles with cover/profile photos, a friends system (add/accept/cancel), real-time chat, comments with CRUD, and a built-in Tic-Tac-Toe game.

## 2. Tech Stack
- **Frontend Framework:** React 18 with Vite 5
- **Styling:** Tailwind CSS v4 (with Oxide engine)
- **Icons:** Lucide React
- **Backend/BaaS:** Firebase v10
  - Firebase Auth (Email/Password + Google + Guest)
  - Cloud Firestore (`userProfileData`, `postContainer`, `chatList` collections)
- **AI Integration:** Google Gemini AI (via `@google/genai`) for bio/post generation
- **Image Storage:** Cloudinary (for profile/post images)
- **Deployment:** Docker + Nginx (optimized slim build)
- **Other:** `framer-motion` (v12), `react-router-dom` (v7), `react-easy-crop`

## 3. Architecture & Directory Structure
```text
Hive/
├── public/
├── src/
│   ├── context/
│   │   └── ThemeContext.js      # Light/Dark/System theme provider
│   ├── Components/
│   │   ├── Chat.js              # Real-time messaging (sidebar + chat area)
│   │   ├── CommentSection.js    # Post comments with CRUD
│   │   ├── Contacts.js          # Friends list sidebar widget
│   │   ├── FirebaseOperations.js # DB/Auth/Storage helper functions
│   │   ├── Friends.js           # Discover/Requests/Sent tabs
│   │   ├── Games/
│   │   │   ├── Board.js         # Tic-Tac-Toe game
│   │   │   └── Square.js        # Individual game cell
│   │   ├── Home.js              # Main feed + contacts sidebar
│   │   ├── Login.js             # Login page (glassmorphism)
│   │   ├── Navbar.js            # Top navigation (preserved style)
│   │   ├── PostContainer.js     # Post feed with like/comment/share
│   │   ├── popUpPost.js         # Create post modal
│   │   ├── SignUp.js            # Registration page
│   │   ├── UpdatePost.js        # Edit post modal
│   │   └── UserProfile.js       # Profile page (cover, avatar, timeline)
│   ├── images/                  # SVG/PNG assets
│   ├── firebase.js              # Firebase config & exports
│   ├── index.css                # Design system (Tailwind + custom components)
│   └── index.js                 # React entry point with ThemeProvider
├── firestore.rules
└── package.json
```

## 4. Theme System
- **ThemeContext** (`src/context/ThemeContext.js`) provides `theme`, `resolvedTheme`, and `changeTheme`
- Three modes: `"light"`, `"dark"`, `"system"`
- Persisted to `localStorage` key `"hive-theme"`
- Applies/removes `.dark` class on `<html>` element
- System mode listens to `prefers-color-scheme` media query

## 5. Design System (index.css)
The app uses a centralized design system with reusable component classes:

| Class | Purpose |
|---|---|
| `.glass` | Glassmorphic card (used on auth pages) |
| `.card-surface` | Standard card with theme-aware bg, border, shadow |
| `.input-field` | Themed input with focus ring |
| `.btn-primary` | Gradient cyan button with glow |
| `.btn-secondary` | Bordered muted button |
| `.btn-ghost` | Transparent hover button |
| `.tab-pill` / `.tab-pill-active` | Pill-style tab buttons |
| `.skeleton` | Pulse loading placeholder |
| `.modal-overlay` / `.modal-content` | Themed modal system |
| `.divider` | Themed horizontal rule |
| `.auth-bg` | Animated gradient for auth pages |
| `.page-enter` | Fade-in page transition |

**Color Palette:** Zinc (backgrounds), Cyan/Teal (accent), Emerald (online indicators)

## 6. State Management & Routing
- **Routing:** Uses `react-router-dom` for navigation. Main routes: `/`, `/profile`, `/chat`, `/games`, `/friends`, `/login`, `/signup`.
- **Protected Routes:** `App.js` checks `isLogin` state to protect authenticated routes.
- **Global Data:** `App.js` holds a single `onSnapshot` listener on `userProfileData`, passing `userDatabase` as props.
- **Auth:** `onAuthStateChanged` in `App.js` manages login state.
- **Guest Access:** A "Try as Guest" button in `Login.jsx` allows access using `guest@hive.com`.
- **Prop Drilling:** `userDatabase`, `userId`, `mail`, `notun_data` flow down from App to children. Components use `useNavigate` and `useLocation` for navigation logic.

## 7. Firestore Collections

| Collection | Fields |
|---|---|
| `userProfileData` | `name`, `email`, `photo`, `coverPhoto`, `friends` (map), `friendRequest` (map), `requested` (map) |
| `postContainer` | `uid`, `postText`, `post_image`, `user_name`, `user_mail`, `user_image`, `uploadTime`, `like_count`, `liked_by` (array), `commentCount`, `editedAt` |
| `postContainer/{id}/Comments` | `text`, `user_id`, `image`, `name`, `time`, `editedAt` |
| `chatList` | `participants` (sorted array), `messages` (array of `{senderId, message, time}`), `time` |

## 8. Development Conventions
- **Firebase Operations:** Use `FirebaseOperations.js` for auth/storage helpers. `query` is imported from `firebase/firestore` (not `firebase/database`)
- **Styling:** Use Tailwind utilities + custom classes from `index.css`. No separate CSS files per component
- **Errors:** Use `console.error` (not `console.log`). Auth errors return user-friendly messages in UI
- **Modals:** Use `.modal-overlay` + `.modal-content` classes from the design system
- **Loading:** Use `.skeleton` classes for loading states, `Loader2` from lucide-react for spinners

## 9. Scripts & Commands
- `npm start` — Dev server on `http://localhost:3000`
- `npm run build` — Production build
- `npm run deploy` — Deploy to GitHub Pages
- `docker compose -f docker-compose.hive.yml up --build -d` — Production Docker deployment
