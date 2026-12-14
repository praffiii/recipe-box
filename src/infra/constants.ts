// Fixed facts about the deployment, shared by alchemy.run.ts and vitest.config.ts.

/** Prafficoding's Cloudflare account. */
export const ACCOUNT_ID = "25fa0f27992016edcaf8e040e67fe2ba"

/** The deployed Worker's compatibility date (also used by the Vitest Workers). */
export const COMPATIBILITY_DATE = "2026-11-29"

/**
 * Newest date the workerd bundled with alchemy 2.0.0-beta.87 supports. `alchemy dev`
 * uses it until an Alchemy upgrade ships a newer workerd.
 */
export const LOCAL_COMPATIBILITY_DATE = "2026-11-02"

export const ACCESS_TEAM_DOMAIN = "praffi.cloudflareaccess.com"

/**
 * The dashboard-managed Access app in front of the prod Worker (Google sign-in, family email list).
 * Prod only reads its AUD. Empty until Praffi creates the app; prod deploys refuse to run while empty.
 * Typed `string` so the empty check in alchemy.run.ts stays honest.
 */
export const PROD_ACCESS_APP_ID: string = ""
