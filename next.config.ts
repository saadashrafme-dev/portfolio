export default {
  devIndicators: false,
  poweredByHeader: false,
  redirects() {
    return [{ source: "/icon.svg", destination: "/favicon.png", permanent: true }];
  },
  experimental: { cpus: 3 },
};
