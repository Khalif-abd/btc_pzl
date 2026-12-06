/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  reactStrictMode: true,
  swcMinify: true,
  experimental: {
    optimizePackageImports: ['@nextui-org/react']
  },
  webpack: (config) => {
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      net: false,
      tls: false,
      crypto: false
    };
    
    // Поддержка WebAssembly для tiny-secp256k1
    config.experiments = {
      ...config.experiments,
      asyncWebAssembly: true,
      syncWebAssembly: true
    };
    
    // Правила для .wasm файлов
    config.module.rules.push({
      test: /\.wasm$/,
      type: 'webassembly/async'
    });
    
    return config;
  }
}

module.exports = nextConfig 