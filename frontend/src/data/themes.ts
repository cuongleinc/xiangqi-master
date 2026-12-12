export type AtmosphereId =
  | 'sandalwood'
  | 'jade-pavilion'
  | 'red-cliffs'
  | 'sumi-ink'
  | 'midnight-indigo';

export type BoardThemeId = 'sandalwood' | 'jade' | 'rosewood' | 'parchment' | 'walnut';

export type PieceThemeId = 'boxwood' | 'white-jade' | 'obsidian-gold' | 'ink-minimal';

export interface BoardThemeConfig {
  id: BoardThemeId;
  surfaceStops: [string, string, string];
  grainStroke: string;
  grainOpacity: number;
  outerBorderColor: string;
  outerGlow: string;
  innerFrameStroke: string;
  lineColor: string;
  palaceColor: string;
  riverColor: string;
  redCoordColor: string;
  blackCoordColor: string;
  swatchHex: string;
  name: Record<'vi' | 'en' | 'zh', string>;
}

export interface PieceSideStyle {
  gradTop: string;
  gradMid: string;
  gradEdge: string;
  baseRim: string;
  rimStroke: string;
  specularStroke: string;
  engravedRing: string;
  charFill: string;
  selectionHaloFill: string;
  selectionHaloStroke: string;
  shadowColor: string;
}

export interface PieceThemeConfig {
  id: PieceThemeId;
  red: PieceSideStyle;
  black: PieceSideStyle;
  name: Record<'vi' | 'en' | 'zh', string>;
}

export interface AtmospherePreset {
  id: AtmosphereId;
  boardTheme: BoardThemeId;
  pieceTheme: PieceThemeId;
  bgImageUrl: string | null;
  previewBg: string;
  accentHex: string;
  name: Record<'vi' | 'en' | 'zh', string>;
  shortDesc: Record<'vi' | 'en' | 'zh', string>;
}

export const BOARD_THEMES: Record<BoardThemeId, BoardThemeConfig> = {
  sandalwood: {
    id: 'sandalwood',
    surfaceStops: ['#E6CA93', '#DBBA7C', '#CFA864'],
    grainStroke: '#8B6331',
    grainOpacity: 0.09,
    outerBorderColor: '#3B2514',
    outerGlow: '0 0 0 1px rgba(212, 175, 106, 0.35), 0 18px 42px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.12)',
    innerFrameStroke: '#734E24',
    lineColor: '#4A3118',
    palaceColor: '#6B4823',
    riverColor: '#4E341A',
    redCoordColor: '#8C2D2D',
    blackCoordColor: '#2B2620',
    swatchHex: '#DBBA7C',
    name: { vi: 'Đàn Hương', en: 'Sandalwood', zh: '檀香木' },
  },
  jade: {
    id: 'jade',
    surfaceStops: ['#D4E4DA', '#BED5C7', '#A4C1B0'],
    grainStroke: '#2E5947',
    grainOpacity: 0.07,
    outerBorderColor: '#1B362B',
    outerGlow: '0 0 0 1px rgba(107, 176, 146, 0.38), 0 18px 42px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.16)',
    innerFrameStroke: '#2C5947',
    lineColor: '#1E4133',
    palaceColor: '#2E5C49',
    riverColor: '#1B3C2E',
    redCoordColor: '#962828',
    blackCoordColor: '#142921',
    swatchHex: '#BED5C7',
    name: { vi: 'Ngọc Bích', en: 'Celadon Jade', zh: '青玉石' },
  },
  rosewood: {
    id: 'rosewood',
    surfaceStops: ['#BD7C56', '#A5633F', '#884B2D'],
    grainStroke: '#3B180A',
    grainOpacity: 0.12,
    outerBorderColor: '#2C120B',
    outerGlow: '0 0 0 1px rgba(218, 170, 95, 0.42), 0 18px 42px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 220, 170, 0.14)',
    innerFrameStroke: '#4D2311',
    lineColor: '#30140A',
    palaceColor: '#4A2112',
    riverColor: '#34160C',
    redCoordColor: '#FFE0B5',
    blackCoordColor: '#1B0B06',
    swatchHex: '#A5633F',
    name: { vi: 'Gỗ Trắc', en: 'Rosewood', zh: '紅酸枝' },
  },
  parchment: {
    id: 'parchment',
    surfaceStops: ['#EFEAE0', '#E5DED0', '#D7CEBC'],
    grainStroke: '#6D6556',
    grainOpacity: 0.06,
    outerBorderColor: '#2A2825',
    outerGlow: '0 0 0 1px rgba(205, 196, 178, 0.35), 0 18px 42px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.25)',
    innerFrameStroke: '#524D45',
    lineColor: '#2C2A27',
    palaceColor: '#4A4640',
    riverColor: '#2C2A27',
    redCoordColor: '#9E2323',
    blackCoordColor: '#1F1E1C',
    swatchHex: '#E5DED0',
    name: { vi: 'Giấy Tuyên', en: 'Rice Paper', zh: '古宣紙' },
  },
  walnut: {
    id: 'walnut',
    surfaceStops: ['#556070', '#465161', '#384251'],
    grainStroke: '#1D2531',
    grainOpacity: 0.11,
    outerBorderColor: '#19212D',
    outerGlow: '0 0 0 1px rgba(138, 165, 206, 0.36), 0 18px 42px rgba(0, 0, 0, 0.74), inset 0 1px 0 rgba(255, 255, 255, 0.09)',
    innerFrameStroke: '#8EA5C2',
    lineColor: '#C5D3E6',
    palaceColor: '#9CB1CD',
    riverColor: '#D6E2F0',
    redCoordColor: '#F39D97',
    blackCoordColor: '#CFDCEB',
    swatchHex: '#465161',
    name: { vi: 'Lam Ngọc Tối', en: 'Night Slate', zh: '墨藍石' },
  },
};

export const PIECE_THEMES: Record<PieceThemeId, PieceThemeConfig> = {
  boxwood: {
    id: 'boxwood',
    red: {
      gradTop: '#FDF5E4',
      gradMid: '#EAD6AC',
      gradEdge: '#C6A76F',
      baseRim: '#8B693B',
      rimStroke: '#8A5226',
      specularStroke: 'rgba(255, 252, 240, 0.55)',
      engravedRing: '#B92020',
      charFill: '#B91C1C',
      selectionHaloFill: 'rgba(236, 208, 149, 0.25)',
      selectionHaloStroke: '#ECD095',
      shadowColor: 'rgba(16, 10, 4, 0.52)',
    },
    black: {
      gradTop: '#F4EAD2',
      gradMid: '#DFC99B',
      gradEdge: '#B99862',
      baseRim: '#735731',
      rimStroke: '#5F492C',
      specularStroke: 'rgba(255, 252, 240, 0.55)',
      engravedRing: '#1E242B',
      charFill: '#181C22',
      selectionHaloFill: 'rgba(236, 208, 149, 0.25)',
      selectionHaloStroke: '#ECD095',
      shadowColor: 'rgba(16, 10, 4, 0.52)',
    },
    name: { vi: 'Hoàng Dương', en: 'Boxwood', zh: '黃楊木' },
  },
  'white-jade': {
    id: 'white-jade',
    red: {
      gradTop: '#FFFFFF',
      gradMid: '#EEF6F1',
      gradEdge: '#C7DBD0',
      baseRim: '#84A392',
      rimStroke: '#8E3538',
      specularStroke: 'rgba(255, 255, 255, 0.8)',
      engravedRing: '#B0232E',
      charFill: '#A31B26',
      selectionHaloFill: 'rgba(143, 224, 189, 0.28)',
      selectionHaloStroke: '#8FE0BD',
      shadowColor: 'rgba(8, 24, 18, 0.48)',
    },
    black: {
      gradTop: '#FAFDFB',
      gradMid: '#E3EFE8',
      gradEdge: '#BACFC3',
      baseRim: '#6B8B7A',
      rimStroke: '#2D5242',
      specularStroke: 'rgba(255, 255, 255, 0.78)',
      engravedRing: '#153D2F',
      charFill: '#103125',
      selectionHaloFill: 'rgba(143, 224, 189, 0.28)',
      selectionHaloStroke: '#8FE0BD',
      shadowColor: 'rgba(8, 24, 18, 0.48)',
    },
    name: { vi: 'Bạch Ngọc', en: 'White Jade', zh: '羊脂玉' },
  },
  'obsidian-gold': {
    id: 'obsidian-gold',
    red: {
      gradTop: '#8C231F',
      gradMid: '#641513',
      gradEdge: '#3D0B0A',
      baseRim: '#260706',
      rimStroke: '#C89B54',
      specularStroke: 'rgba(255, 225, 165, 0.42)',
      engravedRing: '#F0CA7A',
      charFill: '#F7DAA0',
      selectionHaloFill: 'rgba(245, 214, 138, 0.30)',
      selectionHaloStroke: '#F5D68A',
      shadowColor: 'rgba(0, 0, 0, 0.68)',
    },
    black: {
      gradTop: '#333944',
      gradMid: '#21262E',
      gradEdge: '#111419',
      baseRim: '#08090C',
      rimStroke: '#8E99AA',
      specularStroke: 'rgba(225, 234, 248, 0.32)',
      engravedRing: '#D6DFEC',
      charFill: '#F0F3F8',
      selectionHaloFill: 'rgba(245, 214, 138, 0.30)',
      selectionHaloStroke: '#F5D68A',
      shadowColor: 'rgba(0, 0, 0, 0.68)',
    },
    name: { vi: 'Hắc Mộc Vàng', en: 'Lacquer Gold', zh: '烏金雕' },
  },
  'ink-minimal': {
    id: 'ink-minimal',
    red: {
      gradTop: '#FFFDF8',
      gradMid: '#F5EFE3',
      gradEdge: '#DFD5C3',
      baseRim: '#A59A86',
      rimStroke: '#C4322B',
      specularStroke: 'rgba(255, 255, 255, 0.72)',
      engravedRing: '#C4322B',
      charFill: '#C21F1A',
      selectionHaloFill: 'rgba(212, 175, 106, 0.28)',
      selectionHaloStroke: '#D4AF6A',
      shadowColor: 'rgba(18, 16, 14, 0.42)',
    },
    black: {
      gradTop: '#FAF7F0',
      gradMid: '#ECE5D7',
      gradEdge: '#D2C8B5',
      baseRim: '#918775',
      rimStroke: '#252422',
      specularStroke: 'rgba(255, 255, 255, 0.72)',
      engravedRing: '#22211F',
      charFill: '#141413',
      selectionHaloFill: 'rgba(212, 175, 106, 0.28)',
      selectionHaloStroke: '#D4AF6A',
      shadowColor: 'rgba(18, 16, 14, 0.42)',
    },
    name: { vi: 'Thủy Mặc Nét', en: 'Minimal Ink', zh: '水墨白' },
  },
};

export const ATMOSPHERE_PRESETS: AtmospherePreset[] = [
  {
    id: 'sandalwood',
    boardTheme: 'sandalwood',
    pieceTheme: 'boxwood',
    bgImageUrl: null,
    previewBg: '#0E0D0B',
    accentHex: '#D4AF6A',
    name: {
      vi: 'Đàn Hương Hoàng Gia',
      en: 'Imperial Sandalwood',
      zh: '御品檀香閣',
    },
    shortDesc: {
      vi: 'Sơn mài đen ấm & gỗ hoàng dương cổ',
      en: 'Warm lacquer ink & carved boxwood',
      zh: '暖調黑漆與傳統黃楊木',
    },
  },
  {
    id: 'jade-pavilion',
    boardTheme: 'jade',
    pieceTheme: 'white-jade',
    bgImageUrl: '/images/themes/bg-jade-pavilion.webp',
    previewBg: '#0A1914',
    accentHex: '#63C39E',
    name: {
      vi: 'Trà Thất Ngọc Bích',
      en: 'Jade Tea Pavilion',
      zh: '翡翠竹林亭',
    },
    shortDesc: {
      vi: 'Rừng trúc sương sớm & bàn cẩm thạch dịu mắt',
      en: 'Misty bamboo calm & celadon jade discs',
      zh: '竹影霧氣搭配溫潤白玉棋',
    },
  },
  {
    id: 'red-cliffs',
    boardTheme: 'rosewood',
    pieceTheme: 'obsidian-gold',
    bgImageUrl: '/images/themes/bg-red-cliffs.webp',
    previewBg: '#190C0A',
    accentHex: '#E06055',
    name: {
      vi: 'Đêm Xích Bích',
      en: 'Red Cliffs Ember',
      zh: '赤壁夜戰壇',
    },
    shortDesc: {
      vi: 'Gỗ trắc đỏ thẫm & quân hắc mộc khảm vàng',
      en: 'Deep rosewood & gold-inlaid lacquer',
      zh: '暗紅酸枝木配烏金銘文',
    },
  },
  {
    id: 'sumi-ink',
    boardTheme: 'parchment',
    pieceTheme: 'ink-minimal',
    bgImageUrl: '/images/themes/bg-sumi-ink.webp',
    previewBg: '#161614',
    accentHex: '#D8CFC0',
    name: {
      vi: 'Thủy Mặc Giang Nam',
      en: 'Sumi-e Ink & Paper',
      zh: '江南水墨卷',
    },
    shortDesc: {
      vi: 'Non nước mực tàu & bàn giấy tuyên sắc nét',
      en: 'Misty peaks & high-clarity rice paper',
      zh: '煙雨山巒配高對比古宣紙',
    },
  },
  {
    id: 'midnight-indigo',
    boardTheme: 'walnut',
    pieceTheme: 'obsidian-gold',
    bgImageUrl: '/images/themes/bg-midnight-indigo.webp',
    previewBg: '#09101C',
    accentHex: '#8CB4E8',
    name: {
      vi: 'Nguyệt Dạ Lam Ngọc',
      en: 'Moonlit Indigo',
      zh: '月夜星辰庭',
    },
    shortDesc: {
      vi: 'Sân đình ánh trăng & bàn tối bảo vệ mắt đêm',
      en: 'Night courtyard & low-glare slate wood',
      zh: '靜夜月影護眼深色棋盤',
    },
  },
];

export const BOARD_THEME_LIST: BoardThemeConfig[] = Object.values(BOARD_THEMES);
export const PIECE_THEME_LIST: PieceThemeConfig[] = Object.values(PIECE_THEMES);

export function getAtmospherePreset(id: AtmosphereId): AtmospherePreset {
  return ATMOSPHERE_PRESETS.find((p) => p.id === id) || ATMOSPHERE_PRESETS[0]!;
}
