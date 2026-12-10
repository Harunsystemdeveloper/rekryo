// Uppgifter om den inloggade som sparas i webbläsaren och inte hos oss. De ska bort vid
// utloggning och kontoradering: på en delad dator kunde nästa person annars läsa
// karriärcoachens samtal, där CV-uppgifter och ansökningar förekommer.
// Tema, cookieval och introduktionsguiden gäller webbläsaren, inte personen, och ligger kvar.

const PERSONAL_PREFIXES = ['rekryo:coach:', 'rekryo:notiser-sedda:', 'rekryo:af-scores']

function clear(storage: Storage) {
  const keys: string[] = []
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i)
    if (key && PERSONAL_PREFIXES.some(p => key.startsWith(p))) keys.push(key)
  }
  keys.forEach(k => storage.removeItem(k))
}

export function clearPersonalLocalData() {
  try {
    clear(localStorage)
    clear(sessionStorage)
  } catch {
    // Lagringen kan vara avstängd i webbläsaren; då finns inget att rensa
  }
}
