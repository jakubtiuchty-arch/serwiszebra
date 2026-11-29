/** Przykładowe etykiety (dane fikcyjne). */
export interface Example {
  id: string;
  nazwa: string;
  /** Rozmiar etykiety w calach. */
  szer: number;
  wys: number;
  zpl: string;
}

export const EXAMPLES: Example[] = [
  {
    id: 'wysylka',
    nazwa: 'Etykieta wysyłkowa 4×6″',
    szer: 4,
    wys: 6,
    zpl: `^XA
^CI28
^FX Nagłówek: czarny pasek z białym tekstem (FR = negatyw)
^FO0,0^GB812,110,110^FS
^FO40,28^A0N,60,60^FR^FDPRZESYŁKA KURIERSKA^FS

^FX Nadawca
^FO40,140^A0N,26,26^FDNADAWCA^FS
^FO40,175^A0N,30,30^FDFirma Przykładowa sp. z o.o.^FS
^FO40,210^A0N,30,30^FDul. Magazynowa 1, 00-001 Warszawa^FS
^FO0,260^GB812,3,3^FS

^FX Odbiorca w bloku tekstu (FB) z zawijaniem wierszy
^FO40,285^A0N,26,26^FDODBIORCA^FS
^FO40,320^A0N,48,48^FB730,3,6,L^FDJan Kowalski\\&ul. Polna 12/3\\&31-000 Kraków^FS
^FO0,500^GB812,3,3^FS

^FX Kod przesyłki: Code 128
^BY3,3,160
^FO70,540^BCN,160,Y,N,N,A^FDPL1234567890^FS

^FX QR z numerem przesyłki i ramka z wagą
^FO40,780^BQN,2,6^FDQA,https://www.serwis-zebry.pl^FS
^FO380,800^GB390,170,4,B,2^FS
^FO410,830^A0N,34,34^FDWaga:^FS
^FO410,880^A0N,64,64^FD2,5 kg^FS

^FX Stopka z numeracją paczek
^FO0,1040^GB812,3,3^FS
^FO40,1080^A0N,40,40^FDPaczka 1/1^FS
^FO500,1070^BXN,6,200^FDPL1234567890^FS
^XZ`,
  },
  {
    id: 'hello',
    nazwa: 'Hello World',
    szer: 2.25,
    wys: 1.25,
    zpl: '^XA^FO50,50^A0N,40,40^FDHello World^FS^XZ',
  },
  {
    id: 'magazyn',
    nazwa: 'Etykieta magazynowa (Code 128)',
    szer: 2.25,
    wys: 1.25,
    zpl: `^XA
^FO30,30^GB400,200,2^FS
^FO60,45^A0N,30,30^FDLOKALIZACJA: A-15-3^FS
^FO60,100^BCN,80,Y,N,N^FD123456789012^FS
^XZ`,
  },
  {
    id: 'code39',
    nazwa: 'Code 39',
    szer: 2.25,
    wys: 1.25,
    zpl: '^XA^FO40,40^B3N,N,100,Y,N^FD12345678^FS^XZ',
  },
  {
    id: 'ean13',
    nazwa: 'EAN-13',
    szer: 2.25,
    wys: 1.25,
    zpl: '^XA^FO110,40^BEN,100,Y,N^FD590123412345^FS^XZ',
  },
  {
    id: 'qr',
    nazwa: 'Kod QR',
    szer: 2.25,
    wys: 1.25,
    zpl: `^XA
^FO30,40^A0N,30,30^FDSkanuj:^FS
^FO220,10^BQN,2,5^FDQA,https://www.serwis-zebry.pl^FS
^XZ`,
  },
  {
    id: 'seria',
    nazwa: 'Numeracja ^SN + ^PQ (5 etykiet)',
    szer: 2.25,
    wys: 0.75,
    zpl: `^XA
^FO40,45^A0N,50,50^FDNumer:^FS
^FO230,45^A0N,50,50^SN001,1,Y^FS
^PQ5
^XZ`,
  },
  {
    id: 'szablon',
    nazwa: 'Szablon ^DF / ^XF',
    szer: 2.25,
    wys: 1.25,
    zpl: `^XA
^DFE:SZABLON.ZPL^FS
^FO30,30^GB400,200,2^FS
^FO60,45^A0N,30,30^FN1^FS
^FO60,100^BCN,80,Y,N,N^FN2^FS
^XZ

^XA
^XFE:SZABLON.ZPL^FS
^FN1^FDLOKALIZACJA: B-07-1^FS
^FN2^FD590123456789^FS
^XZ`,
  },
  {
    id: 'kody2d',
    nazwa: 'Kody 2D: QR, DataMatrix, PDF417',
    szer: 4,
    wys: 3,
    zpl: `^XA
^CF0,28
^FO40,30^FDQR^FS
^FO30,60^BQN,2,5^FDQA,serwis-zebry.pl^FS
^FO300,30^FDDataMatrix^FS
^FO300,70^BXN,8,200^FDTAKMA-12345^FS
^FO520,30^FDPDF417^FS
^BY2
^FO520,70^B7N,4,3,3,,N^FDZPL PDF417^FS
^FO40,330^FDEAN-8:^FS
^FO160,320^B8N,80,Y,N^FD5901234^FS
^XZ`,
  },
  {
    id: 'grafika',
    nazwa: 'Grafika: ramki, okręgi, linie, ^GF',
    szer: 4,
    wys: 3,
    zpl: `^XA
^FO30,30^GB300,150,6,B,3^FS
^FO360,30^GC150,6^FS
^FO560,30^GE220,150,6^FS
^FO30,220^GD300,150,8,B,R^FS
^FO360,220^GB200,150,150^FS
^FO380,270^A0N,50,50^FR^FDNEGATYW^FS
^FX Grafika 64×64 z kompresją Zebra (przecinek, dwukropek)
^FO640,240^GFA,512,512,8,,000000FFFF,000007FFFFE0,00001FFFFFF8,00007FE007FE,0001FE00007F80,0003F000000FC0,000FC0000003F0,001F80000001F8,003E000000007C,007C000000003E,00F8000000001F,01F0000000000F8001E000000000078003C00000000003C007800000000001E0:0F000400002000F00E003F8001FC00701E007FC003FE00781C007FC003FE00383C007FC003FE003C3C00FFE007FF003C38007FC003FE001C78007FC003FE001E:78003F8001FC001E700004000020000E700000000000000E::::::::780000000000001E::3803C0000003C01C3C01E0000007803C3C01F000000F803C1C00F000000F00381E00F800001F00780E007C00003E00700F003F0000FC00F007801F8001F801E007800FF00FF001E003C007FFFFE003C001E001FFFF80078001F0007FFE000F8000F8000FF0001F,007C000000003E,003E000000007C,001F80000001F8,000FC0000003F0,0003F000000FC0,0001FE00007F80,00007FE007FE,00001FFFFFF8,000007FFFFE0,000000FFFF,,^FS
^XZ`,
  },
];
