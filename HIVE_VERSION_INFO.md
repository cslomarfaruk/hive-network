# Hive Social Media - Version 0.1.5 Info

## 🚀 What's New in This Version
*   **Gemini AI Integration**: Built-in AI assistant to help you write engaging posts and creative bios.
*   **Tailwind CSS v4 Engine**: Migrated to the latest Rust-based Oxide engine for ultra-fast styling and modern aesthetics.
*   **Vite 5 Migration**: Switched from CRA to Vite for instant HMR and faster deployment builds.
*   **Enhanced Deployment**: Optimized Docker setup with `node:20-slim` and automated dependency management via `npm ci`.
*   **Improved Image Resilience**: Added `SafeImage` component with automatic fallback mechanisms for missing profile or cover photos.
*   **Timeline Empty State**: Added a user-friendly "Timeline is Clear" section when users haven't posted yet.
*   **Guest Access 2.0**: Refined guest mode with persistent demo session stability.

## 📦 Features Included
### 1. Authentication
*   Email & Password registration/login.
*   Google One-Tap / Popup authentication.
*   Instant Guest Demo mode (no credentials required).

### 2. Social Core
*   **Real-time Feed**: Infinite scroll timeline with instant updates.
*   **Rich Posts**: Support for text, images, and AI-generated drafts.
*   **Interactions**: Like, Share (re-post), and Comment system with real-time sync.
*   **Friends System**: Add friends, manage requests (Received/Sent), and discover new people.

### 3. Advanced Chat (Messenger)
*   **Real-time Messaging**: sub-second message delivery.
*   **Media Sharing**: Drag & drop support for images, videos, audio, and documents.
*   **Group Chats**: Create groups, manage members, and set group themes.
*   **Developer Friendly**: Full code syntax highlighting within chat messages.
*   **Status Indicators**: Online/Offline status and "is typing..." animations.
*   **Message Management**: Edit sent messages, delete messages, and reply to specific threads.

### 4. Personalization
*   **Dynamic Profiles**: Customizable cover photos and avatars with built-in cropping.
*   **AI Bios**: Generate professional or creative bios based on your interests.
*   **Theme System**: Full Light/Dark/System mode support with persistent preferences.

### 5. Entertainment
*   **Games Hub**: Built-in mini-games including Tic-Tac-Toe for quick sessions.

## 💬 Chat Technical Documentation
### Data Structure
Chats are stored in the `chatList` collection in Firestore. 
Each document represents a unique conversation (ID is either a group ID or a sorted combination of user IDs).

### Key Components
*   `ChatSidebar`: Manages the list of active conversations and friend discovery.
*   `MessageItem`: Handles individual message rendering, including "seen" receipts and reply threads.
*   `ChatInput`: Rich text input with emoji support and file attachment handling.
*   `SafeImage`: Ensures avatars and shared images load correctly with fallbacks.

### Security Features
*   **Honeypot Protection**: Prevents automated bots from sending spam messages.
*   **Rate Limiting**: Frontend-side delay (500ms) to prevent message flooding.
*   **Participants Check**: Firebase rules ensure only members of a chat can read/write to that document.
