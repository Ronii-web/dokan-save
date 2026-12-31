import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.dokansave.app',
  appName: 'Dokan-Save',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
