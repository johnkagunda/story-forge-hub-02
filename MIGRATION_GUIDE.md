# Migration Guide: Web to React Native

This project has been converted from a TanStack Start (web) application to a React Native Expo application.

## Major Changes

### 1. Framework Migration
- **Before**: TanStack Start with Vite
- **After**: React Native with Expo

### 2. UI Components
- **Before**: Radix UI (web-only components)
- **After**: React Native Paper (cross-platform)

### 3. Navigation
- **Before**: TanStack Router
- **After**: React Navigation (Native Stack & Bottom Tabs)

### 4. Styling
- **Before**: Tailwind CSS
- **After**: StyleSheet API (React Native)

### 5. Files Removed/Replaced

#### Removed:
- All `src/routes/` files (web routing)
- `src/router.tsx` 
- `src/routeTree.gen.ts`
- `src/server.ts`
- `src/start.ts`
- `src/styles.css`
- All `src/components/ui/` (Radix UI components)
- `vite.config.ts`
- `.lovable/` directory and Lovable-specific dependencies

#### Added:
- `App.tsx` - Root React Native component
- `index.js` - Expo entry point
- `app.json` - Expo configuration
- `src/navigation/` - React Navigation setup
- `src/screens/` - Screen components (replacing routes)
- `babel.config.js` - Babel configuration for Expo

### 6. Dependencies

#### Removed:
- `@tanstack/react-router`
- `@tanstack/react-start`
- `@radix-ui/*` (all Radix UI packages)
- `@tailwindcss/vite`
- `tailwindcss`
- `vite`
- `@vitejs/plugin-react`
- `@lovable.dev/*` (Lovable-specific packages)

#### Added:
- `expo`
- `react-native`
- `react-native-paper`
- `@react-navigation/native`
- `@react-navigation/native-stack`
- `@react-navigation/bottom-tabs`
- `react-native-safe-area-context`
- `react-native-screens`
- `@react-native-async-storage/async-storage`

#### Kept:
- `@supabase/supabase-js` ✅
- `@tanstack/react-query` ✅
- `react` ✅ (updated to compatible version)
- `zod` ✅

## Setup Instructions

### 1. Clean Install

```bash
# Remove old node_modules
rm -rf node_modules package-lock.json

# Install new dependencies
npm install
```

### 2. Environment Variables

Update your `.env` file to use Expo naming:
```
EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. Add Assets

Create placeholder assets in the `assets/` directory:
- `icon.png` (1024x1024)
- `splash.png` (1284x2778)
- `adaptive-icon.png` (1024x1024)
- `favicon.png` (48x48)

### 4. Run the App

```bash
# Start Expo development server
npm start

# Or run on specific platform
npm run android
npm run ios
npm run web
```

## Feature Parity

### ✅ Implemented
- Authentication (sign in/sign up/sign out)
- Post listing (home feed)
- Post detail view
- Search/Explore posts
- User profile view
- Supabase integration
- React Query for data fetching

### 📝 To Be Implemented
- Create/edit posts
- Comments
- Voting system
- Admin panel
- Settings
- Image uploads
- Push notifications
- Offline support

## Platform-Specific Considerations

### iOS
- Requires macOS and Xcode for native builds
- Can test in simulator without Apple Developer account
- Needs Apple Developer account for device testing and App Store

### Android
- Can be developed on any OS
- Android Studio recommended for debugging
- Can generate APK for testing without Google Play account

### Web
- Works immediately with `npm run web`
- Uses React Native Web for compatibility
- Some native features may need polyfills

## API Compatibility

The Supabase schema and database structure remain **unchanged**. All existing:
- Tables
- RLS policies  
- Functions
- Triggers

...continue to work with this React Native app.

## Next Steps

1. ✅ Install dependencies: `npm install`
2. ✅ Update `.env` with your credentials
3. 📝 Add asset images
4. 🚀 Run the app: `npm start`
5. 📱 Test on desired platform(s)
6. 🎨 Customize UI/branding
7. ✨ Add missing features

## Need Help?

- Expo Docs: https://docs.expo.dev
- React Native Paper: https://callstack.github.io/react-native-paper
- React Navigation: https://reactnavigation.org
- Supabase JS Docs: https://supabase.com/docs/reference/javascript

## Rollback

If you need to revert to the web version:
1. Check out the previous git commit
2. Or restore from backup if available
3. Run `npm install` to restore web dependencies
