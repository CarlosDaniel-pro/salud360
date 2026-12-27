import type {
  CapacitorConfig
} from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.salud360.app',
  appName: 'Salud360',
  webDir: 'www',

  server: {
    androidScheme: 'http',
    cleartext: true
  },

  plugins: {
    StatusBar: {
      overlaysWebView: false,
      style: 'DARK',
      backgroundColor: '#ffffff'
    }
  }
};

export default config;