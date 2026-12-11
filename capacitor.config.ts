import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.vedu.ai',
  appName: 'VEDU AI',
  webDir: 'www',
  // Keep the first screen bundled locally and keep the hosted app inside
  // the Capacitor WebView instead of handing it off to the external browser.
  server: {
    url: 'https://vedu-ai-new.onrender.com',
    allowNavigation: ['vedu-ai-new.onrender.com']
  },
  android: {
    allowMixedContent: false
  },
  plugins: {
    FirebaseAuthentication: {
      skipNativeAuth: true,
      providers: ['google.com']
    }
  }
};

export default config;
