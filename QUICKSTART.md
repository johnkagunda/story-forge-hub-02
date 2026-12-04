# Quick Start Guide

## Prerequisites
- Node.js 18+ installed
- npm or yarn
- Expo Go app on your phone (optional, for mobile testing)

## Step 1: Install Dependencies

```bash
npm install
```

## Step 2: Configure Environment

The `.env` file already has your Supabase credentials configured. They are ready to use!

## Step 3: Add Placeholder Assets

Create simple placeholder images in the `assets/` folder:

### Quick Method (create colored squares):
You can temporarily use any 1024x1024 PNG image for testing. Name them:
- `icon.png`
- `splash.png`  
- `adaptive-icon.png`
- `favicon.png`

Or use online tools to generate them quickly.

## Step 4: Start Development Server

```bash
npm start
```

This will open the Expo Dev Tools in your browser.

## Step 5: Choose Your Platform

### Option A: Test on Your Phone
1. Install "Expo Go" app from App Store (iOS) or Play Store (Android)
2. Scan the QR code shown in the terminal
3. The app will load on your phone

### Option B: Test on Simulator/Emulator
- Press `i` in the terminal for iOS Simulator (macOS only)
- Press `a` for Android Emulator (requires Android Studio)

### Option C: Test on Web
- Press `w` to open in your web browser
- Or run: `npm run web`

## That's It! 🎉

Your app should now be running. You can:
- Sign up for a new account
- Browse posts
- View your profile
- Search/explore content

## Common Issues

### "Cannot find module" errors
```bash
npm install
```

### Assets not found
Add placeholder images to the `assets/` folder (see Step 3)

### Supabase connection errors
Check that your `.env` file has valid credentials

### Port already in use
Kill the process on port 8081 or use:
```bash
npx expo start --port 8082
```

## Project Structure

```
├── App.tsx                 # Main app component
├── src/
│   ├── navigation/        # App navigation
│   ├── screens/           # Screen components  
│   ├── hooks/             # Custom hooks
│   ├── lib/               # Utilities
│   └── types/             # TypeScript types
├── assets/                # Images and icons
└── app.json              # Expo configuration
```

## Available Scripts

- `npm start` - Start Expo dev server
- `npm run android` - Run on Android
- `npm run ios` - Run on iOS  
- `npm run web` - Run on web browser
- `npm run lint` - Run ESLint
- `npm run format` - Format code with Prettier

## Next Steps

1. Customize the app branding and colors
2. Add real app icons in `assets/`
3. Implement create post functionality
4. Add comments and voting features
5. Build for production when ready

## Need Help?

See `MIGRATION_GUIDE.md` for detailed information about the conversion from web to React Native.

Check `README.md` for full documentation.
