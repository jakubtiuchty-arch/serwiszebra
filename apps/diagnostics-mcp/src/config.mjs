export const VERSION='1.0.0'
export const PUBLIC_ORIGIN='https://diagnostics.serwis-zebry.pl'
export const PUBLIC_HOST=new URL(PUBLIC_ORIGIN).host
// Preserve existing private test connections while the directory uses TAKMA's domain.
export const LEGACY_PUBLIC_HOST='takma-zebra-diagnostics-pilot.vercel.app'
