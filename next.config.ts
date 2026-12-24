import type { NextConfig } from "next";
// React dev mode uses eval() for debugging (callstack reconstruction);
// production never does, so 'unsafe-eval' is dev-only.
const devEval = process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";
const nextConfig: NextConfig = {
 poweredByHeader:false,
 async headers(){return [{source:"/:path*",headers:[
  {key:"X-Content-Type-Options",value:"nosniff"},
  {key:"X-Frame-Options",value:"DENY"},
  {key:"Referrer-Policy",value:"strict-origin-when-cross-origin"},
  {key:"Permissions-Policy",value:"camera=(), microphone=(), geolocation=()"},
  {key:"Strict-Transport-Security",value:"max-age=63072000; includeSubDomains; preload"},
  {key:"Content-Security-Policy",value:`default-src 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline'; font-src 'self'; script-src 'self' 'unsafe-inline'${devEval} https://challenges.cloudflare.com; connect-src 'self' https://*.supabase.co https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; script-src 'self' 'unsafe-inline'${devEval} https://challenges.cloudflare.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests`}
 ]}]}
};
export default nextConfig;
