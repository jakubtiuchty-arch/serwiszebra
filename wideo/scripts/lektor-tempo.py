"""Lektor z ElevenLabs → lektor.mp3 dopasowany do scen filmu.

Wejście: docs/youtube/<film>/lektor-surowy.mp3 — całe nagranie, sceny rozdzielone w tekście
tagiem [long pause] (ok. 1,5 s ciszy). Skrypt:
  1. znajduje te długie pauzy (musi ich być tyle, ile granic między scenami),
  2. tnie nagranie na sceny i przyspiesza każdą (atempo: szybciej, ten sam ton głosu),
  3. skleja sceny z krótką przerwą,
  4. przepisuje w sceny.json czasy scen (od/do) i mowy (tekstOd/tekstDo).

Użycie: python3 scripts/lektor-tempo.py kalibracja-1-zd400-zd600 [--tempo auto|1.2] [--przerwa 0.5]
--tempo auto dobiera przyspieszenie tak, żeby lektor mówił --slow-na-s słów na sekundę (domyślnie
2,7 — tempo zaakceptowane w filmie Kalibracja 1/5); różne głosy ElevenLabs mówią w różnym tempie.
--koniec: ile sekund ostatnia plansza stoi po lektorze (film: 5 s na ekran końcowy; Short: ok. 1 s).
--lufs: wyrównanie głośności lektora (np. -14 jak na YouTube; bez tej opcji głośność z ElevenLabs,
ok. -25 LUFS — YouTube cichego dźwięku nie podgłaśnia).
Short: python3 scripts/lektor-tempo.py short-kalibracja-nie-pomaga --tempo 1.25 --koniec 1 --lufs -14
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

WIDEO = Path(__file__).resolve().parent.parent
# ffmpeg z Remotion (Linux w chmurze, macOS lokalnie), a gdy go nie ma — systemowy
_KOMPOZYTORY = sorted(WIDEO.glob('node_modules/@remotion/compositor-*/ffmpeg'))
FFMPEG = _KOMPOZYTORY[0] if _KOMPOZYTORY else Path(shutil.which('ffmpeg') or 'ffmpeg')
# Na macOS ffmpeg z Remotion szuka swoich bibliotek (libavdevice.dylib…) tylko przez
# DYLD_LIBRARY_PATH — bez tego kończy się błędem dyld. Na Linuxie ta zmienna nic nie zmienia.
_ENV = {**os.environ, 'DYLD_LIBRARY_PATH': str(FFMPEG.parent)} if _KOMPOZYTORY else None
WYPRZEDZENIE = 0.35  # plansza wchodzi chwilę przed głosem
KONIEC_PLANSZY = 5  # plansza końcowa stoi po lektorze: minimum na elementy końcowe YouTube (5 s)


def ffmpeg(*args: str) -> str:
    r = subprocess.run([str(FFMPEG), '-hide_banner', '-y', *args], capture_output=True, text=True, env=_ENV)
    if r.returncode != 0:
        raise SystemExit(r.stderr[-2000:])
    return r.stderr


def dlugosc(plik: Path) -> float:
    m = re.search(r'Duration: (\d+):(\d+):([\d.]+)', ffmpeg('-i', str(plik), '-f', 'null', '-'))
    return int(m[1]) * 3600 + int(m[2]) * 60 + float(m[3])


def pauzy(plik: Path, min_s: float) -> list[tuple[float, float]]:
    log = ffmpeg('-i', str(plik), '-af', f'silencedetect=noise=-38dB:d={min_s}', '-f', 'null', '-')
    starty = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', log)]
    konce = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', log)]
    return list(zip(starty, konce))


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('film')
    ap.add_argument('--tempo', default='auto', help="'auto' albo mnożnik, np. 1.2")
    ap.add_argument('--slow-na-s', type=float, default=2.7, help='docelowe tempo przy --tempo auto')
    ap.add_argument('--przerwa', type=float, default=0.5, help='cisza między scenami [s]')
    ap.add_argument('--min-pauza', type=float, default=0.6, help='krótsze pauzy w ogóle nie są brane pod uwagę [s]')
    ap.add_argument('--koniec', type=float, default=KONIEC_PLANSZY, help='ostatnia plansza po lektorze [s]')
    ap.add_argument('--lufs', type=float, default=None, help='docelowa głośność lektora, np. -14')
    a = ap.parse_args()

    katalog = WIDEO.parent / 'docs/youtube' / a.film
    surowy = katalog / 'lektor-surowy.mp3'
    dane = json.loads((katalog / 'sceny.json').read_text())
    sceny = dane['sceny']

    # Granice scen = tyle najdłuższych pauz, ile jest przejść między scenami. ElevenLabs nie trzyma
    # stałej długości [long pause] (1,1–1,9 s), a w środku sceny zdarzają się pauzy ok. 1 s.
    wszystkie = pauzy(surowy, a.min_pauza)
    n = len(sceny) - 1
    if len(wszystkie) < n:
        raise SystemExit(f'Znaleziono {len(wszystkie)} pauz, a potrzeba {n}. Sprawdź nagranie.')
    wg_dlugosci = sorted(wszystkie, key=lambda p: p[1] - p[0], reverse=True)
    granice = sorted(wg_dlugosci[:n])
    if len(wg_dlugosci) > n:
        najkrotsza = wg_dlugosci[n - 1][1] - wg_dlugosci[n - 1][0]
        nastepna = wg_dlugosci[n][1] - wg_dlugosci[n][0]
        print(f'Granice scen: pauzy od {najkrotsza:.2f} s; najdłuższa pominięta: {nastepna:.2f} s'
              + ('  ⚠ mały odstęp — sprawdź podział scen' if najkrotsza - nastepna < 0.1 else ''))
    koniec_nagrania = dlugosc(surowy)
    odcinki = list(zip([0.0] + [b for _, b in granice], [s for s, _ in granice] + [koniec_nagrania]))

    if a.tempo == 'auto':
        slowa = sum(len(s['tekst'].split()) for s in sceny)
        mowa = sum(do - od for od, do in odcinki)
        a.tempo = round(min(1.35, max(1.0, a.slow_na_s * mowa / slowa)), 2)
        print(f'Surowe tempo: {slowa / mowa:.2f} słowa/s → przyspieszenie {a.tempo}')
    else:
        a.tempo = float(a.tempo)

    with tempfile.TemporaryDirectory() as tmp:
        lista, t = [], 0.0
        cisza = Path(tmp, 'cisza.wav')
        ffmpeg('-f', 'lavfi', '-i', f'anullsrc=r=44100:cl=mono', '-t', str(a.przerwa), str(cisza))
        for i, ((od, do), s) in enumerate(zip(odcinki, sceny)):
            kawalek = Path(tmp, f'{i:02d}.wav')
            ffmpeg('-ss', f'{od:.3f}', '-to', f'{do:.3f}', '-i', str(surowy),
                   '-af', f'atempo={a.tempo}', '-ar', '44100', '-ac', '1', str(kawalek))
            d = dlugosc(kawalek)
            if i:
                lista.append(cisza)
                t += a.przerwa
            s['tekstOd'], s['tekstDo'] = round(t, 2), round(t + d, 2)
            lista.append(kawalek)
            t += d
        spis = Path(tmp, 'lista.txt')
        spis.write_text(''.join(f"file '{p}'\n" for p in lista))
        razem = Path(tmp, 'razem.wav')
        ffmpeg('-f', 'concat', '-safe', '0', '-i', str(spis), str(razem))
        filtr = []
        if a.lufs is not None:
            # loudnorm w dwóch przejściach: pomiar, potem liniowe wzmocnienie (bez zmiany dynamiki głosu)
            cel = f'I={a.lufs}:TP=-1.5:LRA=11'
            log = ffmpeg('-i', str(razem), '-af', f'loudnorm={cel}:print_format=json', '-f', 'null', '-')
            m = json.loads(log[log.rindex('{'):log.rindex('}') + 1])
            filtr = ['-af', f"loudnorm={cel}:measured_I={m['input_i']}:measured_TP={m['input_tp']}"
                            f":measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}"
                            f":offset={m['target_offset']}:linear=true", '-ar', '44100']
            print(f"Głośność lektora: {m['input_i']} LUFS → {a.lufs} LUFS")
        ffmpeg('-i', str(razem), *filtr, '-c:a', 'libmp3lame', '-b:a', '160k', str(katalog / 'lektor.mp3'))

    for i, s in enumerate(sceny):
        s['od'] = 0.0 if i == 0 else round(s['tekstOd'] - WYPRZEDZENIE, 2)
    for i, s in enumerate(sceny):
        s['do'] = sceny[i + 1]['od'] if i + 1 < len(sceny) else round(s['tekstDo'] + a.koniec, 2)
    dane['koniec'] = sceny[-1]['do']
    dane['lektor'] = 'lektor.mp3'
    dane['tempoLektora'] = a.tempo
    if a.lufs is not None:
        dane['glosnoscLektora'] = a.lufs
    (katalog / 'sceny.json').write_text(json.dumps(dane, ensure_ascii=False, indent=2) + '\n')
    print(f'lektor.mp3: {t:.1f} s mowy (tempo {a.tempo}, przerwa {a.przerwa} s), film {dane["koniec"]:.1f} s')


if __name__ == '__main__':
    main()
