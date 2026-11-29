import * as turf from '@turf/turf';
import type { Map as MapLibreMap } from 'maplibre-gl';

/**
 * Datos geográficos exactos (OpenStreetMap / Estación Central, Santiago de Chile)
 * para la Parte 2 del video ENDIRA (`Scene07_MapaRuta`):
 * - Origen: Las Catalpas 99 / Las Violetas — Plaza El Cristo (GGSS Santa Isabel de Hungría)
 * - Ruta exacta: 2.99 km (~3.0 km, 7 min) por Las Violetas → Av. Aeropuerto →
 *   Av. Gladys Marín / Alameda → Los Alerces → Los Jazmines → Av. Las Rejas Sur → Mailef
 * - Destino: Cahuelmó 1398 / Mailef — Parque Dany Lorca (conocido como Parque Mailef)
 */

export type LngLatTuple = [number, number];

export const MAPA_RUTA_FPS = 60 as const;
export const MAPA_RUTA_TOTAL_FRAMES = 844 as const; // 14.07s @ 60fps (extendido +3 beats antes del zoom-in y +2s al final)
/** 1 beat de Take On Me medido exacto (168.66 BPM = 1.4230s por compás de 4 tiempos) */
export const ENDIRA_BEAT_FRAMES = 21.345 as const;

export const MAPA_RUTA_VOICE_CUES = {
  salida: {
    from: 26, // 0.43s: al abrir el mapa sobre Plaza El Cristo
    audioFrames: 170, // 2.821s medido por ffprobe
    file: 'audio/endira/voice-s7a-salida.mp3',
  },
  destino: {
    from: 420, // 7.00s: al encarar el tramo final de Av. Las Rejas -> Mailef -> Parque Dany Lorca
    audioFrames: 264, // 4.389s medido por ffprobe
    file: 'audio/endira/voice-s7b-destino.mp3',
  },
} as const;

/** Hitos temporales del plano secuencia continuo (0 cortes, alineados al beat de 168.66 BPM) */
export const MAPA_RUTA_BEATS = {
  irisEnd: 28,
  originPinEnter: 20,
  runnerEntryStart: 14,
  runnerEntryBrake: 76,
  runnerEntrySettle: 105,
  zoomOutStart: 148,
  zoomOutEnd: 262,
  routeDrawStart: 230,
  routeDrawEnd: 512,
  telemetryEnter: 258,
  telemetryExit: 510,
  zoomInStart: 478,
  zoomInEnd: 588,
  destPinEnter: 570,
  destCardEnter: 590,
} as const;

/** Paleta "Google Maps Limpio" + acentos editoriales ENDIRA */
export const GMAPS_CLEAN_PALETTE = {
  land: '#F1F3F4',
  landSubtle: '#EBEEF0',
  parkFill: '#C5E8C5',
  parkHighlight: '#B6E6BA',
  parkStroke: '#8FD498',
  buildingFill: '#E2E5E9',
  buildingStroke: '#D5D9DF',
  waterFill: '#AADAFF',
  roadLocalFill: '#FFFFFF',
  roadLocalCasing: '#D8DCE2',
  roadMajorFill: '#FFFFFF',
  roadMajorCasing: '#C7CDD6',
  roadHighwayFill: '#F7F9FB',
  roadHighwayCasing: '#BEC6D0',
  labelText: '#3C4043',
  labelHalo: '#FFFFFF',
  routeIndigo: '#2B28E8',
  routeIndigoDark: '#1A17A8',
  routeGuide: '#5F63F2',
  pinRed: '#EA4335',
  pinRedDark: '#B31412',
  parkGreenPin: '#188038',
} as const;

export const ENDIRA_MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/bright';

/** Puntos clave verificados en OpenStreetMap */
export const MAPA_LANDMARKS = {
  /** Entrada corriendo desde el oriente por Las Violetas hacia Las Catalpas 99 */
  originRunnerEntry: [-70.70695, -33.45936] as LngLatTuple,
  /** Punto exacto de salida en Las Violetas esq. Las Catalpas 99 */
  originRouteStart: [-70.709087, -33.459495] as LngLatTuple,
  /** Pin de Grupo Guías y Scout Santa Isabel de Hungría dentro de Plaza El Cristo */
  originScoutPin: [-70.70978, -33.45916] as LngLatTuple,
  /** Encuadre inicial centrado en Plaza El Cristo + Las Violetas */
  originCameraCenter: [-70.70985, -33.45922] as LngLatTuple,
  /** Encuadre panorámico de la ruta completa (9:16 y 16:9) */
  overviewCenterPortrait: [-70.70735, -33.4666] as LngLatTuple,
  overviewCenterLandscape: [-70.70415, -33.46685] as LngLatTuple,
  /** Punto exacto de llegada en Mailef esq. Pasaje Cahuelmó (Cahuelmó 1398) */
  destRouteEnd: [-70.703718, -33.476074] as LngLatTuple,
  /** Pin verde del Parque Dany Lorca (Parque Mailef) al sur de Mailef */
  destParkPin: [-70.70384, -33.47676] as LngLatTuple,
  /** Encuadre final centrado entre Mailef/Cahuelmó y Parque Dany Lorca */
  destCameraCenterPortrait: [-70.70372, -33.47662] as LngLatTuple,
  destCameraCenterLandscape: [-70.7031, -33.47656] as LngLatTuple,
} as const;

/** Polígono real de Plaza El Cristo (OSM Way 373831220) */
export const PLAZA_EL_CRISTO_POLYGON: LngLatTuple[] = [
  [-70.70949, -33.458536],
  [-70.709172, -33.459456],
  [-70.7117, -33.45963],
  [-70.711703, -33.459605],
  [-70.710004, -33.459218],
  [-70.709906, -33.459187],
  [-70.709838, -33.459143],
  [-70.709756, -33.459116],
  [-70.709901, -33.458628],
  [-70.70949, -33.458536],
];

/** Polígono limpio de área verde para Parque Dany Lorca (Parque Mailef), al sur de Mailef */
export const PARQUE_DANY_LORCA_POLYGON: LngLatTuple[] = [
  [-70.70448, -33.47626],
  [-70.70328, -33.47601],
  [-70.70306, -33.47692],
  [-70.70284, -33.47786],
  [-70.70396, -33.47812],
  [-70.70435, -33.47714],
  [-70.70448, -33.47626],
];

/** Polilínea exacta de 2.99 km ajustada nodo a nodo sobre las calles de OpenStreetMap */
export const ROUTE_COORDINATES: LngLatTuple[] = [
  [-70.709087, -33.459495],
  [-70.709131, -33.459498],
  [-70.710047, -33.459559],
  [-70.710257, -33.459573],
  [-70.710318, -33.459577],
  [-70.710498, -33.459589],
  [-70.710742, -33.459605],
  [-70.710935, -33.459618],
  [-70.711183, -33.459634],
  [-70.711355, -33.459646],
  [-70.711875, -33.45968],
  [-70.71193, -33.459053],
  [-70.711936, -33.458987],
  [-70.711448, -33.458873],
  [-70.711038, -33.458777],
  [-70.710632, -33.458683],
  [-70.710152, -33.458571],
  [-70.710022, -33.45854],
  [-70.709978, -33.45853],
  [-70.709754, -33.458478],
  [-70.709324, -33.458378],
  [-70.708881, -33.458265],
  [-70.708611, -33.458192],
  [-70.70847, -33.45816],
  [-70.708067, -33.458063],
  [-70.70768, -33.458021],
  [-70.707638, -33.45802],
  [-70.707607, -33.458025],
  [-70.707581, -33.458031],
  [-70.707556, -33.458048],
  [-70.707537, -33.458068],
  [-70.70752, -33.458092],
  [-70.707508, -33.458122],
  [-70.707396, -33.458506],
  [-70.707375, -33.458594],
  [-70.707356, -33.458702],
  [-70.707344, -33.458801],
  [-70.707335, -33.45889],
  [-70.707324, -33.458979],
  [-70.70731, -33.459137],
  [-70.707303, -33.459229],
  [-70.707294, -33.45932],
  [-70.707286, -33.459375],
  [-70.70728, -33.459427],
  [-70.707261, -33.459619],
  [-70.707164, -33.460582],
  [-70.707061, -33.461605],
  [-70.707054, -33.461674],
  [-70.707047, -33.461757],
  [-70.706941, -33.461751],
  [-70.705472, -33.461662],
  [-70.705443, -33.46166],
  [-70.705373, -33.461656],
  [-70.70537, -33.461694],
  [-70.705321, -33.462249],
  [-70.705282, -33.462851],
  [-70.705255, -33.463261],
  [-70.705243, -33.46344],
  [-70.705205, -33.464031],
  [-70.705185, -33.4643],
  [-70.705175, -33.464406],
  [-70.705171, -33.464446],
  [-70.705163, -33.464529],
  [-70.705153, -33.464597],
  [-70.705141, -33.464724],
  [-70.705133, -33.464799],
  [-70.705127, -33.464867],
  [-70.705028, -33.465978],
  [-70.70502, -33.466068],
  [-70.705003, -33.466261],
  [-70.704989, -33.46641],
  [-70.704961, -33.466731],
  [-70.704958, -33.466758],
  [-70.704952, -33.466833],
  [-70.704917, -33.467221],
  [-70.704883, -33.467603],
  [-70.704855, -33.467908],
  [-70.704848, -33.467989],
  [-70.704806, -33.468427],
  [-70.704783, -33.46867],
  [-70.70478, -33.468696],
  [-70.704773, -33.46877],
  [-70.704768, -33.468818],
  [-70.704695, -33.469506],
  [-70.704661, -33.46983],
  [-70.704647, -33.469967],
  [-70.7046, -33.470423],
  [-70.704489, -33.471332],
  [-70.704486, -33.471354],
  [-70.70448, -33.471402],
  [-70.704444, -33.471631],
  [-70.704402, -33.471852],
  [-70.704348, -33.472119],
  [-70.704288, -33.472366],
  [-70.704215, -33.472628],
  [-70.704137, -33.472871],
  [-70.703935, -33.473462],
  [-70.703928, -33.473484],
  [-70.703907, -33.473544],
  [-70.703886, -33.47361],
  [-70.70357, -33.474637],
  [-70.703474, -33.474973],
  [-70.703469, -33.474992],
  [-70.703453, -33.475046],
  [-70.703438, -33.475099],
  [-70.703212, -33.475874],
  [-70.703205, -33.475897],
  [-70.703187, -33.475959],
  [-70.703255, -33.475975],
  [-70.703278, -33.47598],
  [-70.703718, -33.476074],
];

export const FULL_ROUTE_LINE = turf.lineString(ROUTE_COORDINATES);
export const FULL_ROUTE_DISTANCE_KM = turf.length(FULL_ROUTE_LINE, {
  units: 'kilometers',
});

export function getPartialRouteGeoJSON(progress: number) {
  const clamped = Math.min(1, Math.max(0, progress));
  // Evita error de Turf en segmentos de longitud 0
  const distKm = Math.max(0.004, FULL_ROUTE_DISTANCE_KM * clamped);
  return turf.lineSliceAlong(FULL_ROUTE_LINE, 0, distKm, {
    units: 'kilometers',
  });
}

/** Devuelve la coordenada de la punta de la ruta y un punto inmediatamente siguiente para dirección */
export function getRouteHeadAndAhead(progress: number): {
  head: LngLatTuple;
  ahead: LngLatTuple;
} {
  const clamped = Math.min(1, Math.max(0, progress));
  const distKm = FULL_ROUTE_DISTANCE_KM * clamped;
  const aheadKm = Math.min(FULL_ROUTE_DISTANCE_KM, distKm + 0.032);
  const headPt = turf.along(FULL_ROUTE_LINE, distKm, { units: 'kilometers' });
  const aheadPt = turf.along(FULL_ROUTE_LINE, aheadKm, { units: 'kilometers' });
  return {
    head: headPt.geometry.coordinates as LngLatTuple,
    ahead: aheadPt.geometry.coordinates as LngLatTuple,
  };
}

/**
 * Transforma el estilo vectorial OpenFreeMap Bright a estética "Google Maps Limpio":
 * - Elimina raster hillshade y POIs ruidosos (comercios/gasolineras) para nitidez y 0 shimmer.
 * - Ajusta colores de terreno, parques, edificios, calles y rótulos al lenguaje Google Maps.
 * - Inserta capas vectoriales de parques resaltados, ruta guía y trazo índigo progresivo.
 */
export function applyGoogleMapsCleanStyle(map: MapLibreMap): void {
  const layers = map.getStyle()?.layers ?? [];
  type MapPaintProp = Parameters<MapLibreMap['setPaintProperty']>[1];

  const safePaint = (id: string, prop: MapPaintProp, val: unknown) => {
    try {
      if (map.getLayer(id)) {
        map.setPaintProperty(id, prop, val as never);
      }
    } catch {
      // Ignora si el estilo remoto cambia un nombre menor
    }
  };

  const safeHide = (id: string) => {
    try {
      if (map.getLayer(id)) {
        map.setLayoutProperty(id, 'visibility', 'none');
      }
    } catch {
      // Ignora si no existe
    }
  };

  let firstRoadLayerId: string | undefined;
  let firstLabelLayerId: string | undefined;

  for (const layer of layers) {
    const id = layer.id;

    if (!firstRoadLayerId && (id.startsWith('tunnel-') || id.startsWith('highway-'))) {
      firstRoadLayerId = id;
    }
    if (!firstLabelLayerId && (id.startsWith('highway-name') || id.startsWith('label_'))) {
      firstLabelLayerId = id;
    }

    // Quitar raster hillshade y ruido visual de comercios / escudos
    if (
      layer.type === 'raster' ||
      layer.type === 'hillshade' ||
      id.startsWith('poi_') ||
      id.startsWith('highway-shield') ||
      id.startsWith('road_shield') ||
      id === 'airport' ||
      id === 'road_oneway' ||
      id === 'road_oneway_opposite' ||
      id.startsWith('label_country') ||
      id.startsWith('label_state')
    ) {
      safeHide(id);
      continue;
    }

    if (id === 'background') {
      safePaint(id, 'background-color', GMAPS_CLEAN_PALETTE.land);
    } else if (id.startsWith('landuse-')) {
      safePaint(id, 'fill-color', GMAPS_CLEAN_PALETTE.landSubtle);
    } else if (
      id === 'park' ||
      id === 'landcover-grass' ||
      id === 'landcover-grass-park' ||
      id === 'landcover-wood'
    ) {
      safePaint(id, 'fill-color', GMAPS_CLEAN_PALETTE.parkFill);
      safePaint(id, 'fill-opacity', 1);
    } else if (id === 'building' || id === 'building-top') {
      safePaint(id, 'fill-color', GMAPS_CLEAN_PALETTE.buildingFill);
      safePaint(id, 'fill-outline-color', GMAPS_CLEAN_PALETTE.buildingStroke);
    } else if (id.startsWith('water')) {
      if (layer.type === 'fill') {
        safePaint(id, 'fill-color', GMAPS_CLEAN_PALETTE.waterFill);
      }
    } else if (id.includes('casing') && layer.type === 'line') {
      const isMajor =
        id.includes('motorway') ||
        id.includes('trunk') ||
        id.includes('primary') ||
        id.includes('secondary');
      safePaint(
        id,
        'line-color',
        isMajor ? GMAPS_CLEAN_PALETTE.roadMajorCasing : GMAPS_CLEAN_PALETTE.roadLocalCasing,
      );
    } else if (
      (id.startsWith('highway-') || id.startsWith('bridge-') || id.startsWith('tunnel-')) &&
      layer.type === 'line'
    ) {
      const isHighway = id.includes('motorway') || id.includes('trunk');
      safePaint(
        id,
        'line-color',
        isHighway ? GMAPS_CLEAN_PALETTE.roadHighwayFill : GMAPS_CLEAN_PALETTE.roadLocalFill,
      );
    } else if (id.startsWith('highway-name') || id.startsWith('label_')) {
      safePaint(id, 'text-color', GMAPS_CLEAN_PALETTE.labelText);
      safePaint(id, 'text-halo-color', GMAPS_CLEAN_PALETTE.labelHalo);
      safePaint(id, 'text-halo-width', 1.8);
    }
  }

  // 1) Parques limpios (Plaza El Cristo y Parque Dany Lorca) debajo de calles y etiquetas
  map.addSource('endira-parks', {
    type: 'geojson',
    data: turf.featureCollection([
      turf.polygon([PLAZA_EL_CRISTO_POLYGON], { name: 'plaza-cristo' }),
      turf.polygon([PARQUE_DANY_LORCA_POLYGON], { name: 'parque-dany-lorca' }),
    ]),
  });

  map.addLayer(
    {
      id: 'endira-parks-fill',
      type: 'fill',
      source: 'endira-parks',
      paint: {
        'fill-color': GMAPS_CLEAN_PALETTE.parkHighlight,
        'fill-opacity': 0.96,
      },
    },
    firstRoadLayerId,
  );

  map.addLayer(
    {
      id: 'endira-parks-outline',
      type: 'line',
      source: 'endira-parks',
      paint: {
        'line-color': GMAPS_CLEAN_PALETTE.parkStroke,
        'line-width': 2.2,
        'line-opacity': 0.85,
      },
    },
    firstRoadLayerId,
  );

  // 2) Guía tenue punteada de la ruta completa (aparece en Zoom-Out)
  map.addSource('endira-route-guide', {
    type: 'geojson',
    data: FULL_ROUTE_LINE,
  });

  map.addLayer(
    {
      id: 'endira-route-guide-line',
      type: 'line',
      source: 'endira-route-guide',
      layout: {
        'line-cap': 'round',
        'line-join': 'round',
      },
      paint: {
        'line-color': GMAPS_CLEAN_PALETTE.routeGuide,
        'line-width': 7,
        'line-dasharray': [1.6, 1.8],
        'line-opacity': 0,
      },
    },
    firstLabelLayerId,
  );

  // 3) Trazado principal estilo Google Maps clásico (índigo #2B28E8 + casing oscuro + sombra suave)
  map.addSource('endira-route-live', {
    type: 'geojson',
    data: getPartialRouteGeoJSON(0.01),
  });

  map.addLayer(
    {
      id: 'endira-route-shadow',
      type: 'line',
      source: 'endira-route-live',
      layout: {
        'line-cap': 'round',
        'line-join': 'round',
      },
      paint: {
        'line-color': 'rgba(15, 23, 82, 0.24)',
        'line-width': 18,
        'line-blur': 4,
        'line-translate': [0, 3],
      },
    },
    firstLabelLayerId,
  );

  map.addLayer(
    {
      id: 'endira-route-casing',
      type: 'line',
      source: 'endira-route-live',
      layout: {
        'line-cap': 'round',
        'line-join': 'round',
      },
      paint: {
        'line-color': GMAPS_CLEAN_PALETTE.routeIndigoDark,
        'line-width': 14.5,
      },
    },
    firstLabelLayerId,
  );

  map.addLayer(
    {
      id: 'endira-route-core',
      type: 'line',
      source: 'endira-route-live',
      layout: {
        'line-cap': 'round',
        'line-join': 'round',
      },
      paint: {
        'line-color': GMAPS_CLEAN_PALETTE.routeIndigo,
        'line-width': 9.5,
      },
    },
    firstLabelLayerId,
  );

  // 4) Punto de partida clásico Google Maps (círculo blanco con borde negro en Las Catalpas 99)
  map.addSource('endira-origin-dot', {
    type: 'geojson',
    data: turf.point(MAPA_LANDMARKS.originRouteStart),
  });

  map.addLayer({
    id: 'endira-origin-dot-circle',
    type: 'circle',
    source: 'endira-origin-dot',
    paint: {
      'circle-color': '#FFFFFF',
      'circle-radius': 8.5,
      'circle-stroke-color': '#0B0B0C',
      'circle-stroke-width': 3.5,
    },
  });
}
