/**
 * Dokąd prowadzi „Strona główna” w panelu klienta (i wylogowanie).
 * Zgłoszenia z takma.com.pl i ze sklepu Brady mają własne źródło, więc klient wraca tam, skąd przyszedł.
 */
const STRONY: Record<string, string> = {
  takma: 'https://takma.com.pl',
  sklepbrady: 'https://sklepbrady.vercel.app',
}

/**
 * Źródło konta (user_metadata.source) ustawia się raz, przy rejestracji. Klient z istniejącym kontem
 * może zgłosić naprawę z innego sklepu, dlatego przy sklepie Brady decyduje najnowsze zgłoszenie.
 */
export function stronaGlownaPanelu(zrodloKonta?: string | null, zrodloNajnowszegoZgloszenia?: string | null): string {
  const dotyczyBrady = zrodloKonta === 'sklepbrady' || zrodloNajnowszegoZgloszenia === 'sklepbrady'
  const zrodlo = dotyczyBrady && zrodloNajnowszegoZgloszenia ? zrodloNajnowszegoZgloszenia : zrodloKonta
  return STRONY[zrodlo ?? ''] ?? '/'
}
