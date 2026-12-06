export type OpeningCategory = 'aggressive' | 'balanced' | 'positional';

export interface OpeningEntry {
  id: string;
  category: OpeningCategory;
  chineseName: string;
  name: Record<'vi' | 'en' | 'zh', string>;
  summary: Record<'vi' | 'en' | 'zh', string>;
  redPlan: Record<'vi' | 'en' | 'zh', string>;
  blackPlan: Record<'vi' | 'en' | 'zh', string>;
  /** Canonical move sequence (from STARTING_FEN) used for direct opening practice */
  canonicalMoves: string[];
  /** Accepted UCI move prefixes (including left/right mirror sides) for live detection */
  matchSequences: string[][];
}

export const XIANGQI_OPENINGS: OpeningEntry[] = [
  {
    id: 'central-cannon',
    category: 'aggressive',
    chineseName: '中炮局',
    name: {
      vi: 'Pháo Đầu (Đương Đầu Pháo)',
      en: 'Central Cannon',
      zh: '中炮局',
    },
    summary: {
      vi: 'Khai cuộc tấn công phổ biến nhất cờ tướng, đưa Pháo vào trung lộ 5 ngắm thẳng Tốt đầu và Tướng đối phương.',
      en: 'The sharpest opening in Xiangqi, swinging a Cannon to the central file 5 to target the center Pawn and enemy King.',
      zh: '象棋最主流的攻擊型開局，首步架中炮直指中卒與將府。',
    },
    redPlan: {
      vi: 'Nhanh chóng xuất Xe sườn, nhảy Mã thuận bảo vệ Tốt đầu và chuẩn bị tiến Xe tuần hà hoặc quá hà.',
      en: 'Develop Chariots swiftly, safeguard the center Pawn with a Horse, and prepare riverbank pressure.',
      zh: '迅速出動直車或橫車，補起正馬護中兵，搶佔河口要津。',
    },
    blackPlan: {
      vi: 'Chống đỡ trung lộ bằng Bình Phong Mã, Phản Cung Mã hoặc đối công trực diện bằng Thuận Pháo / Nghịch Pháo.',
      en: 'Defend the center with Screen Horses or Sandwiched Horse, or counterattack with Same/Opposite-Direction Cannons.',
      zh: '以屏風馬、反宮馬穩固中路，或用順炮、列炮與紅方展開對攻。',
    },
    canonicalMoves: ['h2e2'],
    matchSequences: [['h2e2'], ['b2e2']],
  },
  {
    id: 'central-cannon-screen-horses',
    category: 'balanced',
    chineseName: '中炮對屏風馬',
    name: {
      vi: 'Pháo Đầu đối Bình Phong Mã',
      en: 'Central Cannon vs Screen Horses',
      zh: '中炮對屏風馬',
    },
    summary: {
      vi: 'Thế trận kinh điển bậc nhất trong cờ tướng: Đỏ dùng Pháo đầu uy hiếp trung lộ, Đen dựng đôi Mã liên hoàn che chắn vững chắc.',
      en: 'The supreme classical clash of Xiangqi: Red attacks down the center while Black erects twin linked Screen Horses.',
      zh: '象棋史上最經典的佈局體系，紅方中炮強攻，黑方雙馬護中穩守反擊。',
    },
    redPlan: {
      vi: 'Đưa hai Mã lên bảo vệ trục giữa, mở Tốt 3 hoặc Tốt 7 để Xe xuất kích sớm và kiềm chế cặp Mã của Đen.',
      en: 'Bring both Horses up, push Pawn 3 or 7 to open Chariot lanes, and restrain Black’s center.',
      zh: '雙馬盤河或正馬出擊，挺起三兵或七兵活通馬路與車路。',
    },
    blackPlan: {
      vi: 'Dựng song Mã 3-7 bảo vệ Tốt đầu, tùy biến đẩy Tốt 3 hoặc Tốt 7 khắc chế Xe Đỏ trước khi phản công cánh yếu.',
      en: 'Link both Horses to fortify the center Pawn, advance Pawn 3 or 7, and strike on the flank.',
      zh: '雙馬聯防中卒，看準時機挺卒活馬反擊紅方薄弱側翼。',
    },
    canonicalMoves: ['h2e2', 'h9g7', 'h0g2', 'i9h9', 'i0h0', 'c6c5', 'b0c2', 'b9c7'],
    matchSequences: [
      ['h2e2', 'h9g7', 'h0g2', 'b9c7'],
      ['h2e2', 'b9c7', 'b0c2', 'h9g7'],
      ['h2e2', 'h9g7', 'h0g2', 'i9h9', 'i0h0', 'c6c5', 'b0c2', 'b9c7'],
      ['b2e2', 'b9c7', 'b0c2', 'h9g7'],
      ['b2e2', 'b9c7', 'b0c2', 'a9b9', 'a0b0', 'g6g5', 'h0g2', 'h9g7'],
    ],
  },
  {
    id: 'central-cannon-crossed-chariot',
    category: 'aggressive',
    chineseName: '中炮過河車對屏風馬',
    name: {
      vi: 'Pháo Đầu Quá Hà Xa đối Bình Phong Mã',
      en: 'Crossed Chariot vs Screen Horses',
      zh: '中炮過河車對屏風馬',
    },
    summary: {
      vi: 'Biến thế tấn công sắc bén: Đỏ cho Xe thẳng tiến sang sông đè thẳng tuyến Tốt 7 của Bình Phong Mã.',
      en: 'An aggressive variation where Red drives a Chariot across the river to pin Black’s 7th-file Horse and Pawn.',
      zh: '紅方強行過河車壓迫黑方卒林線，雙方在河界一帶展開激烈廝殺。',
    },
    redPlan: {
      vi: 'Duy trì áp lực Xe quá hà, kết hợp Thất Lộ Pháo hoặc Tấn Thất Binh xuyên phá tuyến phòng ngự của Mã Đen.',
      en: 'Maintain river pressure with the Chariot and combine Pawn or Cannon thrusts to break Black’s Horse camp.',
      zh: '以過河車牽制黑馬，配合中兵推進或五七炮發起猛攻。',
    },
    blackPlan: {
      vi: 'Có thể dùng Bình Pháo Đổi Xe (c8=9) để giải tỏa áp lực hoặc Tả Mã Bàn Hà đối công.',
      en: 'Use Cannon-to-file-9 to trade Chariots or push the Left-Horse-Across-River counterattack.',
      zh: '可走平炮兌車化解壓力，或架左馬盤河搶攻紅方中路。',
    },
    canonicalMoves: ['h2e2', 'h9g7', 'h0g2', 'i9h9', 'i0h0', 'c6c5', 'h0h6', 'b9c7'],
    matchSequences: [
      ['h2e2', 'h9g7', 'h0g2', 'i9h9', 'i0h0', 'c6c5', 'h0h6'],
      ['h2e2', 'h9g7', 'h0g2', 'i9h9', 'i0h0', 'c6c5', 'h0h6', 'b9c7'],
      ['b2e2', 'b9c7', 'b0c2', 'a9b9', 'a0b0', 'g6g5', 'b0b6'],
    ],
  },
  {
    id: 'five-seven-cannons',
    category: 'aggressive',
    chineseName: '五七炮對屏風馬',
    name: {
      vi: 'Ngũ Thất Pháo đối Bình Phong Mã',
      en: 'Five-Seven Cannons vs Screen Horses',
      zh: '五七炮對屏風馬',
    },
    summary: {
      vi: 'Đỏ bố trí Pháo đầu (lộ 5) kết hợp Pháo lộ 7 tạo song hỏa lực uy hiếp cánh Mã yếu của Bình Phong Mã.',
      en: 'Red pairs a Central Cannon on file 5 with a 7th-file Cannon to concentrate fire on Black’s 3rd-file flank.',
      zh: '紅方在五、七兩路架設雙炮，集中火力瞄準屏風馬薄弱的三路側翼。',
    },
    redPlan: {
      vi: 'Lợi dụng Xe trái hoành/thẳng kết hợp Pháo lộ 7 tấn công liên hoàn vào tuyến Tốt 3 và Tượng biên của Đen.',
      en: 'Coordinate the left Chariot and 7th-file Cannon to pound Black’s 3rd-file Horse and Elephant.',
      zh: '藉助左車出擊與七路炮瞄準底象，形成連環攻勢。',
    },
    blackPlan: {
      vi: 'Chú ý bảo vệ Tốt 3, tranh thủ bổ Sĩ Tượng hoặc phi Pháo quá hà phản kích vào trung lộ.',
      en: 'Reinforce the 3rd file with Advisors/Elephants and look for active Cannon counterplay.',
      zh: '謹慎守護三路弱點，適時補士象或進炮反擊紅中路。',
    },
    canonicalMoves: ['h2e2', 'h9g7', 'h0g2', 'c6c5', 'b2d2', 'b9c7'],
    matchSequences: [
      ['h2e2', 'h9g7', 'h0g2', 'c6c5', 'b2d2'],
      ['h2e2', 'h9g7', 'h0g2', 'c6c5', 'b2d2', 'b9c7'],
      ['h2e2', 'h9g7', 'h0g2', 'b9c7', 'b2d2'],
      ['b2e2', 'b9c7', 'b0c2', 'g6g5', 'h2f2'],
    ],
  },
  {
    id: 'same-direction-cannons',
    category: 'aggressive',
    chineseName: '順炮局',
    name: {
      vi: 'Thuận Pháo (Song Pháo Cùng Chiều)',
      en: 'Same-Direction Cannons',
      zh: '順炮局',
    },
    summary: {
      vi: 'Hai bên cùng đóng Pháo đầu ở cùng một cánh, mở ra thế trận đôi công cực kỳ quyết liệt và giàu đòn chiến thuật.',
      en: 'Both sides place Central Cannons on the same flank, sparking an uncompromising race in development and tactics.',
      zh: '雙方同方向架設中炮展開正面對攻，步步緊逼、殺機四伏。',
    },
    redPlan: {
      vi: 'Ưu tiên xuất Hoành Xa hoặc Trực Xa tốc độ cao, tranh đoạt trục lộ 4–6 trước khi Đen kịp ổn định cánh phải.',
      en: 'Prioritize rapid Chariot activation (Horizontal or Straight Chariot) to seize key central files first.',
      zh: '搶先出動直車或橫車爭奪肋道，搶佔攻殺先機。',
    },
    blackPlan: {
      vi: 'Dùng Hoành Xa hoặc Lưỡng Đầu Xà đối công song song, không để bị lép nhịp phát triển Xe.',
      en: 'Match Red’s tempo with Horizontal Chariot or Twin-Headed Snakes to keep counter-threats alive.',
      zh: '以橫車或兩頭蛇緊咬步調，在對攻中尋求反先機會。',
    },
    canonicalMoves: ['h2e2', 'h7e7', 'h0g2', 'h9g7', 'i0h0', 'i9h9', 'b0c2', 'b9c7'],
    matchSequences: [
      ['h2e2', 'h7e7'],
      ['b2e2', 'b7e7'],
      ['h2e2', 'h7e7', 'h0g2', 'h9g7'],
    ],
  },
  {
    id: 'opposite-direction-cannons',
    category: 'aggressive',
    chineseName: '列炮局',
    name: {
      vi: 'Nghịch Pháo (Liệt Pháo)',
      en: 'Opposite-Direction Cannons',
      zh: '列炮局',
    },
    summary: {
      vi: 'Đen đóng Pháo đầu ở cánh đối diện với Pháo đầu của Đỏ, tạo thế đối công chéo cánh đầy biến hóa và cạm bẫy.',
      en: 'Black swings the opposite Cannon to the center, producing an asymmetrical battle with fierce tactical traps.',
      zh: '黑方架起與紅方不同側的逆向中炮，雙方在對角與雙翼展開劇烈搏殺。',
    },
    redPlan: {
      vi: 'Phát triển cả hai Mã thuận lộ, xuất Xe kẹp sườn và khai thác cấu trúc quân hơi tách rời của Đen.',
      en: 'Develop both Horses harmoniously and use open Chariot files against Black’s looser flank.',
      zh: '正馬並進、雙車搶道，針對黑方側翼空虛處發起突擊。',
    },
    blackPlan: {
      vi: 'Không ngại xô xát sớm: tung Xe quá hà hoặc Pháo biên phản đòn vào tuyến Mã Pháo của Đỏ.',
      en: 'Embrace sharp tactics with quick Chariot pushes and side-Cannon strikes.',
      zh: '以攻代守，快速出動邊車或巡河炮反擊紅方薄弱點。',
    },
    canonicalMoves: ['h2e2', 'b7e7', 'h0g2', 'b9c7', 'i0h0', 'h9g7', 'b0c2', 'i9h9'],
    matchSequences: [
      ['h2e2', 'b7e7'],
      ['b2e2', 'h7e7'],
    ],
  },
  {
    id: 'sandwiched-horse',
    category: 'balanced',
    chineseName: '中炮對反宮馬',
    name: {
      vi: 'Pháo Đầu đối Phản Cung Mã',
      en: 'Central Cannon vs Sandwiched Horse',
      zh: '中炮對反宮馬',
    },
    summary: {
      vi: 'Đen chuyển Pháo sang lộ 6 (sĩ giác) kết hợp hai Mã bảo vệ chéo nhau — biến hóa phòng ngự phản công rất dẻo dai.',
      en: 'Black tucks a Cannon to file 6 behind linked Horses, building a resilient counter-punching fortress.',
      zh: '黑方架士角炮掩護雙馬，陣型富有彈性且伺機發動強勁反擊。',
    },
    redPlan: {
      vi: 'Đánh vào cánh Pháo vừa rời đi bằng Pháo đầu + Xe kẹp lộ 4–6 hoặc thúc Tốt 7 tạo thế công.',
      en: 'Target the vacated flank with Chariot/Pawn pressure while guarding against Black’s Cannon batteries.',
      zh: '趁黑側翼減弱時挺兵出車壓迫，並提防黑士角炮的暗伏殺著。',
    },
    blackPlan: {
      vi: 'Củng cố trung lộ chắc chắn rồi phản kích mạnh mẽ ở cánh trống bằng Xe hoặc Pháo lộ 6.',
      en: 'Solidify the palace first, then launch a flank counteroffensive with your active Rook and file-6 Cannon.',
      zh: '穩住中路後藉助士角炮與側翼車展開強勢反撲。',
    },
    canonicalMoves: ['h2e2', 'b9c7', 'h0g2', 'h7f7', 'i0h0', 'h9g7'],
    matchSequences: [
      ['h2e2', 'b9c7', 'h0g2', 'h7f7'],
      ['b2e2', 'h9g7', 'b0c2', 'b7d7'],
    ],
  },
  {
    id: 'single-horse-defense',
    category: 'positional',
    chineseName: '中炮對單提馬',
    name: {
      vi: 'Pháo Đầu đối Đơn Đề Mã',
      en: 'Central Cannon vs Single-Horse Defense',
      zh: '中炮對單提馬',
    },
    summary: {
      vi: 'Đen nhảy một Mã ra biên (lộ 1 hoặc lộ 9) để nhường đường cho Xe Pháo cùng cánh triển khai nhanh.',
      en: 'Black develops one Horse to the edge file, clearing the path for rapid flank Chariot activation.',
      zh: '黑方將一馬跳向邊路，騰出空間讓同側車炮快速展開反擊。',
    },
    redPlan: {
      vi: 'Chiếm trung lộ vững chắc, tránh vội vàng lao sâu vào cánh bẫy của Đen khi hai Xe chưa thông.',
      en: 'Control the central files patiently and coordinate both Chariots before launching a decisive strike.',
      zh: '穩固中路優勢，待雙車暢通後再尋找黑邊馬陣型的破綻。',
    },
    blackPlan: {
      vi: 'Mở đường Xe bên có Mã biên ra trận nhanh, phối hợp Hoành Xa tranh đoạt các tuyến trọng yếu.',
      en: 'Activate the Chariot on the edge-Horse wing quickly to challenge central control.',
      zh: '藉助邊馬掩護迅速出動大車，奪取關鍵要道展開反擊。',
    },
    canonicalMoves: ['h2e2', 'b9c7', 'h0g2', 'h9i7'],
    matchSequences: [
      ['h2e2', 'b9c7', 'h0g2', 'h9i7'],
      ['b2e2', 'h9g7', 'b0c2', 'b9a7'],
      ['h2e2', 'h9i7'],
      ['b2e2', 'b9a7'],
    ],
  },
  {
    id: 'pawn-opening',
    category: 'positional',
    chineseName: '仙人指路',
    name: {
      vi: 'Tiên Nhân Chỉ Lộ (Thăm Dò)',
      en: 'Pawn Opening (Immortal’s Guide)',
      zh: '仙人指路',
    },
    summary: {
      vi: 'Đẩy Tốt 3 hoặc Tốt 7 lên một nước — khai cuộc linh hoạt bậc nhất của các đại cao thủ để thăm dò ý đồ đối phương.',
      en: 'Pushing Pawn 3 or 7 one step — a subtle, flexible opening prized by Grandmasters to probe Black’s reply.',
      zh: '首步挺起三兵或七兵，投石問路試探對手應著，變化極為深奧靈活。',
    },
    redPlan: {
      vi: 'Tùy phản ứng của Đen để chuyển linh hoạt sang Pháo đầu, Phi Tượng hoặc Quá Cung Pháo.',
      en: 'Adapt fluidly to Black’s setup by transitioning into Central Cannon, Elephant, or Cross-Palace Cannon.',
      zh: '根據黑方應法靈活轉入中炮、飛相或過宮炮陣型。',
    },
    blackPlan: {
      vi: 'Phản đòn phổ biến nhất là Chốt Để Pháo (cùng cánh Tốt), Đối Binh Cuộc hoặc Phi Tượng.',
      en: 'Reply sharply with Pawn-Base Cannon on the same file, advance the opposing Pawn, or play Elephant.',
      zh: '常見應手有卒底炮（對攻）、對兵局或飛象局，各自成體系。',
    },
    canonicalMoves: ['c3c4'],
    matchSequences: [['c3c4'], ['g3g4']],
  },
  {
    id: 'pawn-vs-cannon',
    category: 'balanced',
    chineseName: '仙人指路對卒底炮',
    name: {
      vi: 'Tiên Nhân Chỉ Lộ đối Chốt Để Pháo',
      en: 'Pawn Opening vs Pawn-Base Cannon',
      zh: '仙人指路對卒底炮',
    },
    summary: {
      vi: 'Phản ứng sắc bén nhất trước Tiên Nhân Chỉ Lộ: Đen đưa Pháo vào lộ Tốt vừa tiến để phản công trực tiếp vào cánh Tốt đầu.',
      en: 'Black’s sharpest answer to the Pawn Opening, swinging a Cannon straight onto the pushed Pawn’s file.',
      zh: '應對仙人指路最銳利的招法，黑方架炮瞄準紅方剛挺起的三兵或七兵。',
    },
    redPlan: {
      vi: 'Nhảy Mã và phi Tượng củng cố trung lộ, kiềm chế sự chủ động của Pháo Đen.',
      en: 'Consolidate with Horse + Elephant development before contesting open files.',
      zh: '跳馬飛相鞏固中腹，隨後出車爭奪線路主導權。',
    },
    blackPlan: {
      vi: 'Khai thác hướng tấn công vào cánh Tốt của Đỏ, đẩy Tốt 3/7 và ra Xe nhanh tạo thế cân bằng động.',
      en: 'Use the Cannon-Pawn battery to press Red’s wing while rapidly mobilizing Horses and Chariots.',
      zh: '利用卒底炮牽制紅翼，快速出動車馬形成動態平衡。',
    },
    canonicalMoves: ['c3c4', 'h7e7', 'b0c2', 'h9g7', 'c0e2', 'b9c7'],
    matchSequences: [
      ['c3c4', 'h7e7'],
      ['g3g4', 'b7e7'],
    ],
  },
  {
    id: 'double-pawn',
    category: 'balanced',
    chineseName: '對兵局',
    name: {
      vi: 'Đối Binh Cuộc',
      en: 'Double Pawn Opening',
      zh: '對兵局',
    },
    summary: {
      vi: 'Hai bên cùng đẩy Tốt đối đầu, ưu tiên khai thông lộ Mã sớm để bước vào thế trận trung cuộc thiên về nội lực.',
      en: 'Both sides advance opposing Pawns to free their Horses early, leading to deep strategic middlegames.',
      zh: '雙方對挺三、七路兵卒，同時活通馬路，局勢穩健且極考驗中局功力。',
    },
    redPlan: {
      vi: 'Chủ động chuyển Pháo sang lộ 3/7 (Kim Câu Pháo hoặc Sĩ Giác Pháo) kết hợp song Mã linh hoạt.',
      en: 'Swing a Cannon to file 3 or 6 while developing both Horses toward the center.',
      zh: '可靈活轉架邊炮或士角炮，配合雙正馬奪取先手。',
    },
    blackPlan: {
      vi: 'Phát triển cân đối hai cánh, kiểm soát các điểm chốt trên tuyến hà.',
      en: 'Maintain balanced wing development and contest key riverbank outposts.',
      zh: '雙翼均衡展開，穩守河口要點伺機反擊。',
    },
    canonicalMoves: ['c3c4', 'c6c5', 'b2d2', 'h9g7', 'b0c2', 'b9c7'],
    matchSequences: [
      ['c3c4', 'c6c5'],
      ['g3g4', 'g6g5'],
    ],
  },
  {
    id: 'elephant-opening',
    category: 'positional',
    chineseName: '飛相局',
    name: {
      vi: 'Phi Tượng Cuộc',
      en: 'Elephant Opening',
      zh: '飛相局',
    },
    summary: {
      vi: 'Khởi thủ bay Tượng lên trung lộ: thế trận vững như bàn thạch, phòng thủ chắc chắn và chuyển công tự nhiên.',
      en: 'Opening with an Elephant to the center: rock-solid palace defense that transitions smoothly into middlegame strategy.',
      zh: '首步飛相鞏固中路，陣型穩若磐石，擅長以柔克剛轉入持久中局。',
    },
    redPlan: {
      vi: 'Lần lượt lên Mã trong, điều Pháo qua cung (Quá Cung Pháo) hoặc Hoành Xa đánh thế trận trường kỳ.',
      en: 'Follow with Horses and Cross-Palace Cannon to build lasting positional pressure.',
      zh: '接走正馬或過宮炮，在穩健推進中累積細微優勢。',
    },
    blackPlan: {
      vi: 'Thường phản công bằng Pháo qua cung, Tả Trung Pháo hoặc Thúc Tốt 7 để giành không gian.',
      en: 'Contest space with Left Central Cannon or by advancing Pawn 7.',
      zh: '常以左中炮或進七卒爭奪主動權。',
    },
    canonicalMoves: ['c0e2', 'h7e7', 'b0c2', 'h9g7', 'h0g2', 'i9h9'],
    matchSequences: [
      ['c0e2'],
      ['g0e2'],
    ],
  },
  {
    id: 'horse-opening',
    category: 'balanced',
    chineseName: '起馬局',
    name: {
      vi: 'Khởi Mã Cuộc',
      en: 'Horse Opening',
      zh: '起馬局',
    },
    summary: {
      vi: 'Nhảy Mã chính ngay nước đầu — kín đáo, linh hoạt, giữ nguyên khả năng chuyển sang Pháo đầu hay Phi Tượng.',
      en: 'Developing a central Horse on move one — solid and flexible, preserving all major setups.',
      zh: '首步跳正馬開局，進退自如，既能轉化為中炮也能搭配飛相。',
    },
    redPlan: {
      vi: 'Đẩy Tốt cùng cánh để mở thông đường Mã và chuẩn bị xuất Xe nhanh.',
      en: 'Push the flanking Pawn to open Horse mobility and activate the Chariot rapidly.',
      zh: '隨後挺兵活馬並迅速出車，力求陣型協調流暢。',
    },
    blackPlan: {
      vi: 'Có thể đẩy Tốt 7 kiềm chế Mã Đỏ hoặc đóng Pháo đầu tranh trung lộ sớm.',
      en: 'Advance Pawn 7 to restrain Red’s Horse or occupy the center with a Cannon.',
      zh: '可挺七卒制馬，或架中炮反客為主。',
    },
    canonicalMoves: ['b0c2', 'g6g5', 'h0g2', 'h9g7'],
    matchSequences: [
      ['b0c2'],
      ['h0g2'],
    ],
  },
  {
    id: 'cross-palace-cannon',
    category: 'balanced',
    chineseName: '過宮炮・士角炮',
    name: {
      vi: 'Quá Cung Pháo / Sĩ Giác Pháo',
      en: 'Cross-Palace & Corner Cannon',
      zh: '過宮炮・士角炮',
    },
    summary: {
      vi: 'Đưa Pháo sang lộ 4 hoặc lộ 6 ở tuyến sĩ giác để tập trung binh lực vào một cánh và che chắn trung cung.',
      en: 'Repositioning a Cannon across the palace to file 4 or 6, uniting heavy pieces on one wing.',
      zh: '將炮調往士角或過宮四、六路，聚集雙側子力並兼顧中路防守。',
    },
    redPlan: {
      vi: 'Nhanh chóng xuất Xe cánh trống, phối hợp song Mã tạo thế công nghiêng về một bên bàn cờ.',
      en: 'Mobilize the open Chariot rapidly while linking Horses behind the shifted Cannon.',
      zh: '快速出動空側大車，配合正馬形成側翼集結優勢。',
    },
    blackPlan: {
      vi: 'Thường đóng Pháo đầu ngay hoặc lên Mã/Tượng đối trọng trực tiếp vào cánh mạnh của Đỏ.',
      en: 'Challenge Red either with an immediate Central Cannon or solid Horse-Elephant harmony.',
      zh: '可還架中炮或穩步出子均衡應對。',
    },
    canonicalMoves: ['h2d2', 'h9g7', 'h0g2', 'i9h9'],
    matchSequences: [
      ['h2d2'],
      ['b2f2'],
      ['h2f2'],
      ['b2d2'],
    ],
  },
];

export function getOpeningById(id: string): OpeningEntry | undefined {
  return XIANGQI_OPENINGS.find((o) => o.id === id);
}

/**
 * Identify the most specific classical opening matching the start of `moveUcis`.
 */
export function detectOpening(moveUcis: string[]): OpeningEntry | null {
  if (moveUcis.length === 0) return null;

  let bestMatch: OpeningEntry | null = null;
  let bestPrefixLen = 0;

  for (const opening of XIANGQI_OPENINGS) {
    for (const seq of opening.matchSequences) {
      if (seq.length > moveUcis.length) continue;
      let matches = true;
      for (let i = 0; i < seq.length; i++) {
        if (seq[i] !== moveUcis[i]) {
          matches = false;
          break;
        }
      }
      if (matches && seq.length > bestPrefixLen) {
        bestPrefixLen = seq.length;
        bestMatch = opening;
      }
    }
  }

  return bestMatch;
}
