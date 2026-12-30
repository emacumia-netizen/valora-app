// AI Object Scanner (TensorFlow.js COCO-SSD) + Geolocation + Real Nearby Shops (Overpass API)

const OBJECT_CATALOG = {
  'cell phone': { it: 'Smartphone', category: 'Elettronica e telefonia', osmShops: 'mobile_phone|electronics|department_store', query: 'negozio telefonia elettronica' },
  'laptop': { it: 'Computer portatile', category: 'Informatica ed elettronica', osmShops: 'computer|electronics|department_store', query: 'negozio informatica elettronica' },
  'keyboard': { it: 'Tastiera', category: 'Informatica ed elettronica', osmShops: 'computer|electronics', query: 'negozio informatica' },
  'mouse': { it: 'Mouse', category: 'Informatica ed elettronica', osmShops: 'computer|electronics', query: 'negozio informatica' },
  'tv': { it: 'Televisore / Monitor', category: 'Elettronica', osmShops: 'electronics|appliance|department_store', query: 'negozio elettronica tv' },
  'remote': { it: 'Telecomando', category: 'Elettronica', osmShops: 'electronics|hardware', query: 'negozio elettronica' },
  'book': { it: 'Libro', category: 'Libreria e cartoleria', osmShops: 'books|stationery|newsagent', query: 'libreria' },
  'backpack': { it: 'Zaino', category: 'Borse, accessori e sport', osmShops: 'bag|sports|clothes|department_store', query: 'negozio zaini borse' },
  'handbag': { it: 'Borsa', category: 'Pelletteria e abbigliamento', osmShops: 'bag|clothes|fashion|department_store', query: 'negozio borse pelletteria' },
  'suitcase': { it: 'Valigia', category: 'Valigeria e viaggio', osmShops: 'bag|department_store|clothes', query: 'negozio valigie' },
  'umbrella': { it: 'Ombrello', category: 'Accessori e abbigliamento', osmShops: 'clothes|bag|department_store|variety_store', query: 'negozio accessori abbigliamento' },
  'tie': { it: 'Cravatta', category: 'Abbigliamento', osmShops: 'clothes|fashion|department_store', query: 'negozio abbigliamento' },
  'bottle': { it: 'Bottiglia / Bevanda', category: 'Supermercato e alimentari', osmShops: 'supermarket|convenience|beverages', query: 'supermercato alimentari' },
  'cup': { it: 'Tazza / Bicchiere', category: 'Casalinghi e cucina', osmShops: 'houseware|kitchen|department_store|supermarket', query: 'negozio casalinghi' },
  'wine glass': { it: 'Calice', category: 'Casalinghi e enoteca', osmShops: 'houseware|wine|department_store', query: 'negozio casalinghi' },
  'bowl': { it: 'Ciotola', category: 'Casalinghi', osmShops: 'houseware|kitchen|supermarket', query: 'negozio casalinghi' },
  'chair': { it: 'Sedia', category: 'Arredamento e casa', osmShops: 'furniture|interior_decoration|department_store', query: 'negozio arredamento' },
  'couch': { it: 'Divano', category: 'Arredamento', osmShops: 'furniture|interior_decoration', query: 'negozio divani arredamento' },
  'dining table': { it: 'Tavolo', category: 'Arredamento', osmShops: 'furniture|interior_decoration', query: 'negozio arredamento' },
  'bed': { it: 'Letto', category: 'Arredamento', osmShops: 'bed|furniture', query: 'negozio arredamento materassi' },
  'bicycle': { it: 'Bicicletta', category: 'Ciclismo e sport', osmShops: 'bicycle|sports', query: 'negozio biciclette' },
  'sports ball': { it: 'Pallone sportivo', category: 'Articoli sportivi', osmShops: 'sports|toys|department_store', query: 'negozio articoli sportivi' },
  'tennis racket': { it: 'Racchetta da tennis', category: 'Articoli sportivi', osmShops: 'sports', query: 'negozio sport tennis' },
  'skateboard': { it: 'Skateboard', category: 'Sport e tempo libero', osmShops: 'sports|toys', query: 'negozio sport skate' },
  'clock': { it: 'Orologio', category: 'Orologeria e casa', osmShops: 'watches|jewelry|houseware|department_store', query: 'orologeria gioielleria' },
  'vase': { it: 'Vaso', category: 'Casa e fioraio', osmShops: 'interior_decoration|florist|gift|houseware', query: 'negozio articoli casa' },
  'potted plant': { it: 'Pianta in vaso', category: 'Fioraio e giardinaggio', osmShops: 'florist|garden_centre', query: 'fioraio vivaio' },
  'scissors': { it: 'Forbici', category: 'Cartoleria e ferramenta', osmShops: 'stationery|hardware|supermarket', query: 'cartoleria ferramenta' },
  'teddy bear': { it: 'Peluche / Giocattolo', category: 'Giocattoli', osmShops: 'toys|gift|department_store', query: 'negozio giocattoli' },
  'hair drier': { it: 'Asciugacapelli', category: 'Elettrodomestici e bellezza', osmShops: 'electronics|appliance|cosmetics|chemist', query: 'negozio elettronica elettrodomestici' },
  'toothbrush': { it: 'Spazzolino', category: 'Igiene e farmacia', osmShops: 'chemist|supermarket|cosmetics', query: 'supermercato farmacia' },
  'microwave': { it: 'Forno a microonde', category: 'Elettrodomestici', osmShops: 'appliance|electronics|department_store', query: 'negozio elettrodomestici' },
  'oven': { it: 'Forno', category: 'Elettrodomestici', osmShops: 'appliance|electronics|kitchen', query: 'negozio elettrodomestici' },
  'toaster': { it: 'Tostapane', category: 'Elettrodomestici', osmShops: 'appliance|electronics|houseware', query: 'negozio elettrodomestici' },
  'refrigerator': { it: 'Frigorifero', category: 'Elettrodomestici', osmShops: 'appliance|electronics', query: 'negozio elettrodomestici' },
  'apple': { it: 'Mela / Frutta', category: 'Alimentari e ortofrutta', osmShops: 'greengrocer|supermarket|convenience', query: 'fruttivendolo supermercato' },
  'banana': { it: 'Banana / Frutta', category: 'Alimentari e ortofrutta', osmShops: 'greengrocer|supermarket|convenience', query: 'fruttivendolo supermercato' },
  'orange': { it: 'Arancia / Frutta', category: 'Alimentari e ortofrutta', osmShops: 'greengrocer|supermarket|convenience', query: 'fruttivendolo supermercato' },
  'pizza': { it: 'Pizza', category: 'Alimentari e gastronomia', osmShops: 'bakery|supermarket|convenience', query: 'pizzeria supermercato' },
  'cake': { it: 'Torta / Dolci', category: 'Pasticceria e alimentari', osmShops: 'pastry|bakery|confectionery|supermarket', query: 'pasticceria' }
};

const KEYWORD_RULES = [
  { regex: /smartphone|telefono|iphone|samsung|cuffie|auricolari|caricatore|tablet|ipad|pc|computer|laptop|monitor|tv|console|playstation|xbox|nintendo|fotocamera/i, category: 'Elettronica e telefonia', osmShops: 'electronics|mobile_phone|computer|department_store', query: 'negozio elettronica' },
  { regex: /scarpe|sneakers|stivali|ciabatte|sandali/i, category: 'Calzature', osmShops: 'shoes|sports|department_store', query: 'negozio scarpe' },
  { regex: /maglia|maglietta|pantaloni|jeans|giacca|vestito|felpa|cappotto|abbigliamento/i, category: 'Abbigliamento', osmShops: 'clothes|fashion|department_store', query: 'negozio abbigliamento' },
  { regex: /libro|libri|fumetto|quaderno|penna|diario|matita|cartoleria/i, category: 'Libreria e cartoleria', osmShops: 'books|stationery|newsagent', query: 'libreria cartoleria' },
  { regex: /zaino|borsa|valigia|portafoglio|cintura/i, category: 'Borse e pelletteria', osmShops: 'bag|clothes|department_store', query: 'negozio borse zaini' },
  { regex: /bici|bicicletta|monopattino|casco|pallone|pesi|palestra|sport|tappetino/i, category: 'Sport e ciclismo', osmShops: 'sports|bicycle', query: 'negozio articoli sportivi' },
  { regex: /profumo|crema|trucco|cosmetici|shampoo|sapone/i, category: 'Profumeria e cura persona', osmShops: 'perfumery|cosmetics|chemist', query: 'profumeria' },
  { regex: /occhiali|lenti/i, category: 'Ottica', osmShops: 'optician', query: 'ottico' },
  { regex: /orologio|anello|collana|bracciale|gioiello/i, category: 'Gioielleria e orologeria', osmShops: 'jewelry|watches', query: 'gioielleria orologeria' },
  { regex: /gioco|giocattolo|lego|peluche/i, category: 'Giocattoli', osmShops: 'toys|gift', query: 'negozio giocattoli' },
  { regex: /sedia|tavolo|lampada|cuscino|mobile|armadio|divano|tappeto/i, category: 'Arredamento e casa', osmShops: 'furniture|interior_decoration|houseware|lighting', query: 'negozio arredamento' },
  { regex: /pianta|fiori|vaso|terra/i, category: 'Fioraio e giardinaggio', osmShops: 'florist|garden_centre', query: 'fioraio vivaio' },
  { regex: /caffè|acqua|bottiglia|pasta|pane|latte|snack|cibo|frutta|biscotti/i, category: 'Supermercato e alimentari', osmShops: 'supermarket|convenience|bakery|greengrocer', query: 'supermercato' },
  { regex: /trapano|cacciavite|martello|lampadina|ferramenta|chiave/i, category: 'Ferramenta e bricolage', osmShops: 'hardware|doityourself', query: 'ferramenta bricolage' },
  { regex: /farmaco|medicina|cerotti|vitamine/i, category: 'Farmacia e parafarmacia', osmShops: 'chemist|medical_supply', query: 'farmacia' }
];

const SHOP_TYPE_IT = {
  electronics: 'Elettronica',
  mobile_phone: 'Telefonia',
  computer: 'Informatica',
  appliance: 'Elettrodomestici',
  department_store: 'Grande magazzino',
  supermarket: 'Supermercato',
  convenience: 'Alimentari',
  books: 'Libreria',
  stationery: 'Cartoleria',
  clothes: 'Abbigliamento',
  fashion: 'Moda',
  shoes: 'Calzature',
  bag: 'Pelletteria e borse',
  sports: 'Articoli sportivi',
  bicycle: 'Negozio bici',
  furniture: 'Arredamento',
  houseware: 'Casalinghi',
  interior_decoration: 'Decorazione casa',
  toys: 'Giocattoli',
  gift: 'Articoli da regalo',
  florist: 'Fioraio',
  garden_centre: 'Vivaio',
  hardware: 'Ferramenta',
  doityourself: 'Bricolage',
  perfumery: 'Profumeria',
  cosmetics: 'Cosmetici',
  chemist: 'Cura persona / Sanitaria',
  optician: 'Ottico',
  jewelry: 'Gioielleria',
  watches: 'Orologeria',
  bakery: 'Panificio',
  pastry: 'Pasticceria',
  greengrocer: 'Ortofrutta',
  variety_store: 'Bazar / Emporio'
};

let cocoModelPromise = null;
let loadedScripts = false;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      resolve();
      return;
    }
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Impossibile caricare ${src}`));
    document.head.appendChild(s);
  });
}

async function ensureModelLoaded(onStatus) {
  if (!cocoModelPromise) {
    cocoModelPromise = (async () => {
      if (!loadedScripts) {
        onStatus?.('Caricamento motore AI...');
        await loadScript('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.20.0/dist/tf.min.js');
        await loadScript('https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js');
        loadedScripts = true;
      }
      onStatus?.('Preparazione riconoscimento oggetti...');
      if (!window.cocoSsd) throw new Error('Modello COCO-SSD non disponibile');
      return window.cocoSsd.load({ base: 'lite_mobilenet_v2' });
    })().catch((err) => {
      cocoModelPromise = null;
      throw err;
    });
  }
  return cocoModelPromise;
}

export function classifyObjectName(rawName, isCocoClass = false) {
  const cleaned = String(rawName || '').trim();
  const lower = cleaned.toLowerCase();

  if (isCocoClass && OBJECT_CATALOG[lower]) {
    const entry = OBJECT_CATALOG[lower];
    return {
      itemName: entry.it,
      category: entry.category,
      osmShops: entry.osmShops,
      mapsQuery: `${entry.it} ${entry.query}`
    };
  }

  for (const rule of KEYWORD_RULES) {
    if (rule.regex.test(cleaned)) {
      return {
        itemName: capitalizeFirst(cleaned),
        category: rule.category,
        osmShops: rule.osmShops,
        mapsQuery: `${cleaned} ${rule.query}`
      };
    }
  }

  return {
    itemName: capitalizeFirst(cleaned || 'Oggetto'),
    category: 'Negozi e grandi magazzini',
    osmShops: 'department_store|variety_store|supermarket|electronics|gift',
    mapsQuery: `negozio ${cleaned}`
  };
}

function capitalizeFirst(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export async function detectObjectInMedia(mediaElement, onStatus) {
  const model = await ensureModelLoaded(onStatus);
  onStatus?.('Riconoscimento oggetto in corso...');
  const predictions = await model.detect(mediaElement, 6, 0.35);

  // Filter out "person" if there is any other object detected
  const nonPerson = predictions.filter((p) => p.class !== 'person');
  const ranked = nonPerson.length > 0 ? nonPerson : predictions;

  if (!ranked.length) {
    return null;
  }

  const best = ranked[0];
  const mapped = classifyObjectName(best.class, true);
  return {
    ...mapped,
    rawClass: best.class,
    confidence: Math.round(best.score * 100),
    bbox: best.bbox,
    allPredictions: ranked
  };
}

export function drawBoundingBox(canvas, mediaEl, bbox, label) {
  if (!canvas || !mediaEl || !bbox) return;
  const rect = mediaEl.getBoundingClientRect();
  const width = rect.width || 320;
  const height = rect.height || 240;
  canvas.width = width;
  canvas.height = height;
  canvas.classList.remove('hidden');

  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, width, height);

  const naturalW = mediaEl.videoWidth || mediaEl.naturalWidth || width;
  const naturalH = mediaEl.videoHeight || mediaEl.naturalHeight || height;

  // object-fit: cover scale calculation
  const scale = Math.max(width / naturalW, height / naturalH);
  const offsetX = (width - naturalW * scale) / 2;
  const offsetY = (height - naturalH * scale) / 2;

  const [bx, by, bw, bh] = bbox;
  const x = bx * scale + offsetX;
  const y = by * scale + offsetY;
  const w = bw * scale;
  const h = bh * scale;

  ctx.strokeStyle = '#34D399';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(x, y, w, h, 10) : ctx.rect(x, y, w, h);
  ctx.stroke();

  if (label) {
    ctx.font = '600 13px Inter, -apple-system, sans-serif';
    const textW = ctx.measureText(label).width;
    const tagX = Math.max(8, Math.min(x, width - textW - 24));
    const tagY = Math.max(26, y - 8);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(tagX, tagY - 20, textW + 16, 24, 8) : ctx.rect(tagX, tagY - 20, textW + 16, 24);
    ctx.fill();
    ctx.fillStyle = '#34D399';
    ctx.fillText(label, tagX + 8, tagY - 4);
  }
}

// ==================== GEOLOCATION & NEARBY SHOPS ====================

export function requestBrowserLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocalizzazione non supportata dal browser'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        let label = `${lat.toFixed(3)}, ${lon.toFixed(3)}`;
        try {
          const rev = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=13&accept-language=it`
          );
          if (rev.ok) {
            const data = await rev.json();
            const addr = data.address || {};
            label = addr.city || addr.town || addr.village || addr.municipality || addr.county || label;
          }
        } catch {
          // keep coordinate label
        }
        resolve({ lat, lon, label });
      },
      (err) => {
        if (err.code === 1) reject(new Error('Permesso posizione negato'));
        else if (err.code === 2) reject(new Error('Posizione non disponibile'));
        else reject(new Error('Timeout nel rilevamento posizione'));
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  });
}

export async function geocodeCity(cityQuery) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&accept-language=it&q=${encodeURIComponent(cityQuery)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Servizio ricerca città non raggiungibile');
  const results = await res.json();
  if (!results || !results.length) throw new Error('Città non trovata');
  const hit = results[0];
  const shortLabel = (hit.display_name || cityQuery).split(',')[0].trim();
  return {
    lat: parseFloat(hit.lat),
    lon: parseFloat(hit.lon),
    label: shortLabel
  };
}

function haversineMeters(lat1, lon1, lat2, lon2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatDistance(meters) {
  if (meters < 1000) return `${Math.round(meters / 10) * 10} m`;
  return `${(meters / 1000).toFixed(1).replace('.', ',')} km`;
}

async function queryOverpass(lat, lon, osmShopsRegex, radiusMeters) {
  const query = `[out:json][timeout:12];
(
  node["shop"~"^(${osmShopsRegex})$"](around:${radiusMeters},${lat},${lon});
  way["shop"~"^(${osmShopsRegex})$"](around:${radiusMeters},${lat},${lon});
);
out center 25;`;

  const endpoints = [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter'
  ];

  let lastErr = null;
  for (const endpoint of endpoints) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 11000);
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal
      });
      clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        return data.elements || [];
      }
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Servizio mappe temporaneamente occupato');
}

export async function findNearbyStores(lat, lon, osmShopsRegex) {
  let elements = await queryOverpass(lat, lon, osmShopsRegex, 3500);
  if (elements.length < 3) {
    try {
      elements = await queryOverpass(lat, lon, osmShopsRegex, 12000);
    } catch {
      // keep initial results if expanded search fails
    }
  }

  const seen = new Set();
  const stores = [];

  for (const el of elements) {
    const tags = el.tags || {};
    const name = tags.name || tags.brand;
    if (!name) continue;

    const sLat = el.lat ?? el.center?.lat;
    const sLon = el.lon ?? el.center?.lon;
    if (sLat == null || sLon == null) continue;

    const dedupeKey = `${name.toLowerCase()}-${sLat.toFixed(3)}-${sLon.toFixed(3)}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const dist = haversineMeters(lat, lon, sLat, sLon);
    const street = [tags['addr:street'], tags['addr:housenumber']].filter(Boolean).join(' ');
    const city = tags['addr:city'] || '';
    const address = [street, city].filter(Boolean).join(', ') || 'Indirizzo disponibile su mappa';
    const shopType = SHOP_TYPE_IT[tags.shop] || 'Negozio';

    stores.push({
      id: el.id,
      name,
      shopType,
      address,
      openingHours: tags.opening_hours || '',
      lat: sLat,
      lon: sLon,
      distanceMeters: dist,
      distanceText: formatDistance(dist)
    });
  }

  stores.sort((a, b) => a.distanceMeters - b.distanceMeters);
  return stores.slice(0, 10);
}
