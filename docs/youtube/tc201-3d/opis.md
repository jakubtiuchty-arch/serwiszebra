# Zebra TC201 — film produktowy w three.js

**Zlecenie:** Jakub, 1.12.2026 — „Wykorzystaj te zdjęcia, three.js i wygeneruj filmik, na razie po prostu filmik z tym urządzeniem”.

**Zdjęcia** (`zdjecia/`, od Jakuba, 1500×2000, tło już przezroczyste):

| Plik | Ujęcie |
|------|--------|
| `przod-a.webp` | przód, widoczny lewy bok |
| `przod-b.webp` | przód, widoczny prawy bok (przyciski głośności) |
| `tyl-prosto.webp` | tył na wprost |
| `tyl-a.webp` | tył, bok po lewej stronie kadru |
| `tyl-b.webp` | tył, bok po prawej stronie kadru |

**Kod:** `wideo/src/tc201/Tc201Film.tsx`, kompozycja `TC201-3D` w `wideo/src/Root.tsx` (1920×1080, 60 kl./s, 20 s, bez dźwięku).
Scena w three.js (`@remotion/three` + `@react-three/fiber`): zdjęcia jako płaszczyzny z własnymi shaderami
(przelot światła, odbicie na podłodze, poświata z rozmytego kształtu), urządzenie główne ma bryłę z limonkowymi
przyciskami widoczną w trakcie obrotu przód ↔ tył, kamera prowadzona kluczami, pył w powietrzu.

**Przebieg:**

| Czas | Ujęcie |
|------|--------|
| 0:00–0:04 | wejście z ciemności: przód (`przod-a`), przelot światła po ekranie |
| 0:04–0:05 | obrót na tył (`tyl-prosto`) |
| 0:05–0:09 | najazd na górę obudowy: skaner, aparat z limonkową obwódką, „ZEBRA TC201” |
| 0:09–0:15 | odjazd: z tyłu wysuwają się pozostałe 4 ujęcia — szereg 5 widoków z falą światła |
| 0:15–0:17 | szereg odlatuje, urządzenie obraca się na przód (`przod-b`) i staje po lewej |
| 0:17–0:20 | plansza: „KOMPUTER MOBILNY / Zebra TC201 / serwis-zebry.pl”, wyciemnienie |

**Render** (z `wideo/`; WebGL wymaga `--gl=angle`):

```bash
npx remotion render src/index.ts TC201-3D out/tc201-3d.mp4 --gl=angle --muted
```

Pojedyncza klatka do podglądu: `npx remotion still src/index.ts TC201-3D out/klatka.png --frame=600 --gl=angle`.
