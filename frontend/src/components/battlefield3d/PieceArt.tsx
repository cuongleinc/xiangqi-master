import React from 'react';

interface PieceArtProps {
  /** 1=King, 2=Advisor, 3=Elephant, 4=Horse, 5=Chariot, 6=Cannon, 7=Soldier */
  unitType: number;
  isRed: boolean;
  size: number;
}

/**
 * Stylized 3D diorama unit miniatures matching the sunlit desert battlefield palette:
 * - Red faction: jade-teal armor + crimson sash/flags + gilded gold trim (high contrast vs ochre sand)
 * - Black faction: royal cobalt armor + antique gold trim + steel accents
 */
export const PieceArt: React.FC<PieceArtProps> = ({ unitType, isRed, size }) => {
  const p = isRed
    ? {
        armor: '#2D8C84',
        armorLight: '#58C4BA',
        armorDark: '#1A544F',
        accent: '#C62828',
        accentLight: '#EF5350',
        gold: '#E9B949',
        goldLight: '#FFE082',
        wood: '#7A4F2B',
        woodDark: '#4D3018',
        steel: '#CBD5E1',
      }
    : {
        armor: '#1E4C9A',
        armorLight: '#4A82DC',
        armorDark: '#122E63',
        accent: '#2B62B8',
        accentLight: '#73A6F2',
        gold: '#D9A438',
        goldLight: '#F6D77B',
        wood: '#65503F',
        woodDark: '#3E3026',
        steel: '#CBD5E1',
      };

  const renderUnit = () => {
    switch (unitType) {
      case 1: // KING — Armored General beneath elevated Golden Imperial Parasol Canopy
        return (
          <g>
            {/* Throne / Platform base */}
            <ellipse cx="32" cy="54" rx="14" ry="5" fill={p.woodDark} stroke={p.gold} strokeWidth="1.2" />
            {/* Parasol pole */}
            <rect x="30.6" y="18" width="2.8" height="33" rx="1" fill="#7E5718" />
            {/* Guarded general body */}
            <path d="M22 51 L24 37 Q32 33 40 37 L42 51 Z" fill={p.armorDark} stroke={p.gold} strokeWidth="1.2" />
            <path d="M25 50 L27 38 L37 38 L39 50 Z" fill={p.accent} />
            <path d="M26 39 L38 39 L36 45 L28 45 Z" fill={p.gold} opacity="0.88" />
            {/* Head + crown helm */}
            <circle cx="32" cy="32" r="5" fill="#F0C7A0" stroke="#7A4F2B" strokeWidth="0.9" />
            <path d="M26 30 Q32 23 38 30 Z" fill={p.gold} stroke="#7E5718" strokeWidth="1" />
            <path d="M24 27 Q20 22 18 24 M40 27 Q44 22 46 24" stroke={p.accentLight} strokeWidth="1.8" fill="none" strokeLinecap="round" />
            {/* Wide Golden Imperial Canopy */}
            <path
              d="M9 21 Q32 6 55 21 L52 24 Q32 15 12 24 Z"
              fill={p.gold}
              stroke="#7E5718"
              strokeWidth="1.4"
            />
            <path d="M13 20 Q32 9 51 20" stroke={p.goldLight} strokeWidth="1.5" fill="none" />
            {/* Canopy ribs + hanging tassels */}
            <line x1="20" y1="15" x2="21" y2="23" stroke="#9C6B19" strokeWidth="1" />
            <line x1="32" y1="11" x2="32" y2="21" stroke="#9C6B19" strokeWidth="1.1" />
            <line x1="44" y1="15" x2="43" y2="23" stroke="#9C6B19" strokeWidth="1" />
            <line x1="12" y1="23" x2="12" y2="28" stroke={p.accent} strokeWidth="1.8" strokeLinecap="round" />
            <line x1="52" y1="23" x2="52" y2="28" stroke={p.accent} strokeWidth="1.8" strokeLinecap="round" />
            {/* Finial spire */}
            <circle cx="32" cy="9" r="3" fill={p.goldLight} stroke="#7E5718" strokeWidth="1" />
          </g>
        );

      case 2: // ADVISOR — Winged-cap royal guard with ceremonial curved blade
        return (
          <g>
            <ellipse cx="32" cy="54" rx="11" ry="4" fill="#3D3228" opacity="0.45" />
            {/* Raised ceremonial curved blade */}
            <path
              d="M41 42 L51 19 Q53 15 47 16 L40 34 Z"
              fill={p.steel}
              stroke="#475569"
              strokeWidth="1"
            />
            <line x1="38" y1="44" x2="43" y2="33" stroke={p.gold} strokeWidth="2.4" strokeLinecap="round" />
            {/* Robed armored guard */}
            <path d="M21 53 L23 31 Q32 27 41 31 L43 53 Z" fill={p.armor} stroke={p.gold} strokeWidth="1.2" />
            <path d="M27 32 L37 32 L35 51 L29 51 Z" fill={p.accent} />
            {/* Shoulder pauldrons */}
            <ellipse cx="23" cy="33" rx="4.5" ry="3.2" fill={p.gold} stroke={p.armorDark} strokeWidth="0.9" />
            <ellipse cx="41" cy="33" rx="4.5" ry="3.2" fill={p.gold} stroke={p.armorDark} strokeWidth="0.9" />
            {/* Head + official winged cap */}
            <circle cx="32" cy="24" r="5.3" fill="#F0C7A0" stroke="#7A4F2B" strokeWidth="0.9" />
            <rect x="26" y="16" width="12" height="6" rx="2.5" fill={p.armorDark} stroke={p.gold} strokeWidth="1" />
            <rect x="17" y="18.5" width="9" height="2.4" rx="1.2" fill={p.gold} />
            <rect x="38" y="18.5" width="9" height="2.4" rx="1.2" fill={p.gold} />
            {/* Round buckler shield */}
            <circle cx="22" cy="42" r="5.5" fill={p.gold} stroke={p.armorDark} strokeWidth="1.2" />
            <circle cx="22" cy="42" r="2.6" fill={p.accent} />
          </g>
        );

      case 3: // ELEPHANT — Broad grey war elephant with tusks, caparison & howdah tower
        return (
          <g>
            <ellipse cx="32" cy="54" rx="17" ry="5" fill="#3D3228" opacity="0.45" />
            {/* Heavy legs */}
            <rect x="19" y="42" width="6.5" height="12" rx="2" fill="#64707D" stroke="#3E4752" strokeWidth="0.9" />
            <rect x="29" y="43" width="6.5" height="11" rx="2" fill="#64707D" stroke="#3E4752" strokeWidth="0.9" />
            <rect x="39" y="42" width="6.5" height="12" rx="2" fill="#64707D" stroke="#3E4752" strokeWidth="0.9" />
            {/* Elephant broad body */}
            <ellipse cx="32" cy="36" rx="16.5" ry="11.5" fill="#7D8A99" stroke="#46505B" strokeWidth="1.3" />
            {/* Faction armored caparison blanket */}
            <path d="M18 32 Q32 28 46 32 L45 43 Q32 45 19 43 Z" fill={p.armor} stroke={p.gold} strokeWidth="1.4" />
            <path d="M26 32 L38 32 L36 42 L28 42 Z" fill={p.accent} opacity="0.9" />
            {/* Broad ears & head */}
            <ellipse cx="19" cy="31" rx="5.5" ry="7" fill="#6C7987" stroke="#46505B" strokeWidth="1" />
            <ellipse cx="45" cy="31" rx="5.5" ry="7" fill="#6C7987" stroke="#46505B" strokeWidth="1" />
            <circle cx="32" cy="34" r="7.5" fill="#8C99A8" stroke="#46505B" strokeWidth="1.1" />
            {/* Curved trunk */}
            <path d="M29.5 36 Q28 47 33 49 Q36 49.5 35.5 46 Q33.5 44.5 34.5 36 Z" fill="#7D8A99" stroke="#46505B" strokeWidth="1" />
            {/* Twin Ivory Tusks */}
            <path d="M26 37 Q21 41 19 36" stroke="#FFF9EB" strokeWidth="2.8" fill="none" strokeLinecap="round" />
            <path d="M38 37 Q43 41 45 36" stroke="#FFF9EB" strokeWidth="2.8" fill="none" strokeLinecap="round" />
            {/* Battle Howdah Turret on back */}
            <rect x="21" y="16" width="22" height="12" rx="2.5" fill={p.wood} stroke={p.gold} strokeWidth="1.4" />
            <rect x="23" y="18" width="18" height="4" fill={p.accent} />
            {/* Turret rider */}
            <circle cx="32" cy="13" r="4" fill="#F0C7A0" stroke="#4D3018" strokeWidth="0.9" />
            <path d="M27 12 Q32 6 37 12 Z" fill={p.gold} />
            {/* Mini banner */}
            <line x1="41" y1="16" x2="41" y2="6" stroke={p.woodDark} strokeWidth="1.6" />
            <path d="M41 6 L51 9.5 L41 13 Z" fill={p.accentLight} />
          </g>
        );

      case 4: // HORSE — Armored cavalry warhorse + mounted lancer with angled spear
        return (
          <g>
            <ellipse cx="32" cy="54" rx="14" ry="4.5" fill="#3D3228" opacity="0.45" />
            {/* Horse legs */}
            <path d="M21 41 L19 52 M27 42 L26 53 M37 42 L39 53 M42 40 L45 51" stroke="#5A3A22" strokeWidth="3" strokeLinecap="round" />
            {/* Long angled cavalry spear + pennant */}
            <line x1="16" y1="39" x2="54" y2="10" stroke="#5A3A22" strokeWidth="2.2" strokeLinecap="round" />
            <polygon points="56,8 49,10 53,15" fill={p.steel} stroke="#475569" strokeWidth="0.8" />
            <path d="M46 16 L51 24 L42 20 Z" fill={p.accentLight} />
            {/* Armored warhorse body & barding */}
            <ellipse cx="31" cy="39" rx="13.5" ry="7.8" fill="#8C5A34" stroke="#4D3018" strokeWidth="1.2" />
            <path d="M20 35 L42 35 L41 44 L22 44 Z" fill={p.armor} stroke={p.gold} strokeWidth="1.2" />
            {/* Horse neck & armored chamfron head */}
            <path d="M36 35 L42 21 L49 23 L45 36 Z" fill="#8C5A34" stroke="#4D3018" strokeWidth="1.2" />
            <ellipse cx="47" cy="23" rx="5" ry="3.2" transform="rotate(22 47 23)" fill={p.armorLight} stroke={p.gold} strokeWidth="1" />
            {/* Mane */}
            <path d="M41 21 Q37 25 36 33" stroke="#3B2516" strokeWidth="2.8" fill="none" strokeLinecap="round" />
            {/* Mounted Lancer Knight */}
            <path d="M25 35 L27 21 Q32 19 37 21 L38 35 Z" fill={p.accent} stroke={p.gold} strokeWidth="1.1" />
            <circle cx="32" cy="17" r="4.6" fill="#F0C7A0" stroke="#4D3018" strokeWidth="0.8" />
            <path d="M27 16 Q32 9 37 16 Z" fill={p.armorLight} stroke={p.gold} strokeWidth="1" />
            <path d="M32 10 L35 5" stroke={p.accentLight} strokeWidth="2" strokeLinecap="round" />
          </g>
        );

      case 5: // CHARIOT — Twin-wheeled war carriage with unmistakable twin vertical war banners
        return (
          <g>
            <ellipse cx="32" cy="54" rx="18" ry="5" fill="#3D3228" opacity="0.45" />
            {/* Twin tall vertical war banners (signature silhouette from reference!) */}
            <line x1="19" y1="30" x2="19" y2="5" stroke={p.woodDark} strokeWidth="2.2" />
            <path d="M20 6 L31 9.5 L20 15 Z" fill={p.accent} stroke={p.gold} strokeWidth="0.9" />
            <line x1="45" y1="30" x2="45" y2="5" stroke={p.woodDark} strokeWidth="2.2" />
            <path d="M44 6 L33 9.5 L44 15 Z" fill={p.armorLight} stroke={p.gold} strokeWidth="0.9" />
            {/* Iron-spoked twin wheels */}
            <circle cx="17" cy="46" r="8.5" fill={p.woodDark} stroke={p.gold} strokeWidth="1.8" />
            <circle cx="17" cy="46" r="2.5" fill={p.gold} />
            <circle cx="47" cy="46" r="8.5" fill={p.woodDark} stroke={p.gold} strokeWidth="1.8" />
            <circle cx="47" cy="46" r="2.5" fill={p.gold} />
            <line x1="17" y1="38" x2="17" y2="54" stroke={p.gold} strokeWidth="0.9" />
            <line x1="9" y1="46" x2="25" y2="46" stroke={p.gold} strokeWidth="0.9" />
            <line x1="47" y1="38" x2="47" y2="54" stroke={p.gold} strokeWidth="0.9" />
            <line x1="39" y1="46" x2="55" y2="46" stroke={p.gold} strokeWidth="0.9" />
            {/* Armored war cabin */}
            <path d="M18 33 L46 33 L43 47 L21 47 Z" fill={p.armor} stroke={p.gold} strokeWidth="1.6" />
            <rect x="23" y="36" width="18" height="7" rx="1" fill={p.accent} stroke={p.goldLight} strokeWidth="0.9" />
            {/* Charioteer crest */}
            <circle cx="32" cy="27" r="4.5" fill="#F0C7A0" stroke="#4D3018" strokeWidth="0.9" />
            <path d="M27 26 Q32 20 37 26 Z" fill={p.gold} stroke={p.woodDark} strokeWidth="0.8" />
          </g>
        );

      case 6: // CANNON — Flared bronze siege barrel on heavy wheeled carriage + gunner
        return (
          <g>
            <ellipse cx="32" cy="54" rx="15" ry="4.5" fill="#3D3228" opacity="0.45" />
            {/* Side gunner silhouette */}
            <path d="M41 51 L43 36 L51 36 L52 51 Z" fill={p.armor} stroke={p.gold} strokeWidth="1" />
            <circle cx="47" cy="31" r="4" fill="#F0C7A0" stroke="#4D3018" strokeWidth="0.8" />
            <path d="M42.5 30 Q47 25 51.5 30 Z" fill={p.accent} />
            {/* Heavy wooden siege carriage */}
            <path d="M14 48 L41 48 L39 39 L17 39 Z" fill={p.wood} stroke={p.woodDark} strokeWidth="1.2" />
            {/* Flared dark-bronze barrel angled upward-left */}
            <g transform="rotate(-18 28 32)">
              <path d="M14 27 L38 25 L41 37 L14 35 Z" fill="#475569" stroke="#1E293B" strokeWidth="1.3" />
              <ellipse cx="14" cy="31" rx="2.6" ry="5.5" fill="#1E293B" stroke={p.gold} strokeWidth="1.2" />
              {/* Gold reinforcement bands */}
              <rect x="21" y="25.5" width="3" height="10.2" fill={p.gold} />
              <rect x="30" y="25" width="3.2" height="11.2" fill={p.gold} />
              {/* Rear knob */}
              <circle cx="41" cy="31" r="3" fill="#334155" stroke={p.gold} strokeWidth="1" />
            </g>
            {/* Carriage wheels */}
            <circle cx="20" cy="49" r="5.5" fill={p.woodDark} stroke={p.gold} strokeWidth="1.6" />
            <circle cx="35" cy="49" r="5.5" fill={p.woodDark} stroke={p.gold} strokeWidth="1.6" />
          </g>
        );

      default: // SOLDIER (7) — Side-by-side twin armored infantry duo with upright halberds
        return (
          <g>
            <ellipse cx="32" cy="54" rx="15" ry="4.5" fill="#3D3228" opacity="0.45" />
            {/* Left Soldier */}
            <line x1="16" y1="51" x2="16" y2="8" stroke={p.woodDark} strokeWidth="2" />
            <path d="M16 8 L19.5 14 L16 18 L12.5 14 Z" fill={p.steel} stroke="#475569" strokeWidth="0.8" />
            <path d="M16 15 L11 19 L16 21 Z" fill={p.accentLight} />
            <path d="M17 51 L18.5 34 Q24 31 29.5 34 L31 51 Z" fill={p.armor} stroke={p.gold} strokeWidth="1" />
            <rect x="20" y="36" width="8" height="8" rx="1" fill={p.accent} />
            <circle cx="24" cy="29" r="4.5" fill="#F0C7A0" stroke="#4D3018" strokeWidth="0.8" />
            <path d="M19 28 Q24 21 29 28 Z" fill={p.armorLight} stroke={p.gold} strokeWidth="1" />

            {/* Right Soldier */}
            <line x1="48" y1="51" x2="48" y2="8" stroke={p.woodDark} strokeWidth="2" />
            <path d="M48 8 L51.5 14 L48 18 L44.5 14 Z" fill={p.steel} stroke="#475569" strokeWidth="0.8" />
            <path d="M48 15 L53 19 L48 21 Z" fill={p.accentLight} />
            <path d="M33 51 L34.5 34 Q40 31 45.5 34 L47 51 Z" fill={p.armor} stroke={p.gold} strokeWidth="1" />
            <rect x="36" y="36" width="8" height="8" rx="1" fill={p.accent} />
            <circle cx="40" cy="29" r="4.5" fill="#F0C7A0" stroke="#4D3018" strokeWidth="0.8" />
            <path d="M35 28 Q40 21 45 28 Z" fill={p.armorLight} stroke={p.gold} strokeWidth="1" />
          </g>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className="block overflow-visible pointer-events-none select-none"
      style={{
        filter: 'drop-shadow(1px 3px 2px rgba(28, 20, 12, 0.55))',
      }}
      aria-hidden="true"
    >
      {renderUnit()}
    </svg>
  );
};
