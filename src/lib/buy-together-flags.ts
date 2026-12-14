/**
 * Launch gate. Keep the buyer-facing feature disabled until the Supabase
 * migrations, domain routing, sign-in and Resend email are verified.
 *
 * This flag is intentionally public (not a secret): it also hides navigation
 * in client-rendered components. Next.js inlines NEXT_PUBLIC_* at build time,
 * so changing it requires a fresh Vercel deployment.
 */
export const BUY_TOGETHER_ENABLED = process.env.NEXT_PUBLIC_BUY_TOGETHER_ENABLED === 'true'
