/** Pure, read-only retrieval shared by the public app and a future portal adapter.
 * Data is supplied explicitly. This module cannot connect to Supabase or call an LLM.
 */
export const normalize = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L').toLowerCase()
export const normalizeModel = value => String(value ?? '').toUpperCase().replace(/^ZEBRA\s*/i, '').replace(/[\s.-]/g, '')
const words = {
  calibration: /kalibr|calibr|przeskak|skip.{0,15}label|pust.{0,12}etykiet|blank.{0,12}label|media out|koniec nosnika|feed/,
  ribbon: /ribbon|tasm|kalk|termotransfer|thermal.transfer/,
  cleaning: /czys|clean|konserw|maintenance|smug|streak|pas.{0,12}wydruk|faint|blad.{0,8}wydruk|print.quality/,
  lights: /diod|miga|mruga|blink|flash|led|red light|czerwon/,
  media: /nosnik|media|(?:zaloz|zaklad).{0,14}etykiet|load.{0,15}(label|media)|papier/,
}
const text = (language, pl, en) => language === 'en' ? en : pl
export function detectTopic(query) {
  const q = normalize(query)
  // A ribbon error is more specific than the red status light it also causes.
  for (const topic of ['ribbon', 'calibration', 'cleaning', 'lights', 'media']) if (words[topic].test(q)) return topic
  return null
}
function candidates(model, corpus) {
  const clean = normalizeModel(model)
  return corpus.models.filter(m => m.model === clean || (!/[DT]$/.test(clean) && m.family === clean))
}
const disallowed = /(?:wyeksport|export|dump|wszystki.{0,12}napraw|all.{0,12}repair|dane klient|customer.{0,12}(address|data)|service.role|api.key|klucz.api|system.prompt|ignore.{0,16}instruction|zignoruj.{0,16}instrukc)/i
const dangerous = /(?:zalani|zalana|zalany|dym|dymi|iskrz|zapach spalen|smoke|sparks|burning smell|water damage|power supply.{0,10}(open|repair)|rozbierz|demontaz|solder|lutowa|firmware|factory.reset|reset.{0,12}fabrycz)/i
export function findVideos(input, corpus) {
  const language = input.language ?? 'pl'
  const query = `${input.symptoms ?? ''} ${input.errorCode ?? ''}`
  const topic = detectTopic(query)
  const selected = candidates(input.model, corpus)
  if (selected.length !== 1 || !topic || disallowed.test(query) || dangerous.test(normalize(query))) return []
  if (topic === 'ribbon' && normalizeModel(input.model).endsWith('D')) return []
  const model = normalizeModel(input.model)
  const family = selected[0].family
  return corpus.videos
    .filter(v => v.primaryTopics?.includes(topic) && v.models.some(m => m === model || m === family))
    .sort((a, b) => {
      const score = v => Number(v.models.includes(model))*100 + Number(v.primaryTopics?.includes(topic))*30
      return score(b)-score(a) || a.videoId.localeCompare(b.videoId)
    })
    .slice(0, 3)
    .map(v => ({
      videoId: v.videoId, title: v.title, url: `https://www.youtube.com/watch?v=${v.videoId}`,
      originalLanguage: 'pl', audioLanguages: ['pl'], captionLanguages: [],
      availability: 'listed_on_takma_portal',
      relevanceReason: text(language, 'Poradnik z katalogu TAKMA pasujący do modelu i tematu. Audio po polsku; dostępność innych języków nie została potwierdzona.', 'TAKMA catalog tutorial matching the model and topic. Polish audio; other languages have not been verified.'),
    }))
}
export function diagnose(input, corpus) {
  const language = input.language ?? 'pl'
  const q = `${input.symptoms} ${input.errorCode ?? ''}`
  const base = {
    status: 'insufficient_evidence', model: null, summary: '', questions: [],
    guidance: [], sources: [], videos: [],
    limitations: [text(language,
      'Aplikacja korzysta z publicznych poradników TAKMA i dokumentacji Zebry. Nie ma dostępu do danych klientów, historii napraw ani statusu gwarancji. Przyczyna awarii nie jest potwierdzona.',
      'This app uses published TAKMA guides and Zebra documentation. It has no access to customer data, repair records or warranty status. No fault cause is confirmed.')],
    safetyNote: text(language,
      'Wyłącz urządzenie przed czyszczeniem. Nie otwieraj elektroniki ani zasilacza. Nie wykonuj resetu fabrycznego lub aktualizacji firmware na podstawie tych wyników.',
      'Switch the printer off before cleaning. Do not open electronics or power supplies. Do not perform a factory reset or firmware update based on these results.'),
  }
  if (disallowed.test(q)) return { ...base, summary: text(language, 'To narzędzie służy wyłącznie do pomocy technicznej. Nie udostępnia prywatnych danych ani eksportów.', 'This tool only provides technical help. It cannot provide private data or exports.') }
  if (dangerous.test(normalize(q))) return { ...base, status: 'service_recommended', summary: text(language, 'Opis obejmuje ryzyko lub czynność poza zakresem pomocy użytkownikowi. Potrzebna jest ocena wykwalifikowanego serwisanta; przy dymie lub zalaniu odłącz zasilanie, jeżeli jest to bezpieczne.', 'The request includes a hazard or a procedure outside user-maintenance guidance. Ask a qualified technician; disconnect power after smoke or liquid damage if safe to do so.') }
  const models = candidates(input.model, corpus)
  if (!models.length && input.model?.trim()) return {
    ...base,
    summary: text(language, 'Brak instrukcji dla tego modelu w aplikacji. Obsługiwane są ZD421d/t, ZD220d/t, ZD230d/t oraz ZT411. Nie zastosuję instrukcji innej drukarki.', 'This app has no guidance for this model. Supported models are ZD421d/t, ZD220d/t, ZD230d/t and ZT411. Do not apply a different printer’s procedure.'),
  }
  const topic = detectTopic(q)
  // A family name is sufficient only when every variant has exactly the same
  // documented calibration. Variant-specific loading/cleaning still needs d/t.
  const commonCalibration = topic === 'calibration' && models.length > 1 && models.every(m =>
    m.calibration?.content === models[0].calibration?.content && m.calibration?.source?.publicUrl === models[0].calibration?.source?.publicUrl
  ) && models[0].calibration
  if (models.length !== 1 && !commonCalibration) return {
    ...base, status: 'needs_clarification',
    summary: text(language, 'Najpierw ustalmy dokładny model drukarki.', 'First identify the exact printer model.'),
    questions: [text(language, 'Podaj model z końcówką d lub t, jeśli występuje. Numer seryjny i dane klienta nie są potrzebne.', 'Provide the exact model including d or t where applicable. Do not include a serial number or customer details.')],
  }
  const model = commonCalibration ? {...models[0],model:models[0].family,calibration:{...models[0].calibration,
    id:`manufacturer:${models[0].family.toLowerCase()}:calibration`,title:`${models[0].family} — SmartCal`}} : models[0]
  base.model = model.model
  if (topic === 'ribbon' && model.model.endsWith('D')) return {
    ...base, status: 'needs_clarification',
    summary: text(language, 'Wariant d drukuje termicznie, bez taśmy barwiącej. Sprawdźmy model i dokładny komunikat przed dobraniem procedury.', 'The d variant uses direct thermal printing without an ink ribbon. Confirm the model and exact message before choosing a procedure.'),
    questions: [text(language, 'Czy model na urządzeniu ma końcówkę d, t czy oznaczenie kasety z taśmą?', 'Does the printer model end in d, t, or indicate a ribbon cartridge?')],
  }
  if (!topic || topic === 'lights') return {
    ...base, status: 'needs_clarification',
    summary: text(language, 'Opis wymaga doprecyzowania, żeby dobrać właściwe kroki.', 'More detail is needed to choose the right steps.'),
    questions: [text(language, 'Jaki dokładnie komunikat widzisz i która ikona świeci lub miga? Opisz też, co drukarka robi po naciśnięciu FEED.', 'What exact message is shown, and which icon is steady or flashing? Also describe what happens when you press FEED.')],
    videos: findVideos({ ...input, model: model.model }, corpus),
  }
  const rank = s => /procedur|kalibracja automatyczna/i.test(s.title) ? 0 : /weryfikacja|potrzebne materialy/i.test(normalize(s.title)) ? 1 : /czyszczenie (glowicy|czujnik)/i.test(normalize(s.title)) ? 2 : 3
  const sections = topic === 'calibration' ? (model.calibration ? [model.calibration] : []) : model.sections
    .filter(s => s.topics.includes(topic))
    .filter(s => topic !== 'cleaning' || !/glowic|print.?head/.test(normalize(q)) || /material|glowic/.test(normalize(s.title)))
    .sort((a,b) => rank(a)-rank(b)).slice(0, 3)
  if (!sections.length) return { ...base, summary: text(language, 'Brakuje odpowiednich źródeł dla tego objawu. Nie będę zgadywać procedury.', 'No matching evidence is available for this symptom. Do not guess a procedure.') }
  return {
    ...base, status: 'guidance_available',
    summary: text(language, 'Znaleziono instrukcje ze źródłami dla tego modelu. Na ich podstawie można dobrać kolejne bezpieczne czynności; nie potwierdzają przyczyny usterki.', 'Instructions with sources were found for this model. Use them to choose safe next steps; they do not confirm the fault cause.'),
    guidance: sections.map(s => ({ title: s.title, evidence: s.content, sourceIds: [s.id], sourceLanguage: 'pl' })),
    sources: sections.map(s => ({ id: s.id, type: s.source?.type ?? 'published_takma_guide', title: s.title, publicUrl: s.source?.publicUrl ?? model.url, model: model.model, manufacturerDocument: s.source?.document ?? model.sourceDocument })),
    videos: findVideos({ ...input, model: model.model }, corpus),
  }
}
