# Story Forge Hub - React Native App

A cross-platform mobile and web application built with React Native and Expo that allows users to share and explore stories.

## Features

- 📱 Cross-platform support (iOS, Android, and Web)
- 🔐 Authentication with Supabase
- 📝 Create, read, and share stories
- 🔍 Search and explore content
- 👤 User profiles
- 🎨 Modern UI with React Native Paper

## Tech Stack

- **React Native** - Mobile framework
- **Expo** - Development platform
- **Supabase** - Backend and authentication
- **React Navigation** - Navigation
- **React Native Paper** - UI components
- **TanStack Query** - Data fetching and caching
- **TypeScript** - Type safety

## Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Expo Go app (for mobile testing)
- Supabase account and project

## Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd story-forge-hub-02
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
   - Copy `.env.example` to `.env`
   - Add your Supabase credentials:
```
EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

## Running the App

Start the Expo development server:
```bash
npm start
```

Then choose your platform:
- Press `i` for iOS simulator
- Press `a` for Android emulator
- Press `w` for web browser
- Scan the QR code with Expo Go app on your physical device

### Platform-specific commands:
```bash
npm run android  # Run on Android
npm run ios      # Run on iOS
npm run web      # Run on web
```

## Project Structure

```
├── App.tsx                 # Root component
├── index.js               # App entry point
├── app.json               # Expo configuration
├── src/
│   ├── navigation/        # Navigation configuration
│   │   ├── RootNavigator.tsx
│   │   └── MainTabNavigator.tsx
│   ├── screens/           # App screens
│   │   ├── AuthScreen.tsx
│   │   ├── HomeScreen.tsx
│   │   ├── ExploreScreen.tsx
│   │   ├── PostDetailScreen.tsx
│   │   └── ProfileScreen.tsx
│   ├── hooks/             # Custom React hooks
│   │   ├── useAuth.ts
│   │   ├── usePost.ts
│   │   ├── usePosts.ts
│   │   └── useProfile.ts
│   ├── lib/               # Utilities
│   │   ├── supabase.ts
│   │   └── types.ts
│   └── types/             # TypeScript types
│       └── supabase.ts
└── assets/                # Images and assets
```

## Database Schema

This app expects the following Supabase tables:

- **profiles** - User profile information
- **posts** - Story posts
- **comments** - Comments on posts
- **post_views** - Track post views
- **votes** - Up/down votes on posts
- **user_roles** - User role management

You can find the migration files in the `supabase/migrations` directory.

## Building for Production

### Android
```bash
expo build:android
```

### iOS
```bash
expo build:ios
```

### Web
```bash
npm run build
```

## Environment Variables

- `EXPO_PUBLIC_SUPABASE_URL` - Your Supabase project URL
- `EXPO_PUBLIC_SUPABASE_ANON_KEY` - Your Supabase anonymous key

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License.
