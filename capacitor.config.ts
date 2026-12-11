import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.vedu.ai',
  appName: 'VEDU AI',
  webDir: 'www',
  // Keep the first screen bundled locally. The local splash waits for
  // the Render API health endpoint, then opens the hosted chat UI.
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
