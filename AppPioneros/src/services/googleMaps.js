const SCRIPT_ATTR = 'data-app-pioneros-gmaps';
const CALLBACK_NAME = '__appPionerosGmReady';
const SCRIPT_TIMEOUT_MS = 15000;

let loadPromise = null;

/**
 * Obtiene la API key de Google Maps desde las variables de entorno de Vite.
 * @returns {string}
 */
export function getGoogleMapsApiKey() {
  return String(import.meta.env.VITE_GOOGLE_MAPS_KEY || '').trim();
}

/**
 * Indica si existe una API key de Google Maps configurada.
 * @returns {boolean}
 */
export function hasGoogleMapsKey() {
  return Boolean(getGoogleMapsApiKey());
}

async function resolveLibraries() {
  const googleMaps = window.google?.maps;
  if (!googleMaps || typeof googleMaps.importLibrary !== 'function') {
    throw new Error('Google Maps JS API no inicializó correctamente.');
  }

  const [mapsLib, placesLib] = await Promise.all([
    googleMaps.importLibrary('maps'),
    googleMaps.importLibrary('places'),
  ]);

  return {
    googleMaps,
    mapsLib,
    placesLib,
  };
}

function loadBootstrapScript(apiKey) {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      reject(new Error('Google Maps solo está disponible en el navegador.'));
      return;
    }

    if (typeof window.google?.maps?.importLibrary === 'function') {
      resolve();
      return;
    }

    // Limpia un script previo fallido antes de reintentar
    const staleScript = document.querySelector(`script[${SCRIPT_ATTR}="true"]`);
    if (staleScript) {
      staleScript.remove();
    }

    let settled = false;
    let timeoutId = null;
    const prevAuthFailure = window.gm_authFailure;

    const cleanup = () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      if (window[CALLBACK_NAME]) {
        try {
          delete window[CALLBACK_NAME];
        } catch {
          window[CALLBACK_NAME] = undefined;
        }
      }
      window.gm_authFailure = prevAuthFailure;
    };

    const fail = (message, scriptEl) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (scriptEl && scriptEl.parentNode) {
        scriptEl.remove();
      }
      reject(new Error(message));
    };

    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey
    )}&loading=async&language=es&region=CL&callback=${CALLBACK_NAME}`;
    script.async = true;
    script.defer = true;
    script.setAttribute(SCRIPT_ATTR, 'true');

    window[CALLBACK_NAME] = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve();
    };

    window.gm_authFailure = () => {
      if (typeof prevAuthFailure === 'function') {
        try {
          prevAuthFailure();
        } catch {
          // Ignora errores de handlers previos
        }
      }
      fail('Error de autenticación con Google Maps. Revisa los permisos de la API key.', script);
    };

    script.onerror = () => {
      fail('No se pudo cargar Google Maps. Revisa tu conexión a internet.', script);
    };

    timeoutId = setTimeout(() => {
      fail('Tiempo de espera agotado al cargar Google Maps.', script);
    }, SCRIPT_TIMEOUT_MS);

    document.head.appendChild(script);
  });
}

/**
 * Carga Google Maps JS API (loading=async + callback global) e importa `maps` y `places`.
 * Si falla por red/timeout/auth, limpia la promesa cacheada para permitir reintento.
 * @returns {Promise<{ googleMaps: typeof google.maps, mapsLib: any, placesLib: any }>}
 */
export function loadGoogleMaps() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Maps solo está disponible en el navegador.'));
  }

  if (typeof window.google?.maps?.importLibrary === 'function') {
    if (!loadPromise) {
      loadPromise = resolveLibraries().catch((err) => {
        loadPromise = null;
        throw err;
      });
    }
    return loadPromise;
  }

  if (loadPromise) {
    return loadPromise;
  }

  const apiKey = getGoogleMapsApiKey();
  if (!apiKey) {
    return Promise.reject(new Error('Falta configurar VITE_GOOGLE_MAPS_KEY para cargar Google Maps.'));
  }

  loadPromise = loadBootstrapScript(apiKey)
    .then(() => resolveLibraries())
    .catch((err) => {
      loadPromise = null;
      throw err;
    });

  return loadPromise;
}

/**
 * Crea un token de sesión de Autocomplete (New) para agrupar pulsaciones en una sola sesión.
 * @param {any} placesLib
 */
export function createAutocompleteSessionToken(placesLib) {
  if (!placesLib?.AutocompleteSessionToken) return null;
  return new placesLib.AutocompleteSessionToken();
}

/**
 * Obtiene sugerencias de direcciones en Chile usando Places API (New).
 * @param {string} input
 * @param {any} [sessionToken]
 * @returns {Promise<Array<{ placeId: string, mainText: string, secondaryText: string, fullText: string, prediction: any }>>}
 */
export async function fetchChileAddressSuggestions(input, sessionToken) {
  const cleanInput = String(input || '').trim();
  if (!cleanInput) return [];

  const { placesLib } = await loadGoogleMaps();
  if (!placesLib?.AutocompleteSuggestion?.fetchAutocompleteSuggestions) {
    return [];
  }

  const request = {
    input: cleanInput,
    includedRegionCodes: ['cl'],
    language: 'es',
  };

  if (sessionToken) {
    request.sessionToken = sessionToken;
  }

  const response = await placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions(request);
  const rawList = Array.isArray(response?.suggestions) ? response.suggestions : [];

  return rawList
    .map((item) => item?.placePrediction)
    .filter(Boolean)
    .map((prediction) => {
      const fullText = prediction.text?.text || '';
      const mainText = prediction.mainText?.text || fullText;
      const secondaryText = prediction.secondaryText?.text || '';
      return {
        placeId: prediction.placeId || fullText,
        mainText,
        secondaryText,
        fullText,
        prediction,
      };
    });
}

/**
 * Obtiene dirección formateada y coordenadas exactas pidiendo ESTRICTAMENTE
 * `['formattedAddress', 'location']` (SKU Place Details Essentials: 10.000 gratis/mes).
 * @param {any} prediction
 * @returns {Promise<{ address: string, lat: number, lng: number } | null>}
 */
export async function fetchAddressPlaceDetails(prediction) {
  if (!prediction || typeof prediction.toPlace !== 'function') {
    return null;
  }

  const place = prediction.toPlace();
  await place.fetchFields({ fields: ['formattedAddress', 'location'] });

  const loc = place.location;
  const lat = typeof loc?.lat === 'function' ? loc.lat() : Number(loc?.lat);
  const lng = typeof loc?.lng === 'function' ? loc.lng() : Number(loc?.lng);

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }

  return {
    address: place.formattedAddress || prediction.text?.text || '',
    lat: Number(lat.toFixed(6)),
    lng: Number(lng.toFixed(6)),
  };
}

/**
 * Busca una dirección en Chile con Places API (New) Text Search (reemplazo de Nominatim).
 * @param {string} query
 * @returns {Promise<{ address: string, lat: number, lng: number } | null>}
 */
export async function searchChileAddress(query) {
  const cleanQuery = String(query || '').trim();
  if (!cleanQuery) return null;

  const { placesLib } = await loadGoogleMaps();
  if (!placesLib?.Place?.searchByText) {
    return null;
  }

  const response = await placesLib.Place.searchByText({
    textQuery: cleanQuery,
    fields: ['formattedAddress', 'location'],
    region: 'cl',
    language: 'es',
    maxResultCount: 1,
  });

  const first = response?.places?.[0];
  if (!first?.location) return null;

  const loc = first.location;
  const lat = typeof loc.lat === 'function' ? loc.lat() : Number(loc.lat);
  const lng = typeof loc.lng === 'function' ? loc.lng() : Number(loc.lng);

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }

  return {
    address: first.formattedAddress || cleanQuery,
    lat: Number(lat.toFixed(6)),
    lng: Number(lng.toFixed(6)),
  };
}
