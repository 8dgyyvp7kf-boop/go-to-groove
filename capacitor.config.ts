import type { CapacitorConfig } from '@capacitor/cli';

// appId is the app's permanent identity in the App Store and Google Play.
// Change it to your own reversed domain (for example com.yourdomain.gotogroove) BEFORE the first upload: it can't change afterwards.
const config: CapacitorConfig = {
  appId: 'com.gotogroove.app',
  appName: 'Go to Groove',
  webDir: 'dist',
  backgroundColor: '#f6f5f1',
  ios: { contentInset: 'never' },
  plugins: {
    LocalNotifications: {
      iconColor: '#E8590C',
    },
  },
};

export default config;
