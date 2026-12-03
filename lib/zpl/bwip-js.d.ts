// bwip-js nie wystawia typów dla rozwiązywania modułów bez warunku „browser”.
// Podgląd ZPL używa tylko bwipjs.raw() – typ jest zawężony w barcodes/matrix.ts.
declare module 'bwip-js';
