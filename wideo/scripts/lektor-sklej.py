"""Sklejenie kilku nagrań lektora (eleven_multilingual_v2, po 5 scen) w lektor-surowy.mp3.

Między nagraniami 1,5 s ciszy, tak że lektor-tempo.py znajduje granice scen tak samo jak
przerwy <break time="1.8s" /> w środku nagrań.

Użycie: python3 scripts/lektor-sklej.py blady-wydruk n1.mp3 n2.mp3 n3.mp3
Potem:  python3 scripts/lektor-tempo.py blady-wydruk --tempo 1.2 --lufs -14  (1,33× było „za szybko”)
"""
import importlib.util
import sys
import tempfile
from pathlib import Path

WIDEO = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('tempo', WIDEO / 'scripts/lektor-tempo.py')
tempo = importlib.util.module_from_spec(spec)
spec.loader.exec_module(tempo)

PAUZA = 1.5


def main() -> None:
    film, *nagrania = sys.argv[1:]
    surowy = WIDEO.parent / 'docs/youtube' / film / 'lektor-surowy.mp3'
    with tempfile.TemporaryDirectory() as tmp:
        cisza = Path(tmp, 'cisza.wav')
        tempo.ffmpeg('-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', str(PAUZA), str(cisza))
        lista = []
        for i, plik in enumerate(nagrania):
            wav = Path(tmp, f'{i:02d}.wav')
            tempo.ffmpeg('-i', plik, '-ar', '44100', '-ac', '1', str(wav))
            if lista:
                lista.append(cisza)
            lista.append(wav)
        spis = Path(tmp, 'lista.txt')
        spis.write_text(''.join(f"file '{p}'\n" for p in lista))
        tempo.ffmpeg('-f', 'concat', '-safe', '0', '-i', str(spis), '-c:a', 'libmp3lame', '-b:a', '192k', str(surowy))
    print(f'{surowy.name}: {len(nagrania)} nagrania, {tempo.dlugosc(surowy):.1f} s')


if __name__ == '__main__':
    main()
