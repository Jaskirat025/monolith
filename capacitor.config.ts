import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'app.monolith',
  appName: 'MONOLITH',
  webDir: 'dist',
  backgroundColor: '#0B1917',
  android: {
    backgroundColor: '#0B1917',
    allowMixedContent: false,
  },
  server: {
    androidScheme: 'https',
  },
  plugins: {
    SystemBars: {
      style: 'DARK',
      insetsHandling: 'native',
    },
  },
}

export default config
