import { defineConfig, type ProxyOptions } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const enkaProxy: Record<string, ProxyOptions> = {
  '/api/uid': {
    target: 'https://enka.network',
    changeOrigin: true,
    rewrite: (path) => `${path.replace(/\/+$/, '')}/`,
    configure: (proxy) => {
      proxy.on('proxyReq', (proxyReq) => {
        proxyReq.setHeader('User-Agent', 'GenshinFlex/1.0')
        proxyReq.removeHeader('origin')
        proxyReq.removeHeader('referer')
      })
    },
  },
  '/api/ui': {
    target: 'https://enka.network',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/api\/ui/, '/ui'),
    configure: (proxy) => {
      proxy.on('proxyReq', (proxyReq) => {
        proxyReq.setHeader('User-Agent', 'GenshinFlex/1.0')
        proxyReq.removeHeader('origin')
        proxyReq.removeHeader('referer')
      })
    },
  },
  '/api/yatta-ui': {
    target: 'https://gi.yatta.moe',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/api\/yatta-ui/, '/assets/UI'),
    configure: (proxy) => {
      proxy.on('proxyReq', (proxyReq) => {
        proxyReq.setHeader('User-Agent', 'GenshinFlex/1.0')
        proxyReq.removeHeader('origin')
        proxyReq.removeHeader('referer')
      })
    },
  },
  '/api/store': {
    target: 'https://raw.githubusercontent.com',
    changeOrigin: true,
    rewrite: (path) =>
      path.replace(/^\/api\/store/, '/EnkaNetwork/API-docs/master/store'),
    configure: (proxy) => {
      proxy.on('proxyReq', (proxyReq) => {
        proxyReq.setHeader('User-Agent', 'GenshinFlex/1.0')
        proxyReq.removeHeader('origin')
        proxyReq.removeHeader('referer')
      })
    },
  },
  '/api/yatta-avatar': {
    target: 'https://gi.yatta.moe',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/api\/yatta-avatar/, '/api/v2/en/avatar'),
    configure: (proxy) => {
      proxy.on('proxyReq', (proxyReq) => {
        proxyReq.setHeader('User-Agent', 'GenshinFlex/1.0')
        proxyReq.removeHeader('origin')
        proxyReq.removeHeader('referer')
      })
    },
  },
  '/api/yatta-reliquary': {
    target: 'https://gi.yatta.moe',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/api\/yatta-reliquary/, '/api/v2/en/reliquary'),
    configure: (proxy) => {
      proxy.on('proxyReq', (proxyReq) => {
        proxyReq.setHeader('User-Agent', 'GenshinFlex/1.0')
        proxyReq.removeHeader('origin')
        proxyReq.removeHeader('referer')
      })
    },
  },
  '/api/yatta-weapon': {
    target: 'https://gi.yatta.moe',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/api\/yatta-weapon/, '/api/v2/en/weapon'),
    configure: (proxy) => {
      proxy.on('proxyReq', (proxyReq) => {
        proxyReq.setHeader('User-Agent', 'GenshinFlex/1.0')
        proxyReq.removeHeader('origin')
        proxyReq.removeHeader('referer')
      })
    },
  },
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: enkaProxy,
  },
  preview: {
    proxy: enkaProxy,
  },
})
