import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.vedu.ai',
  appName: 'VEDU AI',
  webDir: 'www',
  server: {
    // VEDU AI web app hosted on Render. Keep HTTPS for microphone and file picker access.
    url: 'https://i-new.onrender.com',
    cleartext: false,
    androidScheme: 'https'
  },
  android: {
    allowMixedContent: false
  }
};

export default config;
