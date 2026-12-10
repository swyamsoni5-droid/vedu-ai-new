import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.vedu.ai',
  appName: 'VEDU AI',
  webDir: 'www',
  server: {
    url: 'https://vedu-ai-new.onrender.com',
    cleartext: false,
    androidScheme: 'https'
  },
  android: {
    allowMixedContent: false
  }
};

export default config;
