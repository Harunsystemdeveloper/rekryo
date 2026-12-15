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

// Vems uppgifter som ligger i webbläsaren. Loggas någon annan in, till exempel efter att den
// förra sessionen gått ut utan utloggning på en delad dator, rensas den förras uppgifter.
const OWNER_KEY = 'rekryo:local-owner'

export function claimLocalData(userId: string) {
  try {
    const owner = localStorage.getItem(OWNER_KEY)
    if (owner && owner !== userId) clearPersonalLocalData()
    localStorage.setItem(OWNER_KEY, userId)
  } catch {
    // Lagringen kan vara avstängd i webbläsaren
  }
}

export function clearPersonalLocalData() {
  try {
    clear(localStorage)
    clear(sessionStorage)
    localStorage.removeItem(OWNER_KEY)
  } catch {
    // Lagringen kan vara avstängd i webbläsaren; då finns inget att rensa
  }
}
