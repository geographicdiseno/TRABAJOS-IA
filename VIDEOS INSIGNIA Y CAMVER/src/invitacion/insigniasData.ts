import { CITRICO } from './invitacionTheme';

export type InsigniaCategoryKey = 'innato' | 'digital' | 'ia';

export interface CompetingBadgeItem {
  readonly id: number;
  readonly slug: string;
  readonly file: string;
  readonly name: string;
  readonly category: 'A Mano' | 'Talento Digital' | 'Talento IA';
  readonly categoryKey: InsigniaCategoryKey;
  readonly flashOrder: number;
}

export const CATEGORY_STYLE: Record<
  InsigniaCategoryKey,
  { readonly bg: string; readonly fg: string; readonly border: boolean }
> = {
  innato: { bg: CITRICO.CORAL, fg: CITRICO.WHITE, border: false },
  digital: { bg: CITRICO.BLUE, fg: CITRICO.WHITE, border: false },
  ia: { bg: CITRICO.LIME, fg: CITRICO.INK, border: true },
};

export const COMPETING_BADGES: readonly CompetingBadgeItem[] = [
  {
    id: 1,
    slug: '01-en-la-fogata',
    file: 'assets/insignias-cutout/01-en-la-fogata.png',
    name: 'En la Fogata',
    category: 'A Mano',
    categoryKey: 'innato',
    flashOrder: 1,
  },
  {
    id: 4,
    slug: '04-juntos-en-el-fuego',
    file: 'assets/insignias-cutout/04-juntos-en-el-fuego.png',
    name: 'Juntos en el Fuego',
    category: 'Talento Digital',
    categoryKey: 'digital',
    flashOrder: 2,
  },
  {
    id: 6,
    slug: '06-camver-2027',
    file: 'assets/insignias-cutout/06-camver-2027.png',
    name: 'Camver 2027',
    category: 'Talento IA',
    categoryKey: 'ia',
    flashOrder: 3,
  },
  {
    id: 2,
    slug: '02-to-my-scouts',
    file: 'assets/insignias-cutout/02-to-my-scouts.png',
    name: 'To My Scouts',
    category: 'A Mano',
    categoryKey: 'innato',
    flashOrder: 4,
  },
  {
    id: 10,
    slug: '10-fluimos-con-fuerza',
    file: 'assets/insignias-cutout/10-fluimos-con-fuerza.png',
    name: 'Fluimos con Fuerza',
    category: 'Talento IA',
    categoryKey: 'ia',
    flashOrder: 5,
  },
  {
    id: 5,
    slug: '05-scouts-assemble',
    file: 'assets/insignias-cutout/05-scouts-assemble.png',
    name: 'Scouts... Assemble',
    category: 'Talento Digital',
    categoryKey: 'digital',
    flashOrder: 6,
  },
  {
    id: 9,
    slug: '09-entre-pinos-y-fogatas',
    file: 'assets/insignias-cutout/09-entre-pinos-y-fogatas.png',
    name: 'Entre Pinos y Fogatas',
    category: 'Talento IA',
    categoryKey: 'ia',
    flashOrder: 7,
  },
  {
    id: 3,
    slug: '03-new-world-new-person',
    file: 'assets/insignias-cutout/03-new-world-new-person.png',
    name: 'New World, New Person',
    category: 'A Mano',
    categoryKey: 'innato',
    flashOrder: 8,
  },
  {
    id: 12,
    slug: '12-se-viene-el-2027',
    file: 'assets/insignias-cutout/12-se-viene-el-2027.png',
    name: 'Se Viene el 2027',
    category: 'Talento IA',
    categoryKey: 'ia',
    flashOrder: 9,
  },
  {
    id: 11,
    slug: '11-la-fogata',
    file: 'assets/insignias-cutout/11-la-fogata.png',
    name: 'La Fogata',
    category: 'Talento IA',
    categoryKey: 'ia',
    flashOrder: 10,
  },
  {
    id: 13,
    slug: '13-siempre-juntos',
    file: 'assets/insignias-cutout/13-siempre-juntos.png',
    name: 'Siempre Juntos',
    category: 'Talento IA',
    categoryKey: 'ia',
    flashOrder: 11,
  },
  {
    id: 7,
    slug: '07-campver-2027',
    file: 'assets/insignias-cutout/07-campver-2027.png',
    name: 'Campver 2027',
    category: 'Talento IA',
    categoryKey: 'ia',
    flashOrder: 12,
  },
  {
    id: 15,
    slug: '15-unidos-por-la-aventura',
    file: 'assets/insignias-cutout/15-unidos-por-la-aventura.png',
    name: 'Unidos por la Aventura',
    category: 'Talento IA',
    categoryKey: 'ia',
    flashOrder: 13,
  },
  {
    id: 8,
    slug: '08-diseno-caminante',
    file: 'assets/insignias-cutout/08-diseno-caminante.png',
    name: 'Diseño de un Caminante',
    category: 'Talento IA',
    categoryKey: 'ia',
    flashOrder: 14,
  },
  {
    id: 14,
    slug: '14-todos-juntos',
    file: 'assets/insignias-cutout/14-todos-juntos.png',
    name: 'Todos Juntos',
    category: 'Talento IA',
    categoryKey: 'ia',
    flashOrder: 15,
  },
] as const;

export const WILLY_STICKER_FILE = 'assets/insignias-cutout/willy-sticker.png';
export const WILLY_WINK_FILE = 'assets/insignias-cutout/willy-wink.png';
export const SANTA_LOGO_FILE = 'assets/logo/LOGO_SANTA.png';
export const PORTAL_URL = 'concurso-insignia-ggssih.netlify.app';
