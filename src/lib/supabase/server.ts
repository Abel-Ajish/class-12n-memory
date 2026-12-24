import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/** True when NEXT_PUBLIC_SUPABASE_URL / _PUBLISHABLE_KEY are set.
 *  Public pages degrade to their empty state instead of throwing a 500
 *  when the environment is not configured (e.g. a fresh local checkout). */
export function isSupabaseConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}

export async function createClient() {
  const store = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll(items) {
          try {
            items.forEach(({ name, value, options }) => store.set(name, value, options));
          } catch {}
        },
      },
    },
  );
}
