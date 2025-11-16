/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config, { isServer }) => {
    // Exclude Firebase Admin SDK from client-side bundle
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
        crypto: false,
        stream: false,
        url: false,
        zlib: false,
        http: false,
        https: false,
        assert: false,
        os: false,
        path: false,
      }
    }

    // Ignore Firebase Admin SDK in client bundle
    config.externals = config.externals || []
    config.externals.push({
      'firebase-admin': 'firebase-admin',
    })

    return config
  },
}

module.exports = nextConfig