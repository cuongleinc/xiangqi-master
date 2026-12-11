import { STARTING_FEN } from '@repo/shared';

export type OpeningCategory = 'aggressive' | 'balanced' | 'positional';

export interface OpeningEntry {
  id: string;
  category: OpeningCategory;
  chineseName: string;
  classicSource: Record<'vi' | 'en' | 'zh', string>;
  name: Record<'vi' | 'en' | 'zh', string>;
  summary: Record<'vi' | 'en' | 'zh', string>;
  redPlan: Record<'vi' | 'en' | 'zh', string>;
  blackPlan: Record<'vi' | 'en' | 'zh', string>;
  keyLesson: Record<'vi' | 'en' | 'zh', string>;
  /** Full curated 14-ply classical opening manual from STARTING_FEN (verified legal & balanced by Pikafish NNUE) */
  canonicalMoves: string[];
  /** Detailed per-ply commentary (same length as canonicalMoves) in vi/en/zh */
  moveNotes: Record<'vi' | 'en' | 'zh', string[]>;
  /** Accepted UCI move prefixes (including left/right mirrors) for live PvC opening detection */
  matchSequences: string[][];
}

export const OPENING_START_FEN = STARTING_FEN;

export const XIANGQI_OPENINGS: OpeningEntry[] = [
  // ═══════════════════════════════════════════════════════════════════════
  // 1. Pháo Đầu Quá Hà Xa đối Bình Phong Mã (Bình Pháo Đổi Xe)
  // 1.P2=5 M8+7  2.M2+3 X9=8  3.X1=2 B7+1  4.X2+6 M2+3  5.B7+1 P8=9  6.X2=3 P9-1  7.M8+7 S4+5
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'central-cannon-crossed-chariot',
    category: 'aggressive',
    chineseName: '中炮過河車對屏風馬',
    classicSource: {
      vi: 'Kỳ Phổ Hiện Đại · Bình Pháo Đổi Xe',
      en: 'Modern Master Manual · File-9 Cannon Counter',
      zh: '現代名局棋譜・平炮兌車變例',
    },
    name: {
      vi: 'Pháo Đầu Quá Hà Xa đối Bình Phong Mã',
      en: 'Crossed Chariot vs Screen Horses',
      zh: '中炮過河車對屏風馬',
    },
    summary: {
      vi: 'Trận chiến tiêu biểu nhất của cờ tướng hiện đại: Đỏ phi Xe quá hà áp chế lộ 3, Đen dùng chiêu Bình Pháo Đổi Xe hóa giải và phản kích sắc sảo.',
      en: 'The flagship battle of modern Xiangqi: Red drives the Chariot across the river while Black counters with the classic File-9 Cannon Chariot-trade maneuver.',
      zh: '當代象棋最核心的佈局體系：紅方過河車強壓七路馬，黑方以平炮兌車巧妙周旋反擊。',
    },
    redPlan: {
      vi: 'Dùng Xe quá hà chiếm tuyến Tốt Đen (X2=3 đè Mã), thúc Tốt 7 kiềm chế rồi lên nốt Mã 8 hoàn thiện trận hình.',
      en: 'Pin Black’s Horse camp along the pawn rank with X2=3, push Pawn 7 to restrain Black, and complete both-Horse development.',
      zh: '以過河車壓馬尋求戰機，挺七兵活馬後再補左正馬，維持中路先手優勢。',
    },
    blackPlan: {
      vi: 'Dựng song Mã Bình Phong, dùng P8=9 rồi P9-1 (Bình Pháo Đổi Xe) nhử Xe Đỏ rời cánh hoặc ép đổi quân, củng cố Sĩ 4+5.',
      en: 'Erect twin Screen Horses, play P8=9 and P9-1 to relieve pressure on the open file, and anchor the palace with Advisor 4+5.',
      zh: '築起雙馬屏風陣，運用平炮兌車與退炮打車卸去壓力，再補士穩固中宮。',
    },
    keyLesson: {
      vi: 'Nước P8=9 kèm P9-1 của Đen là mẫu mực "dĩ nhu khắc cương": không để Xe Đỏ tự do càn quét tuyến Tốt.',
      en: 'Black’s P8=9 followed by P9-1 illustrates active defense: challenge the invading Rook before it dominates your rank.',
      zh: '黑方平炮兌車再退炮打車，展現「以巧制猛」的精髓，成功限制紅車橫行。',
    },
    canonicalMoves: [
      'h2e2', 'h9g7',
      'h0g2', 'i9h9',
      'i0h0', 'g6g5',
      'h0h6', 'b9c7',
      'c3c4', 'h7i7',
      'h6g6', 'i7i8',
      'b0c2', 'd9e8',
    ],
    moveNotes: {
      vi: [
        'Đỏ đóng Pháo đầu lộ 5, chiếm ngay trung lộ và ngắm thẳng Tốt đầu Đen.',
        'Đen nhảy Mã 8 lên lộ 7 giữ Tốt đầu, bước đầu dựng thế Bình Phong Mã.',
        'Đỏ nhảy Mã chính bảo vệ Pháo đầu và chuẩn bị xuất Xe phải.',
        'Đen bình Xe lộ 9 ra lộ 8, sẵn sàng tranh chấp đường thông.',
        'Đỏ xuất Trực Xa lộ 2 (X1=2), đây là Xe chủ lực chuẩn bị tiến thẳng sang sông.',
        'Đen đẩy Tốt 7+1 thông đường cho Mã 7 và hạn chế Mã Đỏ nhảy sang hà.',
        'Đỏ phi Xe quá hà (X2+6) đè trực tiếp tuyến Tốt của Đen — biến công sắc bén nhất.',
        'Đen nhảy tiếp Mã 2 lên 3 hoàn thành bộ đôi Bình Phong Mã bảo vệ trung lộ chắc chắn.',
        'Đỏ tiến Tốt 7+1 đối chọi trực diện để mở thông đường cho Mã trái và kìm cặp cánh phải Đen.',
        'Chiêu kinh điển "Bình Pháo Đổi Xe": Đen tách Pháo ra biên để lộ đường Xe 8 đấu trực tiếp với Xe Đỏ.',
        'Đỏ không đổi Xe mà bình Xe đè Mã lộ 3 (X2=3), giữ nguyên sức ép trên hàng Tốt Đen.',
        'Đen lùi Pháo 1 nước (P9-1) mở thông hoành tuyến hậu phương, chuẩn bị chuyển Pháo đánh đuổi Xe Đỏ.',
        'Đỏ lên nốt Mã 8+7 bảo vệ Tốt đầu và liên kết hoàn chỉnh hai cánh trước khi xô xát.',
        'Đen lên Sĩ 4+5 gia cố Tướng phủ — thế trận cân bằng mẫu mực (Pikafish đánh giá ~0.2).',
      ],
      en: [
        'Red swings the Cannon to file 5, seizing the center and aiming straight at Black’s central Pawn.',
        'Black jumps the Horse to guard the center Pawn, starting the Screen Horses fortress.',
        'Red develops the right Horse inward to shield the center and clear the Chariot lane.',
        'Black shifts the Rook out to file 8 to contest the main vertical highway.',
        'Red activates the Straight Chariot on file 2, ready to invade across the river.',
        'Black pushes Pawn 7 to free Horse mobility and contest riverbank space.',
        'Red drives the Chariot across the river onto Black’s pawn rank — the sharpest attacking line.',
        'Black completes the twin Screen Horses, interlocking central defense.',
        'Red pushes Pawn 7 to restrain Black’s right Horse and open the left wing.',
        'The famous Cannon-to-file-9 maneuver: Black uncovers Rook file 8 to invite a Chariot trade.',
        'Red declines the trade and pins Black’s Horse camp with R2=3.',
        'Black retreats the corner Cannon one rank, preparing to chase Red’s Rook along the pawn line.',
        'Red finishes Horse development on the left flank, uniting all defenders.',
        'Black bolsters the palace with Advisor 4+5, reaching textbook master equilibrium.',
      ],
      zh: [
        '紅方架中炮搶佔中路，直指黑方中卒與核心要害。',
        '黑方跳正馬守護中卒，構築屏風馬的第一道防線。',
        '紅方起正馬護炮並讓出右側車道，佈局穩健有力。',
        '黑方出直車佔據八路要道，與紅車隔河對峙。',
        '紅方出直車搶佔二路大線，準備發動過河攻勢。',
        '黑方挺七卒制馬活馬，限制紅方右翼子力施展。',
        '紅車直接過河壓迫黑方卒林線，乃中炮最強攻擊手。',
        '黑方跳起左正馬，雙馬連環的屏風馬陣型正式成形。',
        '紅挺七兵互制，為左馬開路並加強中腹控制。',
        '名手「平炮兌車」！黑亮出八路大車要求與紅過河車對換。',
        '紅車避兌平三路壓馬，繼續在黑方卒林線保持高壓牽制。',
        '黑退九路邊炮打通橫線，準備隨時平炮驅逐紅車。',
        '紅方跳左正馬連貫雙翼，完成全軍主力出動。',
        '黑方補右士鞏固宮城，雙方均勢進入中局大戰。',
      ],
    },
    matchSequences: [
      ['h2e2', 'h9g7', 'h0g2', 'i9h9', 'i0h0', 'g6g5', 'h0h6'],
      ['h2e2', 'h9g7', 'h0g2', 'i9h9', 'i0h0', 'c6c5', 'h0h6'],
      ['b2e2', 'b9c7', 'b0c2', 'a9b9', 'a0b0', 'g6g5', 'b0b6'],
    ],
  },

  // ═══════════════════════════════════════════════════════════════════════
  // 2. Pháo Đầu đối Bình Phong Mã (Tấn Thất Binh - Song Pháo Tuần Hà)
  // 1.P2=5 M8+7  2.M2+3 B7+1  3.X1=2 X9=8  4.B7+1 M2+3  5.M8+7 P2+4  6.B3+1 B7+1  7.X2+6 B7+1
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'central-cannon-screen-horses',
    category: 'balanced',
    chineseName: '中炮對屏風馬（進七兵）',
    classicSource: {
      vi: 'Mai Hoa Phổ · Pháo Đầu Tiến Thất Binh',
      en: 'Plum Blossom Manual · Pawn-7 Push',
      zh: '梅花譜・中炮進七兵對屏風馬',
    },
    name: {
      vi: 'Pháo Đầu Tiến Thất Binh đối Bình Phong Mã',
      en: 'Central Cannon (Pawn 7) vs Screen Horses',
      zh: '中炮進七兵對屏風馬',
    },
    summary: {
      vi: 'Biến cổ điển nơi Đỏ chủ động đẩy sớm Tốt 7 để kiềm cặp Mã, còn Đen dùng Tả Pháo Phong Xa (P2+4) ngăn Xe trái Đỏ xuất kích.',
      en: 'A classical battle where Red pushes Pawn 7 early to restrict Black’s Horses while Black locks down Red’s left flank with Cannon-across-river (P2+4).',
      zh: '古典名譜變例：紅方先挺七兵活馬，黑方則以左炮過河封鎖紅車，寸土必爭。',
    },
    redPlan: {
      vi: 'Kết hợp đôi Tốt 3 và 7 mở rộng biên độ hoạt động cho song Mã, rồi bất ngờ lao Xe quá hà truy kích điểm yếu cánh phải Đen.',
      en: 'Push both Pawns 3 and 7 to free both Horses, then pierce across the river with the right Rook once Black’s Cannon commits.',
      zh: '挺起七兵與三兵舒展雙馬，伺機以右車過河衝擊黑方防線。',
    },
    blackPlan: {
      vi: 'Dùng P2+4 khóa đường Xe 8 Đỏ và đe ăn Tốt 3, sau đó mạnh dạn cho Tốt 7 qua sông tạo đối trọng thực chiến.',
      en: 'Play Cannon P2+4 to blockade Red’s left Rook and pressure Pawn 3, then push Pawn 7 across the river for active counterplay.',
      zh: '左炮巡河封鎖紅左車並瞄準三兵，隨後大膽挺七卒渡河搶攻。',
    },
    keyLesson: {
      vi: 'Nước Pháo 2+4 phong tỏa lộ 8 (Tả Pháo Phong Xa) là vũ khí chiến lược cực mạnh của Bình Phong Mã khi đối thủ chưa xuất Xe trái.',
      en: 'Launching the Cannon to the opponent’s pawn rank (P2+4) paralyzes an undeveloped wing Chariot — timing is everything.',
      zh: '「左炮封車」是屏風馬克制慢出直車的利器，抓準紅車未動之際立即牽制。',
    },
    canonicalMoves: [
      'h2e2', 'h9g7',
      'h0g2', 'g6g5',
      'i0h0', 'i9h9',
      'c3c4', 'b9c7',
      'b0c2', 'b7b3',
      'g3g4', 'g5g4',
      'h0h6', 'g4g3',
    ],
    moveNotes: {
      vi: [
        'Đỏ khai cuộc Pháo đầu trung lộ tiêu chuẩn, gây sức ép ngay từ nước đầu tiên.',
        'Đen lên Mã 8+7 bảo vệ Tốt đầu theo phép Bình Phong Mã.',
        'Đỏ nhảy Mã phải làm căn trung lộ và chuẩn bị mở đường Xe lộ 2.',
        'Đen chủ động đẩy Tốt 7+1 trước, không cho Mã Đỏ dễ dàng vượt hà.',
        'Đỏ xuất Trực Xa chiếm đường dọc đẹp nhất bên cánh phải.',
        'Đen ra Xe lộ 8 đối mặt Xe Đỏ, sẵn sàng tranh chấp tuyến sườn.',
        'Đỏ đẩy Tốt 7+1 (Tấn Thất Binh) giữ cân bằng tuyến Tốt và mở đường Mã trái.',
        'Đen nhảy tiếp Mã 2+3 hoàn chỉnh song Mã Bình Phong che chắn chặt trung lộ.',
        'Đỏ nhảy Mã 8+7 đưa cả hai Mã lên vị trí chuẩn trước khi ra Xe trái.',
        'Đen tung chiêu "Tả Pháo Phong Xa" (P2+4) ghim chặt Xe trái Đỏ chưa kịp xuất động.',
        'Đỏ đẩy Tốt 3+1 chấp nhận đổi Tốt để giải tỏa ghim và mở đường tiến công.',
        'Đen lấy Tốt 7 ăn Tốt Đỏ, dẫn quân qua sông làm tiên phong khuấy đảo cánh phải.',
        'Đỏ chớp thời cơ phi Xe quá hà (X2+6), nhắm thẳng Pháo Đen vừa dâng cao và kẹp sườn.',
        'Đen tiến tiếp Tốt sang sông (B7+1) uy hiếp Mã 3 của Đỏ, tạo thế đối công cực kỳ căng thẳng.',
      ],
      en: [
        'Red opens with the classical Central Cannon, aiming directly down file 5.',
        'Black develops the right Horse inward to protect the center Pawn.',
        'Red follows with the standard right Horse to anchor the center.',
        'Black pushes Pawn 7 early to limit Red’s Horse outposts.',
        'Red activates the Straight Chariot onto file 2.',
        'Black counter-develops the Chariot to file 8.',
        'Red pushes Pawn 7 to gain space and open the left Horse.',
        'Black finishes the twin Screen Horses structure.',
        'Red brings the left Horse up before activating the left Chariot.',
        'Black launches Cannon P2+4 to blockade Red’s corner Rook and threaten Pawn 3.',
        'Red pushes Pawn 3 to challenge Black’s forward Pawn and open tactical lines.',
        'Black captures across the Pawn line with Pawn 7, breaking into the riverbank.',
        'Red immediately crosses the river with the Chariot (R2+6) to pressure Black’s exposed wing.',
        'Black pushes the passed Pawn deeper toward Red’s Horse camp — sharp mutual chances.',
      ],
      zh: [
        '紅方架設當頭炮，開局直接瞄準中宮。',
        '黑方跳右正馬守護中卒，穩守中路。',
        '紅方跳正馬鞏固中兵，為右車開路。',
        '黑方先挺七卒制馬，搶佔河口要勢。',
        '紅出直車佔領二路要道。',
        '黑亦出直車對峙，爭奪關鍵線路。',
        '紅挺七兵互制，暢通左翼馬路。',
        '黑補起左正馬，完整架成屏風馬雙防線。',
        '紅跳左正馬支援中路，蓄勢待發。',
        '黑方進炮巡河封鎖紅九路車，順勢窺伺三兵。',
        '紅挺三兵主動對兵，化解左翼受制之困。',
        '黑七卒渡河吃兵，在河界線取得反擊據點。',
        '紅趁勢跳出過河車壓迫黑方空虛側翼。',
        '黑卒再進直逼紅馬，雙方對攻極為平衡精彩。',
      ],
    },
    matchSequences: [
      ['h2e2', 'h9g7', 'h0g2', 'b9c7'],
      ['h2e2', 'b9c7', 'b0c2', 'h9g7'],
      ['h2e2', 'h9g7', 'h0g2', 'g6g5', 'i0h0', 'i9h9'],
      ['b2e2', 'b9c7', 'b0c2', 'h9g7'],
    ],
  },

  // ═══════════════════════════════════════════════════════════════════════
  // 3. Ngũ Thất Pháo Tiến Tam Binh đối Bình Phong Mã
  // 1.P2=5 M8+7  2.M2+3 X9=8  3.X1=2 M2+3  4.P8=7 B3+1  5.B3+1 S4+5  6.M8+9 M3+2  7.X9+1 T3+5
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'five-seven-cannons',
    category: 'aggressive',
    chineseName: '五七炮進三兵',
    classicSource: {
      vi: 'Kỳ Phổ Hiện Đại · Ngũ Thất Pháo',
      en: 'Modern Grandmaster Theory · 5-7 Cannons',
      zh: '現代大賽名局・五七炮進三兵',
    },
    name: {
      vi: 'Ngũ Thất Pháo Tiến Tam Binh đối Bình Phong Mã',
      en: 'Five-Seven Cannons vs Screen Horses',
      zh: '五七炮進三兵對屏風馬',
    },
    summary: {
      vi: 'Đỏ bố trí song Pháo lộ 5 và lộ 7 kết hợp Hoành Xa lộ 9 + Mã biên lộ 9 — trận hình tổng lực chuyên phá Bình Phong Mã cánh 3.',
      en: 'Red pairs Cannons on files 5 & 7 with an Edge Horse and Rising Chariot on the left wing to pound Black’s 3rd-file fortress.',
      zh: '紅方在五七兩路形成雙炮火力網，搭配九路邊馬高車全力攻打黑方三路弱點。',
    },
    redPlan: {
      vi: 'Dùng Pháo 7 ghim thẳng Tốt 3 và Tượng 3 Đen, nhảy Mã biên 8+9 nhường đường Xe 9+1 (Hoành Xa) chuyển cánh tham chiến cực nhanh.',
      en: 'Aim the 7th Cannon straight down Black’s file 3, tuck the left Horse to the edge (H8+9) and lift the left Rook (R9+1) for swift transfer.',
      zh: '以七路炮牽制黑三路馬象，左馬跳邊為九路橫車開道迅速轉翼集結。',
    },
    blackPlan: {
      vi: 'Đẩy Tốt 3+1 khai thông cánh yếu, sớm bổ Sĩ Tượng (S4+5, T3+5) liên hoàn và nhảy Mã 3+2 lên sông tranh cướp điểm nóng.',
      en: 'Push Pawn 3 to challenge the file, fortify the palace with Advisor & Elephant, and leap the 3rd-file Horse forward to neutralize the Cannon pin.',
      zh: '挺三卒爭先後立即補齊士象，更以馬3進2盤河主動化解雙炮壓迫。',
    },
    keyLesson: {
      vi: 'Trong Ngũ Thất Pháo, nhảy Mã biên (M8+9) để Xe trái lên hoành (X9+1) giải phóng toàn bộ sức mạnh cánh trái thay vì đi nước Xe thẳng chậm chạp.',
      en: 'Jumping the Horse to the edge (H8+9) unlocks the left Horizontal Rook (R9+1) — a master pattern for mobilizing both Chariots fast.',
      zh: '五七炮中「跳邊馬出橫車」乃精妙運子法門，讓九路大車迅速投入兩翼作戰。',
    },
    canonicalMoves: [
      'h2e2', 'h9g7',
      'h0g2', 'i9h9',
      'i0h0', 'b9c7',
      'b2c2', 'c6c5',
      'g3g4', 'd9e8',
      'b0a2', 'c7b5',
      'a0a1', 'c9e7',
    ],
    moveNotes: {
      vi: [
        'Đỏ vào Pháo đầu trung lộ mở màn thế trận tấn công chủ động.',
        'Đen lên Mã 8+7 bảo vệ trung lộ theo bài bản Bình Phong Mã.',
        'Đỏ nhảy Mã phải lên giữ Pháo đầu và mở đường Xe 1.',
        'Đen ra Trực Xa lộ 8 giữ đường dọc quan trọng.',
        'Đỏ xuất Trực Xa lộ 2 đối mặt song song với Xe Đen.',
        'Đen lên tiếp Mã 2+3 hoàn tất cặp Bình Phong Mã.',
        'Đỏ chuyển Pháo 8 sang lộ 7 (P8=7) — chính thức dựng thế trận Ngũ Thất Pháo lợi hại.',
        'Đen đẩy Tốt 3+1 mở thông đường Mã cánh phải và tránh bị Pháo 7 ghim trực diện.',
        'Đỏ tiến Tốt 3+1 (Tiến Tam Binh) mở đường cho Mã phải vượt hà hỗ trợ cánh 3.',
        'Đen bổ Sĩ 4+5 gia cố trung cung trước khi Đỏ kịp tập kết hỏa lực.',
        'Đỏ nhảy Mã biên (M8+9) nhường chỗ cho Pháo 7 thoái lui hoặc Xe trái cất bước.',
        'Đen nhảy Mã 3+2 lên hà cực kỳ linh hoạt, giải tỏa sức ép cánh yếu và chuẩn bị phản kích.',
        'Đỏ lên Hoành Xa lộ 9 (X9+1), sẵn sàng chuyển sang cánh phải (lộ 4 hoặc 6) hợp công.',
        'Đen phi Tượng 3+5 liên hoàn Sĩ Tượng, đội hình phòng ngự cực kỳ vững chắc và cân bằng.',
      ],
      en: [
        'Red swings the Cannon to file 5 to initiate central pressure.',
        'Black defends the center Pawn with the right Screen Horse.',
        'Red develops the right Horse toward the center.',
        'Black deploys the left Chariot to the open 8th file.',
        'Red activates the right Straight Chariot on file 2.',
        'Black completes the classic twin Screen Horses defense.',
        'Red shifts Cannon 8 to file 7 — forming the renowned Five-Seven Cannons battery.',
        'Black pushes Pawn 3 to give the pinned 3rd-file Horse breathing room.',
        'Red advances Pawn 3 to expand the right flank and prepare Horse support.',
        'Black fortifies the center with Advisor 4+5 ahead of Red’s buildup.',
        'Red tucks the left Horse to the edge file, clearing the path for a Horizontal Rook.',
        'Black leaps the 3rd-file Horse across to file 2, actively unpinning and creating counterplay.',
        'Red lifts the left Rook one rank (R9+1) for swift lateral transfer to key files.',
        'Black connects Elephant 3+5 to complete a rock-solid, harmonious fortress.',
      ],
      zh: [
        '紅擺中炮先聲奪人，搶奪中路主動權。',
        '黑方起右正馬守中卒。',
        '紅起正馬護炮，陣型穩實。',
        '黑方出直車佔八路要線。',
        '紅出二路直車與黑針鋒相對。',
        '黑再起左正馬，構築屏風馬。',
        '紅平炮七路形成「五七炮」，雙炮火力直壓黑三路。',
        '黑挺三卒活馬，減輕七路炮對三路線的壓力。',
        '紅挺三兵，為右馬盤河作好準備。',
        '黑方先補中士穩固防線。',
        '紅跳邊馬（馬八進九），巧妙騰出九路車通道。',
        '黑馬三進二躍向河沿，靈活解套並伺機反撲。',
        '紅起九路橫車準備隨時轉線參戰。',
        '黑飛三路象連起士象，形成銅牆鐵壁的均衡局面。',
      ],
    },
    matchSequences: [
      ['h2e2', 'h9g7', 'h0g2', 'i9h9', 'i0h0', 'b9c7', 'b2c2'],
      ['h2e2', 'h9g7', 'h0g2', 'c6c5', 'b2c2'],
      ['h2e2', 'h9g7', 'h0g2', 'c6c5', 'b2d2'],
      ['b2e2', 'b9c7', 'b0c2', 'g6g5', 'h2g2'],
    ],
  },

  // ═══════════════════════════════════════════════════════════════════════
  // 4. Thuận Pháo Trực Xa đối Hoành Xa (Quất Trung Bí kinh điển)
  // 1.P2=5 P8=5  2.M2+3 M8+7  3.X1=2 X9+1  4.M8+7 M2+3  5.B7+1 X9=4  6.B3+1 X4+3  7.M3+4 X4=6
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'same-direction-cannons',
    category: 'aggressive',
    chineseName: '順炮直車對橫車',
    classicSource: {
      vi: 'Quất Trung Bí (橘中秘) · Thuận Pháo Kinh Điển',
      en: 'Secret in the Tangerine (橘中秘) · Same-Direction',
      zh: '《橘中秘》・順炮直車破橫車（現代演進）',
    },
    name: {
      vi: 'Thuận Pháo Trực Xa đối Hoành Xa',
      en: 'Same-Direction Cannons (Straight vs Horizontal Rook)',
      zh: '順炮直車對橫車',
    },
    summary: {
      vi: 'Tác phẩm kinh điển bậc nhất trong cổ phổ "Quất Trung Bí": hai bên cùng đóng Pháo đầu một cánh, Đỏ đi Trực Xa, Đen dùng Hoành Xa đột kích trục sườn.',
      en: 'Immortalized in the 17th-century classic "Secret in the Tangerine": Red chooses a Straight Rook against Black’s rapid Horizontal Rook flank invasion.',
      zh: '傳世古譜《橘中秘》名局：雙方同向架設中炮對攻，紅走直車而黑出橫車搶佔肋道，殺機四伏。',
    },
    redPlan: {
      vi: 'Mở thông cả hai Tốt 3 & 7 cho Mã 3 phóng qua sông (M3+4) vừa giữ trung lộ vừa tấn công Xe tuần hà Đen.',
      en: 'Advance both Pawns 3 & 7 so the right Horse leaps across the river (H3+4) to contest Black’s active Horizontal Rook.',
      zh: '雙挺三七兵活通雙馬，再躍盤河馬與黑方橫車抗衡。',
    },
    blackPlan: {
      vi: 'Dùng Hoành Xa (X9+1 rồi X9=4) chiếm trục sườn 4 rất nhanh, tiến lên tuyến hà (X4+3) rồi đảo sang lộ 6 (X4=6) đe dọa trực tiếp cánh yếu của Đỏ.',
      en: 'Lift the Horizontal Rook (R9+1, R9=4) onto the key file 4, advance to the riverbank, and swing to file 6 to tie down Red.',
      zh: '速出橫車佔四路肋道，進車巡河後再平六路靈活調動，反先能力極強。',
    },
    keyLesson: {
      vi: 'Trong Thuận Pháo, nhịp độ là sinh tử: ai chậm xuất Xe hoặc giữ trung lộ lỏng lẻo sẽ bị Hoành Xa xuyên thủng sườn.',
      en: 'In Same-Direction Cannons, tempo decides everything: every move must develop a major piece or open a Chariot file.',
      zh: '順炮局講究分秒必爭，橫車搶佔肋道與盤河馬爭雄，展現「快、狠、準」的對攻哲學。',
    },
    canonicalMoves: [
      'h2e2', 'h7e7',
      'h0g2', 'h9g7',
      'i0h0', 'i9i8',
      'b0c2', 'b9c7',
      'c3c4', 'i8d8',
      'g3g4', 'd8d5',
      'g2f4', 'd5f5',
    ],
    moveNotes: {
      vi: [
        'Đỏ đóng Pháo đầu lộ 2→5 mở màn trận Thuận Pháo quen thuộc.',
        'Đen đáp trả ngay bằng Pháo 8=5 cùng phía — tuyên bố không nhường thế chủ công!',
        'Đỏ lên Mã 2+3 bảo vệ Pháo đầu và dọn đường cho Xe lộ 1.',
        'Đen cũng nhảy Mã 8+7 đối xứng bảo vệ Pháo đầu cánh phải.',
        'Đỏ chọn "Trực Xa" (X1=2) nhằm đánh chiếm đường dọc nhanh nhất.',
        'Đen chọn "Hoành Xa" (X9+1) — đúng bài pháp trong cổ phổ Quất Trung Bí để chuyển trục chiến.',
        'Đỏ nhảy nốt Mã 8+7 giữ cân đối lực lượng hai cánh.',
        'Đen cũng lên Mã 2+3 — cả hai bên đều xuất trọn Pháo và song Mã cực gọn gàng.',
        'Đỏ đẩy Tốt 7+1 mở đường cho Xe 9 xuất trận và tạo khoảng trống cho Mã.',
        'Đen điều Hoành Xa chiếm trục sườn lộ 4 (X9=4), ngắm thẳng huyệt sĩ giác Đỏ.',
        'Đỏ tiến tiếp Tốt 3+1 khai thông nốt lộ Mã 3 — chuẩn bị phản công.',
        'Đen tiến Xe tuần hà (X4+3) giữ tuyến giữa, sẵn sàng chuyển ngang công sát hoặc ăn Tốt.',
        'Đỏ tung Mã 3+4 (Bàn Hà Mã) lên tuyến hà tranh chấp trực diện không gian trung tâm.',
        'Đen đảo Xe sang lộ 6 (X4=6) đè Tượng/Mã và chuyển hướng tấn công sang cánh kia — thế cờ đôi công mãn nhãn!',
      ],
      en: [
        'Red places the Cannon on file 5 to open aggressively.',
        'Black mirrors on the same side (P8=5) — igniting the Same-Direction Cannons duel.',
        'Red develops the right Horse inward to protect the center.',
        'Black replies symmetrically with Horse 8+7.',
        'Red activates the Straight Chariot on file 2.',
        'Black picks the Horizontal Chariot (R9+1) — classic Tangerine Manual counter-system.',
        'Red brings out the left Horse for balanced harmony.',
        'Black mirrors with the left Horse — rapid full mobilization by both sides.',
        'Red pushes Pawn 7 to free the left flank.',
        'Black swings the Horizontal Rook onto critical file 4, eyeing Red’s palace corner.',
        'Red pushes Pawn 3 to clear the path for an aggressive Horse jump.',
        'Black advances the Rook to the riverbank (R4+3), controlling key central ranks.',
        'Red leaps the right Horse across to the riverbank (H3+4) to fight for central space.',
        'Black glides the Rook across to file 6 (R4=6), maintaining sharp dynamic tension.',
      ],
      zh: [
        '紅方擺當頭炮搶先，拉開順炮戰幕。',
        '黑亦平同側炮還架中炮，毫不退讓展開對攻。',
        '紅起正馬護炮，準備出直車。',
        '黑跳右正馬應對，步調一致。',
        '紅出二路直車，爭取最快速成軍。',
        '黑走「橫車」（車9進1），乃《橘中秘》標準應戰佈局。',
        '紅補左正馬均衡兩翼。',
        '黑亦起左馬，雙方大子迅速出籠。',
        '紅挺七兵活馬並為左車開路。',
        '黑橫車平四路佔領肋道，威脅紅方士角。',
        '紅進三兵開通右馬前進路線。',
        '黑車四進三佔據巡河要津，進退自如。',
        '紅方果斷躍出盤河馬（馬三進四）爭奪腹地。',
        '黑車平六路轉換攻防重心，對攻局勢旗鼓相當。',
      ],
    },
    matchSequences: [
      ['h2e2', 'h7e7'],
      ['b2e2', 'b7e7'],
    ],
  },

  // ═══════════════════════════════════════════════════════════════════════
  // 5. Nghịch Pháo (Liệt Thủ Pháo - Mai Hoa Phổ kinh điển)
  // 1.P2=5 P2=5  2.M2+3 M2+3  3.X1=2 X1=2  4.P8=6 P8=7  5.X2+8 X2+8  6.P5-1 B7+1  7.T3+5 X2-1
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'opposite-direction-cannons',
    category: 'aggressive',
    chineseName: '列手炮（梅花譜）',
    classicSource: {
      vi: 'Mai Hoa Phổ (梅花譜) · Nghịch Pháo Đôi Công',
      en: 'Plum Blossom Manual · Opposite-Direction',
      zh: '《梅花譜》・列手炮對攻名局',
    },
    name: {
      vi: 'Nghịch Pháo / Liệt Thủ Pháo (Mai Hoa Phổ)',
      en: 'Opposite-Direction Cannons (Plum Blossom)',
      zh: '列手炮對攻局',
    },
    summary: {
      vi: 'Trận chiến rực lửa bậc nhất cổ phổ "Mai Hoa Phổ": hai bên đóng Pháo đầu nghịch hướng rồi phóng song Xe thẳng xuống đáy đối phương ăn Tượng kẹp tuyến.',
      en: 'A fiery Plum Blossom Manual classic: opposing Cannons ignite an immediate wing-race where both Chariots plunge all the way down to the enemy baseline.',
      zh: '《梅花譜》中殺氣最盛的陣型：紅黑逆向架中炮，各自放開邊馬翼，雙車直衝對方底線展開殊死對攻。',
    },
    redPlan: {
      vi: 'Chuyển Pháo 8=6 che Sĩ và mở đường cho Xe cánh kia, phi Xe xuống tuyến Tốt/đáy rồi thoái Pháo 5-1 chuẩn bị công sát từ hai tuyến.',
      en: 'Tuck Cannon 8 to file 6, plunge the Chariot to file-2 baseline, and drop Central Cannon back (P5-1) while linking the Elephant.',
      zh: '平士角炮穩固防守並讓車衝底，配合退中炮與飛象展開立體反擊。',
    },
    blackPlan: {
      vi: 'Cũng xuất Xe lộ 2 đối xứng đâm thẳng xuống đáy Đỏ để kìm hãm Tượng Tướng, sau đó thúc Tốt 7 và lùi Xe về hàng Tốt đối công.',
      en: 'Shoot the Chariot down to Red’s baseline symmetrically, push Pawn 7, and lift back one rank to attack from the behind-the-lines.',
      zh: '黑方同樣出直車直插紅方底線牽制，挺七卒後退車捉子，互不相讓。',
    },
    keyLesson: {
      vi: 'Khi hai bên cùng đóng Nghịch Pháo, không nên tham công bằng Pháo 5 quá sớm khi cánh mình hở; biết lùi Pháo 5-1 và bổ Tượng giữ đáy sẽ giữ cân bằng sinh tử.',
      en: 'In Opposite-Direction battles, guarding your own back rank (retreating the Cannon and linking Elephants) is just as vital as plunging deep.',
      zh: '列手炮對攻中「攻不忘守」：適時退中炮與飛相補底，方能在車衝底線的混戰中立於不敗。',
    },
    canonicalMoves: [
      'h2e2', 'b7e7',
      'h0g2', 'b9c7',
      'i0h0', 'a9b9',
      'b2d2', 'h7g7',
      'h0h8', 'b9b1',
      'e2e1', 'g6g5',
      'g0e2', 'b1b2',
    ],
    moveNotes: {
      vi: [
        'Đỏ đóng Pháo đầu cánh phải (lộ 2→5) mở màn chiến dịch tấn công.',
        'Đen đóng Pháo đầu ở cánh ngược lại (lộ 2→5 của Đen) — chính thức thành trận Nghịch Pháo (Liệt Thủ Pháo)!',
        'Đỏ nhảy Mã cánh phải giữ Pháo đầu và mở cửa xuất Xe.',
        'Đen nhảy Mã cùng cánh với Pháo đầu của mình — trận thế xoắn chéo cực kỳ gay cấn.',
        'Đỏ nhanh chóng xuất Trực Xa chiếm đường mở thẳng hướng Mã yếu bên kia của Đen.',
        'Đen cũng xuất Xe lộ 2 đối xứng — cả hai cánh trái-phải đều mở toang đường Xe!',
        'Đỏ tách Pháo 8 sang lộ 6 (Sĩ Giác Pháo), vừa che cánh vừa chuẩn bị chuyển hướng tấn công.',
        'Đen chuyển Pháo 8 sang lộ 7 ngắm thẳng điểm Tượng lộ 3 bên cánh phải Đỏ.',
        'Đỏ phóng Xe thẳng xuống áp sát tuyến đáy (X2+8), ghim chặt hậu phương của Đen.',
        'Đen không hề nao núng, cũng phi Xe thẳng xuống áp sát tuyến đáy Đỏ (X2+8) trả đòn ngay lập tức!',
        'Nước phòng ngự cao tay: Đỏ lùi Pháo đầu 1 bước (P5-1) vừa giữ Tượng đáy vừa mở khả năng bình Pháo đánh Xe Đen.',
        'Đen đẩy Tốt 7+1 thông đường Mã 7 và chuẩn bị đưa thêm quân vượt hà tiếp ứng.',
        'Đỏ bay Tượng 3+5 bảo vệ trung cung và kết nối đôi Tượng chống Xe đáy Đen.',
        'Đen giật Xe lên tuyến Tốt/Tượng (X2-1) nhắm vào các quân chưa kịp bảo vệ của Đỏ — cực kỳ căng thẳng.',
      ],
      en: [
        'Red opens with Central Cannon from the right wing.',
        'Black places the opposite Cannon on file 5 — the explosive Opposite-Direction Cannons!',
        'Red develops the right Horse behind the Cannon.',
        'Black develops the corresponding Horse on the active wing.',
        'Red activates the Straight Chariot down the open file 2.',
        'Black immediately mirrors with the Chariot on Black’s file 2.',
        'Red shifts Cannon 8 to file 6 to reinforce the palace and stay flexible.',
        'Black moves the back Cannon to file 7, eyeing Red’s 3rd-file Elephant.',
        'Red plunges the Chariot deep onto Black’s Horse-Elephant rank (R2+8)!',
        'Black fires straight back by plunging the Chariot onto Red’s baseline (R2+8)!',
        'Alert defense: Red retreats the Central Cannon one rank (P5-1) to guard the palace and threaten counter-pins.',
        'Black advances Pawn 7 to loosen Red’s wing and activate the resting Horse.',
        'Red connects Elephant 3+5 to protect the back rank against the invading Rook.',
        'Black lifts the deep Rook up one rank (R2-1) to snipe laterally — sharp tactical tension.',
      ],
      zh: [
        '紅擺右中炮開局。',
        '黑方架起對側中炮，形成激烈的「列手炮」（逆向對攻）。',
        '紅跳正馬護中並亮出車道。',
        '黑亦起同側正馬，雙方斜線交鋒。',
        '紅速出直車佔二路。',
        '黑同樣出二路直車，兩條大線同時敞開。',
        '紅平士角炮穩固宮城並留出變化。',
        '黑平炮七路瞄準紅三路底象。',
        '紅車長驅直入沉底壓迫黑方後防！',
        '黑方毫不示弱，同樣直車沉底反鎖紅營，互別苗頭。',
        '紅退中炮一格兼具防守與隨時平炮打車之妙。',
        '黑挺七卒準備活通右翼子力。',
        '紅飛相鞏固後防線，避免底車成患。',
        '黑底車上提一線隨時橫掃，局面張力十足。',
      ],
    },
    matchSequences: [
      ['h2e2', 'b7e7'],
      ['b2e2', 'h7e7'],
    ],
  },

  // ═══════════════════════════════════════════════════════════════════════
  // 6. Pháo Đầu đối Phản Cung Mã
  // 1.P2=5 M2+3  2.M2+3 P8=6  3.X1=2 M8+7  4.B3+1 B3+1  5.M8+9 T7+5  6.P8=7 X1=2  7.X9=8 P2+4
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'sandwiched-horse',
    category: 'balanced',
    chineseName: '中炮對反宮馬',
    classicSource: {
      vi: 'Kỳ Phổ Cổ Điển & Hồ Vinh Hoa Cải Tiến',
      en: 'Hồ Vinh Hoa (Hu Ronghua) · Sandwiched Horse',
      zh: '胡榮華革新名譜・中炮對反宮馬',
    },
    name: {
      vi: 'Pháo Đầu đối Phản Cung Mã',
      en: 'Central Cannon vs Sandwiched Horse',
      zh: '中炮對反宮馬',
    },
    summary: {
      vi: 'Trận phòng ngự phản công cực kỳ dẻo dai được danh thủ Hồ Vinh Hoa nâng tầm: Đen kẹp Pháo vào sĩ giác lộ 6 (P8=6) ở giữa song Mã bảo vệ nhau chéo cánh.',
      en: 'A resilient counter-punching fortress popularized by Grandmaster Hu Ronghua: Black tucks a Cannon onto file 6 sandwiched between linked Horses.',
      zh: '由「胡司令」胡榮華發揚光大的韌性佈局：黑方架士角炮於雙馬之間，防中有攻、彈性十足。',
    },
    redPlan: {
      vi: 'Tấn công cánh lộ 3 của Đen bằng Ngũ Thất Pháo + Mã biên + Hoành Xa lộ 8 để khoét vào bên Pháo Đen vừa rút đi.',
      en: 'Build a Five-Seven Cannons formation with Edge Horse and left Rook to attack the side Black’s Cannon vacated.',
      zh: '組織五七炮配合邊馬與九路車，集中打擊黑方棄守的側翼。',
    },
    blackPlan: {
      vi: 'Lót Pháo sĩ giác chắc chắn, thúc Tốt 3 và phi Tượng 7+5 bảo vệ trung lộ, sau đó bất ngờ phóng Pháo 2+4 phong tỏa ngược cánh Đỏ.',
      en: 'Secure the center with the file-6 Cannon and Elephant 7+5, then swing the other Cannon up the flank (P2+4) to pin Red’s wing.',
      zh: '士角炮配合飛七象固守中腹後，果斷進二路炮巡河反鎖紅左翼。',
    },
    keyLesson: {
      vi: 'Phản Cung Mã thắng ở sự "tĩnh chế động": trung lộ kín kẽ nhờ Pháo Sĩ giác + Tượng, để dành Pháo còn lại đánh úp cánh yếu đối phương.',
      en: 'Sandwiched Horse thrives on patience: let the file-6 Cannon fortify your center before counterattacking on the open flank.',
      zh: '反宮馬的精髓在於先築好士角炮鐵桶陣，再以另一翼炮車展開凌厲反擊。',
    },
    canonicalMoves: [
      'h2e2', 'b9c7',
      'h0g2', 'h7f7',
      'i0h0', 'h9g7',
      'g3g4', 'c6c5',
      'b0a2', 'g9e7',
      'b2c2', 'a9b9',
      'a0b0', 'b7b3',
    ],
    moveNotes: {
      vi: [
        'Đỏ đóng Pháo đầu khai chiến.',
        'Đen nhảy Mã trái (M2+3) giữ trước một bên trung lộ — dấu hiệu dẫn vào trận Phản Cung Mã.',
        'Đỏ nhảy Mã 2+3 bảo vệ Tốt đầu như thường lệ.',
        'Đen chuyển Pháo 8 sang lộ 6 (P8=6, Sĩ Giác Pháo) — chính thức hình thành Phản Cung Mã!',
        'Đỏ xuất Trực Xa lộ 2 khai thông cánh phải.',
        'Đen lên tiếp Mã 8+7 kẹp chặt lấy Pháo lộ 6 ở giữa: thế trận "Phản Cung Mã" hoàn chỉnh.',
        'Đỏ đẩy Tốt 3+1 mở lối cho Mã 3 và thăm dò cánh phải Đen.',
        'Đen đẩy Tốt 3+1 giữ đường cho Mã 3 nhảy lên và tránh bị Đỏ ép thế.',
        'Đỏ nhảy Mã biên (M8+9) nhằm mở đường cho Xe 9 xuất kích và Pháo 8 chuyển lộ.',
        'Đen phi Tượng 7+5 liên kết với Pháo sĩ giác, che chắn tuyến đáy vô cùng chắc chắn.',
        'Đỏ chỉnh Pháo 8=7 lập Ngũ Thất Pháo gây sức ép lên cánh Mã 3 của Đen.',
        'Đen xuất Xe cánh trái lộ 1=2 (bên Pháo đang chờ sẵn) phản kích ngay vào sườn phải Đỏ.',
        'Đỏ nhanh chóng xuất nốt Xe trái lộ 8 tránh bị phong tỏa.',
        'Đen phi Pháo 2+4 lên tuyến hà kiềm chế ngược lại hai cánh Đỏ — cân bằng chuẩn xác!',
      ],
      en: [
        'Red opens with the Central Cannon.',
        'Black develops the left Horse (H2+3) first — signaling a flexible defense.',
        'Red activates the right Horse inward.',
        'Black tucks the right Cannon to file 6 — establishing the Sandwiched Horse formation!',
        'Red deploys the right Straight Chariot onto file 2.',
        'Black finishes with Horse 8+7, sandwiching the Cannon safely between both Horses.',
        'Red pushes Pawn 3 to probe Black’s wing.',
        'Black advances Pawn 3 to hold space and free the left Horse.',
        'Red plays the Edge Horse (H8+9) to clear the path for left-wing mobilization.',
        'Black links Elephant 7+5, reinforcing the central fortress behind the file-6 Cannon.',
        'Red shifts Cannon 8 to file 7, forming the Five-Seven Cannons attack.',
        'Black activates the Chariot on file 2 (behind the flanking Cannon) to counter-threaten.',
        'Red hastens to deploy the left Chariot onto file 8.',
        'Black leaps the flank Cannon to the riverbank (P2+4) — complete balance.',
      ],
      zh: [
        '紅擺中炮先手開局。',
        '黑先跳左正馬，保留多重變陣可能。',
        '紅起正馬穩固中兵。',
        '黑平炮六路架「士角炮」，正式邁入反宮馬體系。',
        '紅出直車搶佔二路大線。',
        '黑再跳右正馬夾住士角炮，反宮馬陣型圓滿完成。',
        '紅挺三兵試探黑方翼線。',
        '黑亦挺三卒爭奪空間並護馬。',
        '紅跳九路邊馬，為八路炮與九路車讓道。',
        '黑飛七路象與士角炮呼應，中腹防守滴水不漏。',
        '紅平七路炮組成五七炮施壓。',
        '黑出二路直車呼應邊翼大炮展開反制。',
        '紅趕緊出動九路車佔八路，避免受封鎖。',
        '黑進二路巡河炮反制紅翼，雙方平分秋色。',
      ],
    },
    matchSequences: [
      ['h2e2', 'b9c7', 'h0g2', 'h7f7'],
      ['b2e2', 'h9g7', 'b0c2', 'b7d7'],
    ],
  },

  // ═══════════════════════════════════════════════════════════════════════
  // 7. Pháo Đầu đối Đơn Đề Mã
  // 1.P2=5 M2+3  2.M2+3 M8+9  3.X1=2 X9=8  4.B7+1 P2=1  5.M8+7 X1=2  6.X9=8 X2+4  7.M7+6 B9+1
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'single-horse-defense',
    category: 'positional',
    chineseName: '中炮對單提馬',
    classicSource: {
      vi: 'Kỳ Phổ Đại Sư · Đơn Đề Mã Phản Công',
      en: 'Classical Defensive Manual · Single-Horse',
      zh: '大師佈局棋譜・中炮對單提馬',
    },
    name: {
      vi: 'Pháo Đầu đối Đơn Đề Mã',
      en: 'Central Cannon vs Single-Horse Defense',
      zh: '中炮對單提馬',
    },
    summary: {
      vi: 'Thế trận cổ điển đầy bản lĩnh của bên đi hậu: Đen chủ động nhảy Mã 8 ra biên (M8+9) nhường đường cho Xe Pháo cùng cánh phóng ra tức thì.',
      en: 'A bold classical defensive choice: Black leaps one Horse to the edge file (H8+9) so both Chariots and Cannons flood into action.',
      zh: '黑方跳一邊馬至九路，故意讓出寬廣車道使雙車雙炮快速出擊，以穩中求變克制中炮。',
    },
    redPlan: {
      vi: 'Phát triển hai Mã chính quy (M2+3, M8+7), mở Tốt 7 cho Mã 7 phóng lên hà (M7+6) kiểm soát trận địa trung tâm.',
      en: 'Develop twin central Horses and push Pawn 7 so the left Horse springs to the riverbank (H7+6) to seize central outposts.',
      zh: '雙正馬並進，挺七兵後躍左馬盤河搶佔制高點。',
    },
    blackPlan: {
      vi: 'Đưa Pháo 2 ra biên (P2=1) mở thông cho Xe cánh trái đi thẳng (X1=2) rồi phi tuần hà (X2+4), kết hợp thúc Tốt biên 9+1 thông Mã.',
      en: 'Slide Cannon 2 to the edge (P2=1) to unleash the left Chariot (R1=2, R2+4) and push the edge Pawn (P9+1) to activate the edge Horse.',
      zh: '平邊炮（炮2平1）快速亮出二路大車進佔河口，再挺九路邊卒活通邊馬。',
    },
    keyLesson: {
      vi: 'Nhảy Mã biên không phải thụ động — nó giải phóng Xe Pháo cùng bên hoạt động tự do và mở ngòi cho Tốt biên đẩy Mã lên phản kích.',
      en: 'An Edge Horse is never passive if you back it up with edge-Pawn advances and rapid wing-Chariot mobilization.',
      zh: '單提馬看似退讓實則靈動：藉由邊卒掩護邊馬躍進，換取雙車快速搶道的實效。',
    },
    canonicalMoves: [
      'h2e2', 'b9c7',
      'h0g2', 'h9i7',
      'i0h0', 'i9h9',
      'c3c4', 'b7a7',
      'b0c2', 'a9b9',
      'a0b0', 'b9b5',
      'c2d4', 'i6i5',
    ],
    moveNotes: {
      vi: [
        'Đỏ khởi thủ Pháo đầu trung lộ uy hiếp hàng Tốt.',
        'Đen lên Mã trái (M2+3) giữ trước một phía trung cung.',
        'Đỏ nhảy Mã 2+3 bảo vệ Pháo đầu.',
        'Đen nhảy Mã 8 ra biên (M8+9) — chính thức dựng thế trận Đơn Đề Mã!',
        'Đỏ xuất Trực Xa lộ 2 khai thông cánh phải.',
        'Đen bình Xe lộ 9 ra lộ 8 ngay lập tức nhờ Mã vừa nhường đường.',
        'Đỏ đẩy Tốt 7+1 mở đường cho Mã trái triển khai sớm.',
        'Đen bình Pháo 2 ra biên (P2=1) dọn trống đường cho Xe trái cánh kia chuẩn bị xuất trận.',
        'Đỏ lên nốt Mã 8+7 hoàn thiện cặp song Mã.',
        'Đen xuất tiếp Xe lộ 1=2 — cả hai Xe của Đen đều đã vào cuộc!',
        'Đỏ xuất nốt Xe 9=8 đối xứng, đôi Xe Đỏ cũng sẵn sàng giao tranh.',
        'Đen đưa Xe 2+4 tuần hà khống chế toàn bộ tuyến sông cánh phải Đỏ.',
        'Đỏ phóng Mã 7+6 (Bàn Hà Mã) lên chốt giữ trung lộ và kìm chân Xe Đen.',
        'Đen đẩy Tốt biên 9+1 mở cánh cho Mã biên 9 có lối tiến công lên tuyến trên.',
      ],
      en: [
        'Red launches the Central Cannon.',
        'Black develops the left Horse toward the center.',
        'Red defends the center with the right Horse.',
        'Black leaps the right Horse to the edge (H8+9) — establishing the Single-Horse Defense!',
        'Red activates the right Straight Chariot on file 2.',
        'Black’s right Chariot glides straight out to file 8 behind the edge Horse.',
        'Red pushes Pawn 7 to free the left Horse.',
        'Black shifts Cannon 2 to the edge (P2=1) so the other Chariot can activate.',
        'Red develops the left Horse.',
        'Black deploys the second Chariot onto file 2 — both Rooks are now active!',
        'Red matches with the left Chariot on file 8.',
        'Black pushes the Chariot to the riverbank (R2+4), seizing horizontal space.',
        'Red springs the left Horse up onto the riverbank (H7+6) to contest the center.',
        'Black advances the edge Pawn (P9+1) so the edge Horse can step into play.',
      ],
      zh: [
        '紅擺中炮進攻。',
        '黑跳左正馬護中。',
        '紅跳右正馬呼應中炮。',
        '黑右馬跳向九路邊線，「單提馬」陣型正式登場。',
        '紅出二路直車。',
        '黑方九路車立即順勢出八路。',
        '紅挺七兵活絡左翼馬路。',
        '黑平邊炮（炮2平1）亮出另一側直車通道。',
        '紅跳左正馬成雙正馬。',
        '黑再出二路車，雙大車同時到位！',
        '紅出九路車於八路對峙。',
        '黑車進駐河口巡河線控制局勢。',
        '紅跳盤河馬爭搶中心據點。',
        '黑挺九路邊卒，準備將邊馬轉活出擊。',
      ],
    },
    matchSequences: [
      ['h2e2', 'b9c7', 'h0g2', 'h9i7'],
      ['b2e2', 'h9g7', 'b0c2', 'b9a7'],
      ['h2e2', 'h9i7'],
      ['b2e2', 'b9a7'],
    ],
  },

  // ═══════════════════════════════════════════════════════════════════════
  // 8. Tiên Nhân Chỉ Lộ đối Chốt Để Pháo
  // 1.B7+1 P2=3  2.P2=5 M8+7  3.M2+3 X9=8  4.M8+7 T3+5  5.M7+6 B7+1  6.X9=8 P3+3  7.P8+6 P3+1
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'pawn-vs-cannon',
    category: 'balanced',
    chineseName: '仙人指路對卒底炮',
    classicSource: {
      vi: 'Giải Vô Địch Trung Quốc · Khai Cuộc Hiện Đại',
      en: 'Chinese Nationals Classic · Immortal’s Guide',
      zh: '全國象棋大賽經典・仙人指路對卒底炮',
    },
    name: {
      vi: 'Tiên Nhân Chỉ Lộ đối Chốt Để Pháo',
      en: 'Pawn Opening vs Pawn-Base Cannon',
      zh: '仙人指路對卒底炮',
    },
    summary: {
      vi: 'Đấu pháp tinh tế hàng đầu của các Đặc cấp Đại sư: Đỏ thăm dò bằng Tốt 7+1, Đen đáp trả gắt bằng Chốt Để Pháo tạo nên màn đọ Pháo - Mã song phương kịch tính.',
      en: 'The Grandmasters’ premier probing battle: Red nudges Pawn 7, Black fires back with the Pawn-Base Cannon right on that file, sparking mutual deep Cannon strikes.',
      zh: '特級大師最青睞的試探性開局：紅挺兵問路，黑以卒底炮針鋒相對，雙方車馬炮圍繞三、七路展開精妙博弈。',
    },
    redPlan: {
      vi: 'Chuyển nhanh sang Pháo đầu, tung Mã trái vượt sông (M7+6) rồi mạnh bạo phóng Pháo 8+6 đe Tượng đáy Đen khi Đen ăn Tốt.',
      en: 'Switch cleanly into Central Cannon, leap the left Horse to the riverbank, and launch the left Cannon deep (P8+6) for counter-threats.',
      zh: '靈活轉架中炮後躍盤河馬，再以左炮深入敵境施展反牽制。',
    },
    blackPlan: {
      vi: 'Nhằm thẳng cánh Tốt 7 của Đỏ bằng P2=3, bổ Tượng bảo vệ đáy rồi cho Pháo ăn Tốt 3+3 và tiến tiếp P3+1 uy hiếp hàng phòng ngự Đỏ.',
      en: 'Target Red’s pushed Pawn immediately with P2=3, reinforce with Elephant 3+5, and snatch the exposed Pawn (P3+3) into active play.',
      zh: '卒底炮直瞄紅七路弱點，穩補三象後大膽進炮吃兵繼續施壓。',
    },
    keyLesson: {
      vi: 'Tiên Nhân Chỉ Lộ giúp bạn thăm dò đối thủ trước khi chốt vị trí Pháo — và Chốt Để Pháo buộc hai bên phải tính kỹ tuyến giữa lẫn cánh biên.',
      en: 'Pawn Opening reveals your opponent’s plan before committing your Cannons — Pawn-Base Cannon turns the pushed Pawn into an immediate target.',
      zh: '仙人指路「投石問路」保留陣型彈性，而卒底炮則直指剛挺起之兵，形成高度張力的動態平衡。',
    },
    canonicalMoves: [
      'c3c4', 'b7c7',
      'h2e2', 'h9g7',
      'h0g2', 'i9h9',
      'b0c2', 'c9e7',
      'c2d4', 'g6g5',
      'a0b0', 'c7c4',
      'b2b8', 'c4c3',
    ],
    moveNotes: {
      vi: [
        'Tiên Nhân Chỉ Lộ (B7+1): Đỏ gõ cửa thăm dò ý đồ chiến lược của Đen ngay nước đầu tiên.',
        'Chốt Để Pháo (P2=3): Đen đáp trả sắc bén nhất — đặt Pháo ngắm thẳng xuống sau Tốt 7 Đỏ vừa tiến!',
        'Đỏ chuyển về Pháo đầu lộ 5 uy hiếp trung lộ, tạo đối trọng trước sức ép ở cánh trái.',
        'Đen lên Mã 8+7 bảo vệ Tốt đầu vững chắc.',
        'Đỏ lên Mã 2+3 giữ trung lộ và che Pháo đầu.',
        'Đen ra Trực Xa lộ 8 tranh đường dọc chủ chốt.',
        'Đỏ nhảy Mã 8+7, sẵn sàng tiến công lên tuyến hà.',
        'Đen bay Tượng 3+5 che chắn hàng đáy, phòng xa Pháo Đỏ đâm sâu sau này.',
        'Đỏ tung Mã 7+6 (Bàn Hà Mã) lên chốt điểm chiến lược, chấp nhận bỏ lỏng Tốt 7 để đoạt thế.',
        'Đen đẩy Tốt 7+1 giữ cân bằng không gian hai cánh.',
        'Đỏ xuất Xe trái lộ 8 vừa giữ Tốt vừa mở đường công cánh trái.',
        'Đen ra tay: Pháo 3+3 ăn gọn Tốt 7 Đỏ, nhòm ngó thẳng xuống hàng Mã/Tượng.',
        'Đỏ đáp trả cực gắt: phi Pháo 8+6 đâm thẳng xuống gần tuyến đáy uy hiếp Tượng 7 Đen!',
        'Đen đẩy Pháo tiến tiếp (P3+1) gây sức ép lên trung tuyến và né đòn phản kích — đôi bên ngang tài ngang sức.',
      ],
      en: [
        'Immortal’s Guide (P7+1): Red probes Black’s intent before committing major pieces.',
        'Pawn-Base Cannon (P2=3): Black’s sharpest counter, lining up straight along the pushed Pawn’s file.',
        'Red swings into Central Cannon to seize central initiative.',
        'Black defends the center Pawn with Horse 8+7.',
        'Red develops the right Horse inward.',
        'Black activates the right Chariot onto file 8.',
        'Red develops the left Horse.',
        'Black links Elephant 3+5 to safeguard the back rank before diving forward.',
        'Red leaps the left Horse across to the riverbank (H7+6), trading Pawn safety for dynamic space.',
        'Black pushes Pawn 7 to expand space.',
        'Red activates the left Chariot onto file 8.',
        'Black captures the advanced Pawn with the Cannon (P3+3)!',
        'Red counterpunches deep with Cannon 8+6, threatening Black’s back-rank Elephant.',
        'Black nudges the advanced Cannon one rank further (P3+1) to keep strong pressure.',
      ],
      zh: [
        '「仙人指路」：紅首步挺七兵試探虛實，保留全部變化。',
        '「卒底炮」：黑最尖銳應手，架炮直瞄紅方三路馬象。',
        '紅順勢架起當頭炮反制中路。',
        '黑起右正馬守護中卒。',
        '紅起正馬鞏固中腹。',
        '黑出八路直車佔據要津。',
        '紅跳左正馬支援七路。',
        '黑提前飛三路象防範紅炮沉底，老練穩健。',
        '紅躍出盤河馬爭搶空間，不計一兵得失。',
        '黑挺七卒平衡河界態勢。',
        '紅出九路車於八路展開。',
        '黑卒底炮勇敢進炮吃兵，擴大戰果。',
        '紅立即回敬進炮底線（炮八進六）牽制黑象。',
        '黑炮再進一步脅迫中腹，雙方均勢精采對峙。',
      ],
    },
    matchSequences: [
      ['c3c4', 'b7c7'],
      ['c3c4', 'h7e7'],
      ['g3g4', 'h7g7'],
      ['g3g4', 'b7e7'],
    ],
  },

  // ═══════════════════════════════════════════════════════════════════════
  // 9. Đối Binh Cuộc (Sĩ Giác Pháo - Cân bằng nội lực)
  // 1.B7+1 B3+1  2.P8=6 M8+7  3.B7+1 X9+1  4.M8+7 X9=3  5.M7+6 X3+3x  6.X9=8 P2=4  7.P6+5x P8=4x
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'double-pawn',
    category: 'balanced',
    chineseName: '對兵局・士角炮',
    classicSource: {
      vi: 'Kỳ Phổ Nội Lực Trung Tàn · Đối Binh Cuộc',
      en: 'Strategic Endgame Prep · Double Pawn System',
      zh: '棋壇內力名局・對兵局轉士角炮',
    },
    name: {
      vi: 'Đối Binh Cuộc chuyển Sĩ Giác Pháo',
      en: 'Double Pawn (Corner Cannon Battle)',
      zh: '對兵局・士角炮',
    },
    summary: {
      vi: 'Hai bên cùng đẩy Tốt 3–7 đối mặt ngay từ nước đầu tiên, chuyển vào cuộc đấu trí sâu sắc với Sĩ Giác Pháo và trao đổi hỏa lực giữa lộ 3/7.',
      en: 'Both sides push opposing flanking Pawns on move 1, unfolding into a deep strategic clash of Corner Cannons and tactical file-3 exchanges.',
      zh: '雙方首步對挺兵卒互開馬路，隨後圍繞士角炮與三路卒林展開精細的兌子與內力較量。',
    },
    redPlan: {
      vi: 'Chuyển Pháo sang sĩ giác lộ 6 (Sĩ Giác Pháo), đẩy Tốt đổi quân rồi đưa Mã 7+6 và Pháo 6+5 chủ động tranh đoạt điểm yếu lộ 3.',
      en: 'Shift the left Cannon to the palace corner (P8=6), trade Pawns actively, and coordinate Horse 7+6 with Cannon thrusts.',
      zh: '平士角炮穩固陣腳，主動渡兵配合盤河馬展開戰術換子。',
    },
    blackPlan: {
      vi: 'Khai Hoành Xa lộ 9=3 giữ sông rồi dùng song Pháo P2=4 và P8=4 (đổi Pháo lấy Tốt) kiểm soát hoàn toàn trung tâm bàn cờ.',
      en: 'Lift Horizontal Rook to file 3 to regain the Pawn and centralize both Cannons on file 4 after clean trades.',
      zh: '出橫車巡河吃兵後，雙炮先後集中四路掌控中心通道，平穩進入中局。',
    },
    keyLesson: {
      vi: 'Trong Đối Binh Cuộc, mọi pha đổi Tốt ở lộ 3/7 đều phải tính trước đòn đánh bằng Xe hoặc Pháo phía sau để không bị lép nhịp.',
      en: 'In Double Pawn systems, every Pawn capture on file 3 or 7 opens lines for Rooks and Cannons — calculate the sequence of trades!',
      zh: '對兵局重視子力協調：吃卒渡兵必須算清背後車炮的連鎖兌換。',
    },
    canonicalMoves: [
      'c3c4', 'c6c5',
      'b2d2', 'h9g7',
      'c4c5', 'i9i8',
      'b0c2', 'i8c8',
      'c2d4', 'c8c5',
      'a0b0', 'b7d7',
      'd2d7', 'h7d7',
    ],
    moveNotes: {
      vi: [
        'Đỏ mở Tiên Nhân Chỉ Lộ (B7+1) thăm dò.',
        'Đen đẩy Tốt 3+1 đối đầu trực tiếp — chính thức tạo thành Đối Binh Cuộc!',
        'Đỏ chuyển Pháo 8 sang lộ 6 (Sĩ Giác Pháo) giữ trục giữa và hỗ trợ cánh trái.',
        'Đen lên Mã 8+7 bảo vệ trung lộ chắc chắn.',
        'Đỏ cho Tốt 7 vượt sông ăn Tốt Đen (B7+1), mở rộng không gian cho Xe Mã.',
        'Đen nhấc Hoành Xa (X9+1), chuẩn bị chuyển sang lộ 3 bắt lại Tốt Đỏ.',
        'Đỏ lên Mã 8+7 khai thông lực lượng cánh trái.',
        'Đen điều Hoành Xa sang thẳng lộ 3 (X9=3) nhắm vào Tốt Đỏ vừa sang sông.',
        'Đỏ tung Mã 7+6 qua sông chiếm điểm cao trước khi Tốt bị ăn.',
        'Đen dùng Xe 3 ăn Tốt Đỏ (X3+3), chiếm tuyến hà quan trọng.',
        'Đỏ xuất Xe trái lộ 8 giữ chặt đường dọc.',
        'Đen đóng Pháo 2=4 (Pháo Sĩ Giác) đấu trực diện với Pháo 6 Đỏ trên đường 4!',
        'Đỏ dùng Pháo 6 phóng thẳng ăn đổi Pháo Đen trên lộ 4 (P6+5), ép phá cấu trúc.',
        'Đen lấy Pháo 8 bình 4 ăn lại Pháo Đỏ — đổi xong 1 cặp Pháo, ván cờ bước vào trung cuộc cân bằng tuyệt đối.',
      ],
      en: [
        'Red opens with Pawn 7+1.',
        'Black answers directly with Pawn 3+1 — the symmetrical Double Pawn Opening!',
        'Red tucks Cannon 8 onto file 6 (Corner Cannon) to support the center.',
        'Black develops the right Horse inward.',
        'Red crosses the river by trading Pawns on file 7.',
        'Black lifts the Horizontal Chariot (R9+1) to recapture quickly.',
        'Red brings out the left Horse.',
        'Black swings the Horizontal Rook across to file 3 to target Red’s forward Pawn.',
        'Red springs the left Horse up to the riverbank outpost (H7+6).',
        'Black captures the advanced Pawn with Rook 3+3, seizing riverbank space.',
        'Red activates the left Chariot on file 8.',
        'Black shifts Cannon 2 to file 4 to directly challenge Red’s file-6 Cannon!',
        'Red shoots Cannon 6 down to trade Cannons on file 4 (P6+5).',
        'Black recaptures with the other Cannon (P8=4) — clean symmetry and dead-even middlegame.',
      ],
      zh: [
        '紅挺七兵問路。',
        '黑應以三卒對挺，形成講求內力的「對兵局」。',
        '紅平士角炮穩固側翼與中宮。',
        '黑起右正馬防守中路。',
        '紅七兵果斷渡河吃卒爭奪先機。',
        '黑起九路橫車準備隨時轉線捉兵。',
        '紅起左正馬支援前線。',
        '黑橫車平三路瞄準紅渡河兵。',
        '紅躍盤河馬搶佔河口強點。',
        '黑車進三吃兵，順勢佔據卒林線。',
        '紅出九路車奪八路大線。',
        '黑平炮四路「仕角炮」直接與紅炮對峙叫換。',
        '紅進炮直取黑炮主動簡化。',
        '黑另炮平四路還吃，交換後局勢完全均等。',
      ],
    },
    matchSequences: [
      ['c3c4', 'c6c5'],
      ['g3g4', 'g6g5'],
    ],
  },

  // ═══════════════════════════════════════════════════════════════════════
  // 10. Phi Tượng Cuộc đối Tả Trung Pháo (Hồ Vinh Hoa danh cục)
  // 1.T3+5 P8=5  2.M2+3 M8+7  3.M8+7 X9=8  4.X1=2 B7+1  5.B7+1 P2=3  6.M7+8 M7+6  7.M8+7x M2+1
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'elephant-opening',
    category: 'positional',
    chineseName: '飛相局對左中炮',
    classicSource: {
      vi: 'Hồ Vinh Hoa Danh Cục · Phi Tượng Cuộc',
      en: 'Hu Ronghua Classic · Elephant vs Left Cannon',
      zh: '胡榮華經典名局・飛相局對左中炮',
    },
    name: {
      vi: 'Phi Tượng Cuộc đối Tả Trung Pháo',
      en: 'Elephant Opening vs Left Central Cannon',
      zh: '飛相局對左中炮',
    },
    summary: {
      vi: 'Khai cuộc "lấy nhu thắng cương" trứ danh: Đỏ khởi thủ bay Tượng giữ trung lộ cực vững, sau đó tung đòn Phản kích bằng Mã vượt hà nhảy sườn (M7+8 rồi M8+7) độc đáo.',
      en: 'Famous soft-meets-hard Grandmaster system: Red opens with an Elephant for central solidity, then springs a creative flank-Horse raid across Black’s camp.',
      zh: '「以柔克剛」的經典代表：紅方首步飛相固本培元，面對黑左中炮反先，巧妙運用左馬繞邊直踩七卒展開靈動反擊。',
    },
    redPlan: {
      vi: 'Củng cố trung cung bằng Tượng 3+5 và song Mã, rồi bất ngờ lao Mã 7+8 → M8+7 ăn Tốt biên kiểm soát thế trận phản công.',
      en: 'Anchor the center with Elephant 3+5 and twin Horses, then maneuver the left Horse via file 8 to snatch Black’s 7th-file/3rd-file Pawn.',
      zh: '飛相連雙正馬穩住陣腳後，左馬挺七兵配合邊躍直撲黑方三卒線。',
    },
    blackPlan: {
      vi: 'Đóng ngay Tả Trung Pháo (P8=5) tranh quyền chủ công, sau đó đưa Mã vượt sông (M7+6) và Mã biên để giữ áp lực liên hoàn.',
      en: 'Claim the center immediately with Left Central Cannon (P8=5), then counterattack with a riverbank Horse leap (H7+6).',
      zh: '以左中炮搶先反攻，挺七卒後跳盤河馬與紅方展開複雜糾纏。',
    },
    keyLesson: {
      vi: 'Phi Tượng Cuộc không hề thụ động: chính vì trung cung đã chắc (nhờ Tượng 3+5) nên hai Mã và hai Xe Đỏ có thể yên tâm xông lên phản kích mạnh mẽ.',
      en: 'The Elephant Opening is deceptive: once the center is fortified on move 1, Red’s Horses can launch fearless flank raids.',
      zh: '飛相局絕非消極防守——因中宮已固，紅方兩翼大子反而能毫無後顧之憂地放手出擊。',
    },
    canonicalMoves: [
      'g0e2', 'h7e7',
      'h0g2', 'h9g7',
      'b0c2', 'i9h9',
      'i0h0', 'g6g5',
      'c3c4', 'b7c7',
      'c2b4', 'g7f5',
      'b4c6', 'b9a7',
    ],
    moveNotes: {
      vi: [
        'Phi Tượng Cuộc (T3+5): Đỏ đưa Tượng lên trung cung từ nước đầu — điềm tĩnh, chắc chắn và đầy biến hóa.',
        'Đen đóng ngay Tả Trung Pháo (P8=5) phản kích vào tâm bàn cờ trước Tượng Đỏ.',
        'Đỏ lên Mã 2+3 hỗ trợ trung lộ vững vàng.',
        'Đen nhảy Mã 8+7 bảo vệ Pháo đầu.',
        'Đỏ lên nốt Mã 8+7 — song Mã liên kết bảo vệ trung cung cực kín.',
        'Đen xuất Xe lộ 8 khai thông đường dọc mạnh nhất.',
        'Đỏ xuất Trực Xa lộ 2 đối trọng với Xe Đen.',
        'Đen đẩy Tốt 7+1 ngăn Mã Đỏ cánh phải vượt hà.',
        'Đỏ tiến Tốt 7+1 mở đường cho Mã trái cánh 7 chuẩn bị tấn công.',
        'Đen bình Pháo 2=3 (Thất Lộ Pháo) giữ Tốt và tạo sức ép dọc tuyến 3.',
        'Nước cờ linh hoạt: Đỏ nhảy Mã 7+8 ra mép hà nhắm điểm yếu hàng Tốt Đen.',
        'Đen không chậm trễ, tung Mã 7+6 qua sông chiếm điểm cao trung tâm!',
        'Đỏ cho Mã 8+7 ăn thẳng Tốt 3 Đen (M8+7) — đánh đổi không gian cực kỳ chủ động!',
        'Đen nhảy Mã biên (M2+1) nhường đường cho Xe trái lộ 1 xuất kích, giữ cân bằng tuyệt đẹp.',
      ],
      en: [
        'Elephant Opening (E3+5): Red reinforces the center with serene positional strength.',
        'Black seizes the counter-initiative with the Left Central Cannon (P8=5).',
        'Red develops the right Horse inward.',
        'Black defends the Central Cannon with Horse 8+7.',
        'Red links the left Horse — both Horses interlock cleanly in front of the central Elephant.',
        'Black brings out the right Rook to file 8.',
        'Red activates the Straight Chariot on file 2.',
        'Black pushes Pawn 7 to restrict Red’s right flank.',
        'Red advances Pawn 7 to open pathways for the left Horse.',
        'Black shifts Cannon 2 to file 3 to reinforce the pawn line.',
        'Inventive maneuver: Red jumps the left Horse outward to the riverbank on file 8!',
        'Black answers in kind, leaping the right Horse across the riverbank (H7+6)!',
        'Red’s Horse captures Black’s 3rd-file Pawn (H8+7) to create sharp counterplay.',
        'Black tucks the remaining Horse to the edge (H2+1) so the left Chariot enters cleanly.',
      ],
      zh: [
        '「飛相局」：紅首步飛相築起中宮屏障，沉穩而富有後勁。',
        '黑方果斷架起左中炮搶先攻中。',
        '紅起右正馬護中。',
        '黑跳正馬守護中炮。',
        '紅再跳左正馬，與三象形成嚴密中路防線。',
        '黑出直車搶佔八路。',
        '紅亦出二路直車對峙。',
        '黑挺七卒限制紅方右翼進攻。',
        '紅挺七兵活通左馬路線。',
        '黑平三路炮看守卒林線並窺伺紅翼。',
        '紅巧妙躍出馬七進八搶邊盤河，另闢戰場。',
        '黑亦毫不猶豫跳馬七進六盤河爭鋒！',
        '紅馬躍吃黑三卒搶奪實利與主動權。',
        '黑跳邊馬騰出一車路線，雙方戰力完全平衡。',
      ],
    },
    matchSequences: [
      ['g0e2'],
      ['c0e2'],
    ],
  },

  // ═══════════════════════════════════════════════════════════════════════
  // 11. Khởi Mã Cuộc đối Đĩnh Thất Tốt
  // 1.M2+3 B7+1  2.B7+1 M8+7  3.P8=5 T3+5  4.M8+7 M2+4  5.X1+1 X9+1  6.X9=8 M7+6  7.B5+1 M6+7x
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'horse-opening',
    category: 'balanced',
    chineseName: '起馬局對挺七卒',
    classicSource: {
      vi: 'Kỳ Phổ Linh Hoạt · Khởi Mã Chuyển Pháo Đầu',
      en: 'Flexible Grandmaster Manual · Horse Opening',
      zh: '名手轉陣棋譜・起馬局轉中炮',
    },
    name: {
      vi: 'Khởi Mã Cuộc chuyển Pháo Đầu',
      en: 'Horse Opening vs Pawn 7 Advance',
      zh: '起馬局對挺七卒',
    },
    summary: {
      vi: 'Đỏ đi Khởi Mã (M2+3) kín đáo che giấu ý đồ rồi mới bất ngờ đóng Pháo đầu lộ 5 kết hợp Hoành Xa, còn Đen nhảy Mã quái (M2+4) phản công cực kỳ biến ảo.',
      en: 'Red conceals intent with a calm Horse Opening before swinging into Central Cannon + Horizontal Rook, while Black counters with an offbeat edge-to-file-4 Horse.',
      zh: '紅方起正馬隱匿戰略意圖後轉架中炮，黑方則以挺七卒配合拐角馬（馬2進4）展開奇思反制。',
    },
    redPlan: {
      vi: 'Chờ Đen định hình mới chuyển Pháo 8=5, đẩy Tốt 5+1 mở ngòi cho Mã tiến công ở trung lộ và lên Hoành Xa lộ 1+1.',
      en: 'Wait for Black to commit, swing Cannon 8 to file 5, rise the right Rook (R1+1), and push the center Pawn (P5+1).',
      zh: '後發先制平中炮，右橫車靈活調動並挺中兵活通盤河馬路。',
    },
    blackPlan: {
      vi: 'Đẩy Tốt 7 kiềm Mã, bổ Tượng 3+5 và nhảy Mã "quái chiêu" M2+4 để chuyển nhanh Mã 7+6 ăn Tốt giữ trung khu.',
      en: 'Push Pawn 7 early, anchor with Elephant 3+5, deploy the corner-angle Horse (H2+4), and leap across with H7+6.',
      zh: '挺七卒制馬後飛象固防，馬2進4配合馬7進6直撲紅中路，反擊凌厲。',
    },
    keyLesson: {
      vi: 'Khởi Mã Cuộc là khai cuộc "tùy cơ ứng biến": bạn không lộ bài sớm nhưng vẫn có thể chuyển sang Pháo đầu, Hoành Xa hoặc Tiến Tam/Thất Binh đúng lúc.',
      en: 'The Horse Opening is the master key to transposition — stay flexible early, then strike straight down the center once Black shows their hand.',
      zh: '起馬局勝在「隱蔽與轉化」：前期不急於亮出底牌，待對手應手明朗後再轉入最有利的陣型。',
    },
    canonicalMoves: [
      'h0g2', 'g6g5',
      'c3c4', 'h9g7',
      'b2e2', 'c9e7',
      'b0c2', 'b9d8',
      'i0i1', 'i9i8',
      'a0b0', 'g7f5',
      'e3e4', 'f5g3',
    ],
    moveNotes: {
      vi: [
        'Khởi Mã Cuộc (M2+3): Đỏ nhảy Mã chính ngay nước 1 — giấu kín ý đồ Pháo để chờ Đen ra tay trước.',
        'Đen đẩy ngay Tốt 7+1 (Đĩnh Thất Tốt) kìm chân Mã 3 vừa nhảy lên của Đỏ.',
        'Đỏ đáp lễ đẩy Tốt 7+1 giữ thế đối xứng và mở đường cho Mã 8.',
        'Đen nhảy Mã 8+7 bảo vệ Tốt đầu và giữ chặt đường sông.',
        'Bây giờ Đỏ mới bất ngờ đóng Pháo 8=5 — biến Khởi Mã thành Pháo Đầu cực kỳ tự nhiên!',
        'Đen lên Tượng 3+5 củng cố trung cung đối diện hỏa lực Pháo đầu của Đỏ.',
        'Đỏ lên nốt Mã 8+7 giúp đôi Mã hoàn chỉnh liên kết.',
        'Đen nhảy Mã 2+4 (Quải Giác Mã / Mã sĩ giác) giữ chắc trục giữa và chuẩn bị tiến công.',
        'Đỏ nhấc Hoành Xa cánh phải (X1+1) linh hoạt chuyển sang trục 4 hoặc 6.',
        'Đen cũng nhấc Hoành Xa cánh kia (X9+1) đối chọi cân xứng.',
        'Đỏ xuất Trực Xa cánh trái chiếm đường lộ 8.',
        'Đen tung Mã 7+6 vượt sông chiếm lĩnh điểm nóng trung tâm.',
        'Đỏ đẩy Tốt đầu (B5+1) thách thức trung lộ, mở cửa cho đôi Mã và Pháo đầu phối hợp.',
        'Đen nhảy Mã 6+7 ăn thẳng Tốt 3 (M6+7), đe dọa cánh phải Đỏ — thế trận phức tạp ngang ngửa.',
      ],
      en: [
        'Horse Opening (H2+3): Red conceals future Cannon placement and develops solidly.',
        'Black immediately advances Pawn 7 to restrain Red’s right Horse.',
        'Red pushes Pawn 7 to secure flank mobility.',
        'Black develops Horse 8+7 harmoniously.',
        'Red unexpectedly pivots into Central Cannon (P8=5) now that Black’s wing is committed!',
        'Black reinforces the palace center with Elephant 3+5.',
        'Red completes twin-Horse development.',
        'Black chooses the offbeat angle Horse (H2+4) to guard the palace corner.',
        'Red lifts the right Horizontal Rook (R1+1) for flexible file selection.',
        'Black answers symmetrically by lifting the left Horizontal Rook (R9+1).',
        'Red activates the left Straight Chariot onto file 8.',
        'Black leaps the right Horse across the riverbank (H7+6) toward the center.',
        'Red advances the center Pawn (P5+1) to open central attacking lines.',
        'Black’s Horse snatches Red’s Pawn 3 (H6+7), igniting sharp dynamic middlegame play.',
      ],
      zh: [
        '「起馬局」：紅首著先跳正馬，靈活保留後續轉陣彈性。',
        '黑立即「挺七卒」反制紅方右馬。',
        '紅挺七兵互制，活絡左馬。',
        '黑起右正馬守中。',
        '紅突然平八路炮架中炮，完成向中炮陣型的巧妙轉化！',
        '黑飛三象防範中炮威力。',
        '紅跳左正馬成雙正馬。',
        '黑馬進士角（馬2進4），走法奇巧穩健。',
        '紅起右橫車，可隨時轉移至四、六肋道。',
        '黑亦起橫車針鋒相對。',
        '紅出九路直車佔八路。',
        '黑跳右馬盤河搶攻腹地。',
        '紅挺五兵試圖從中路突破。',
        '黑馬順勢進七吃兵威脅紅翼，雙方均勢精妙。',
      ],
    },
    matchSequences: [
      ['h0g2'],
      ['b0c2'],
    ],
  },

  // ═══════════════════════════════════════════════════════════════════════
  // 12. Quá Cung Pháo đối Tả Trung Pháo
  // 1.P2=6 P8=5  2.M2+3 M8+7  3.X1=2 X9+1  4.S4+5 M2+3  5.M8+7 B3+1  6.X2+4 B5+1  7.B7+1 M3+5
  // ═══════════════════════════════════════════════════════════════════════
  {
    id: 'cross-palace-cannon',
    category: 'positional',
    chineseName: '過宮炮對左中炮',
    classicSource: {
      vi: 'Kỳ Phổ Kinh Điển · Quá Cung Pháo',
      en: 'Classical Manual · Cross-Palace Cannon',
      zh: '現代大賽名局・過宮炮對左中炮',
    },
    name: {
      vi: 'Quá Cung Pháo đối Tả Trung Pháo',
      en: 'Cross-Palace Cannon vs Left Central Cannon',
      zh: '過宮炮對左中炮',
    },
    summary: {
      vi: 'Thế trận dồn toàn bộ hỏa lực sang một cánh: Đỏ kéo Pháo 2 băng qua cung sang lộ 6 (P2=6), mở thông đường cho Xe cánh phải tiến thẳng tuần hà kẹp trung lộ.',
      en: 'Concentrated flank harmony: Red swings Cannon 2 all the way across the palace to file 6, clearing the right flank for rapid Chariot control.',
      zh: '「過宮炮」將右炮越過中宮平至六路，集中兵力於左翼並讓右車暢行無阻，乃極具深度的陣地戰法。',
    },
    redPlan: {
      vi: 'Dựng Sĩ 4+5 che chắn, xuất Xe lộ 2 tiến tuần hà (X2+4) ngăn đối phương xộc trung lộ và mở Tốt 7 cho cánh trái phát triển.',
      en: 'Anchor the palace with Advisor 4+5, post the right Rook on the riverbank (R2+4), and unlock the left wing with Pawn 7.',
      zh: '補士固防後迅速出右車佔領巡河線，控制中腹要衝再挺七兵推進。',
    },
    blackPlan: {
      vi: 'Lập tức đóng Tả Trung Pháo, mở Tốt 3 và đẩy Tốt 5+1 để đưa Mã 3+5 (Trung Mã) xông thẳng qua tâm bàn cờ đối công.',
      en: 'Seize the center with Left Central Cannon, push Pawn 3 and Center Pawn 5, and spring the Horse straight into the center (H3+5).',
      zh: '還架左中炮爭奪中線主導權，挺中卒後躍中央盤河馬（馬3進5）強勢對峙。',
    },
    keyLesson: {
      vi: 'Quá Cung Pháo vừa giữ được Sĩ Giác chắc chắn vừa để Xe cánh kia xuất kích không bị vướng — rất hợp cho lối đánh kiểm soát chắc chắn.',
      en: 'Cross-Palace Cannon unites your heavy pieces on one wing while your opposite Rook speeds up to the riverbank.',
      zh: '過宮炮兼顧中宮厚實度與右車出動速度，是從防守反擊轉入長期陣地拉鋸的上乘戰法。',
    },
    canonicalMoves: [
      'h2d2', 'h7e7',
      'h0g2', 'h9g7',
      'i0h0', 'i9i8',
      'f0e1', 'b9c7',
      'b0c2', 'c6c5',
      'h0h4', 'e6e5',
      'c3c4', 'c7e6',
    ],
    moveNotes: {
      vi: [
        'Quá Cung Pháo (P2=6): Đỏ đưa Pháo phải vượt qua tâm sang lộ 6, tụ lực vào cánh trái và mở toang cánh phải.',
        'Đen đóng ngay Tả Trung Pháo (P8=5) nhắm thẳng trung lộ để thử thách cấu trúc Đỏ.',
        'Đỏ lên Mã 2+3 giữ chắc trung cung và dọn đường Xe lộ 2.',
        'Đen lên Mã 8+7 bảo vệ Pháo đầu.',
        'Đỏ lập tức xuất Trực Xa lộ 2 — cánh phải hoàn toàn thông thoáng!',
        'Đen nhấc Hoành Xa (X9+1) chuẩn bị cơ động chuyển tuyến.',
        'Đỏ lên Sĩ 4+5 che chắn Tướng phủ cẩn trọng trước sức ép Pháo đầu.',
        'Đen nhảy tiếp Mã 2+3 chuẩn bị đẩy Tốt phản kích.',
        'Đỏ lên nốt Mã 8+7 nối liền phòng tuyến song Mã.',
        'Đen đẩy Tốt 3+1 mở lối cho Mã 3 nhảy lên tuyến sông.',
        'Đỏ đưa Xe 2+4 lên chiếm đường tuần hà cực đẹp, khóa chặt các đường đột phá của Đen.',
        'Đen đẩy Tốt đầu (B5+1) nhường chỗ cho Mã 3 nhảy thẳng vào lộ 5 (trung tâm)!',
        'Đỏ đẩy Tốt 7+1 thông đường Mã trái và giành lại quyền kiểm soát tuyến hà.',
        'Đen nhảy Mã 3+5 thẳng vào tâm bàn cờ — thế trận cân bằng đầy nghệ thuật giữa tấn công trung tâm và kiểm soát cánh.',
      ],
      en: [
        'Cross-Palace Cannon (P2=6): Red swings Cannon 2 across the palace, freeing the entire right flank.',
        'Black strikes at the center with Left Central Cannon (P8=5).',
        'Red develops the right Horse inward.',
        'Black supports the Central Cannon with Horse 8+7.',
        'Red deploys the right Straight Chariot cleanly down file 2.',
        'Black lifts the Horizontal Chariot (R9+1) for flexible deployment.',
        'Red bolsters the palace with Advisor 4+5 against the Central Cannon.',
        'Black brings up the left Horse to prepare Pawn pushes.',
        'Red connects the left Horse to harmonize both flanks.',
        'Black pushes Pawn 3 to unlock the left Horse.',
        'Red posts the right Rook on the riverbank (R2+4), commanding the central border.',
        'Black pushes the central Pawn (P5+1), opening the central square for a Horse outpost!',
        'Red pushes Pawn 7 to expand space and activate the left Horse.',
        'Black leaps the left Horse straight into the central square (H3+5) — classic positional balance.',
      ],
      zh: [
        '「過宮炮」：紅首著平炮六路越過中宮，聚力左翼並暢通右車道。',
        '黑還以左中炮考驗紅方中宮。',
        '紅起正馬護中並讓車出動。',
        '黑跳右正馬護炮。',
        '紅右翼完全暢通，直車迅速搶佔二路。',
        '黑起九路橫車靈活調度。',
        '紅先補四路士固守中路，穩若泰山。',
        '黑跳左正馬備戰。',
        '紅跳左正馬雙翼貫通。',
        '黑挺三卒準備跳馬搶攻。',
        '紅進巡河車控制河界要津。',
        '黑挺中卒意在放馬入中宮展開纏鬥。',
        '紅挺七兵爭奪空間與先手。',
        '黑馬三進五盤據中路要點，雙方均衡展開漫長中局博弈。',
      ],
    },
    matchSequences: [
      ['h2d2'],
      ['b2f2'],
      ['h2f2'],
      ['b2d2'],
    ],
  },
];

/**
 * Fallback base family matchers (1-ply) so live PvC opening recognition works on move 1
 * before narrowing to one of the 12 full classical manuals above.
 */
const GENERIC_OPENING_FAMILIES: Array<{ targetId: string; prefixes: string[][] }> = [
  { targetId: 'central-cannon-screen-horses', prefixes: [['h2e2'], ['b2e2']] },
  { targetId: 'pawn-vs-cannon', prefixes: [['c3c4'], ['g3g4']] },
];

export function getOpeningById(id: string): OpeningEntry | undefined {
  return XIANGQI_OPENINGS.find((o) => o.id === id);
}

/**
 * Identify the most specific classical opening manual matching the start of `moveUcis`.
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

  if (bestMatch) return bestMatch;

  for (const fam of GENERIC_OPENING_FAMILIES) {
    for (const seq of fam.prefixes) {
      if (seq.length <= moveUcis.length && seq.every((u, idx) => u === moveUcis[idx])) {
        return getOpeningById(fam.targetId) ?? null;
      }
    }
  }

  return null;
}
