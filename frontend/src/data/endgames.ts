export type EndgameDifficulty = 'basic' | 'intermediate' | 'advanced';
export type EndgameCategory = 'chariot' | 'horse' | 'cannon' | 'combined';

export interface XiangqiEndgame {
  id: string;
  difficulty: EndgameDifficulty;
  category: EndgameCategory;
  chineseName: string;
  fen: string;
  targetMoves: number;
  title: Record<'vi' | 'en' | 'zh', string>;
  technique: Record<'vi' | 'en' | 'zh', string>;
  description: Record<'vi' | 'en' | 'zh', string>;
  hintText: Record<'vi' | 'en' | 'zh', string>;
}

/**
 * 10 classical winning Xiangqi endgames verified legal in @repo/xiangqi-core
 * and decisively winning for Red in Pikafish NNUE (depth 14).
 */
export const XIANGQI_ENDGAMES: XiangqiEndgame[] = [
  {
    id: 'rook-vs-advisor',
    difficulty: 'basic',
    category: 'chariot',
    chineseName: '單車必勝單士',
    fen: '3k5/4a4/9/9/9/9/9/9/2R6/4K4 w - - 0 1',
    targetMoves: 10,
    title: {
      vi: 'Đơn Xe Tất Thắng Đơn Sĩ',
      en: 'Single Rook vs Single Advisor',
      zh: '單車必勝單士',
    },
    technique: {
      vi: 'Tướng giữ trung lộ · Xe khống chế hàng đáy',
      en: 'Center King + Baseline Chariot Pin',
      zh: '帥佔中宮・沉車底線牽制',
    },
    description: {
      vi: 'Tàn cuộc cơ bản bậc nhất: dùng mặt Tướng chiếm trục 5 khóa chặt Tướng Đen ở một cánh rồi đưa Xe ép Sĩ góc hoặc chiếu rút.',
      en: 'The foundational Rook endgame: use your opposing King on file 5 to trap Black’s King on a flank, then push the Chariot deep.',
      zh: '最基礎的車類殘局：帥佔中路配合單車沉底或搶佔肋道，巧勝單士。',
    },
    hintText: {
      vi: 'Đưa Xe thẳng lên tuyến đáy (cửu cung) hoặc chiếm trục Tướng Đen để ép Sĩ phải tách khỏi Tướng.',
      en: 'Plunge the Chariot to Black’s back rank (X7+8) to pin the King and pry the Advisor loose.',
      zh: '直車沉底搶佔將府底線，利用帥力助攻逼出黑士。',
    },
  },
  {
    id: 'rook-vs-two-elephants',
    difficulty: 'basic',
    category: 'chariot',
    chineseName: '單車勝雙象',
    fen: '3k2e2/9/4e4/9/9/9/9/9/1R7/4K4 w - - 0 1',
    targetMoves: 15,
    title: {
      vi: 'Đơn Xe Thắng Song Tượng',
      en: 'Single Rook vs Twin Elephants',
      zh: '單車勝雙象',
    },
    technique: {
      vi: 'Khống chế tâm Tượng · Chia cắt liên kết',
      en: 'Break Elephant Harmony with Center Control',
      zh: '帥佔中路・逐象破聯',
    },
    description: {
      vi: 'Đôi Tượng liên kết rất dẻo, nhưng không thể bảo vệ lẫn nhau khi Xe xâm nhập hàng đáy kết hợp uy lực Tướng đối mặt.',
      en: 'Linked Elephants look impenetrable, yet fall apart once the Rook infiltrates the back rank alongside an opposing King.',
      zh: '黑方雙象看似連環相護，但紅帥佔中、紅車沉底即可拆散雙象逐個擊破。',
    },
    hintText: {
      vi: 'Phi Xe xuống đáy ngay để cắt đứt đường Tượng trung tâm và trói buộc Tướng Đen ở lộ 4.',
      en: 'Shoot the Rook down to the back rank first so Black cannot maintain central Elephant harmony.',
      zh: '先沉底車迫使黑象失聯，再協調帥力抓死落單邊象。',
    },
  },
  {
    id: 'horse-vs-advisor',
    difficulty: 'basic',
    category: 'horse',
    chineseName: '單馬擒王',
    fen: '3k5/4a4/9/9/9/5H3/9/9/9/4K4 w - - 0 1',
    targetMoves: 18,
    title: {
      vi: 'Đơn Mã Cầm Vương (Thắng Đơn Sĩ)',
      en: 'Single Horse vs Single Advisor',
      zh: '單馬擒王勝單士',
    },
    technique: {
      vi: 'Ngọa Tào Mã · Ép hết nước đi (Khốn tử)',
      en: 'Corner-Horse Bind & Opposition Stalemate',
      zh: '臥槽馬與定將困斃',
    },
    description: {
      vi: 'Kinh điển cờ tàn: chỉ với một quân Mã và Tướng đối mặt, Đỏ vẫn có thể khéo léo trói chặt Tướng Sĩ đối phương hoặc bắt sống Sĩ.',
      en: 'An artistic classic: a single Horse coordinated with your King can either win the lone Advisor or trap Black in zugzwang.',
      zh: '極具巧思的古典殘局：巧妙運用馬步與帥位配合，逼迫黑將士走向絕境。',
    },
    hintText: {
      vi: 'Nhảy Mã sang lộ 5 tiến 6 (M4+5) áp sát cửu cung để khống chế trực tiếp các ô thoát của Tướng Đen.',
      en: 'Jump the Horse inward to file 5 (H4+5) to restrict Black’s King and prepare a corner-Horse outpost.',
      zh: '馬四進五迫近九宮，配合中帥限制黑將活動空間。',
    },
  },
  {
    id: 'cannon-advisor-vs-advisor',
    difficulty: 'basic',
    category: 'cannon',
    chineseName: '炮仕勝單士',
    fen: '3k5/4a4/9/9/9/9/9/2C6/4A4/4K4 w - - 0 1',
    targetMoves: 18,
    title: {
      vi: 'Pháo Sĩ Thắng Đơn Sĩ',
      en: 'Cannon + Advisor vs Single Advisor',
      zh: '炮仕必勝單士',
    },
    technique: {
      vi: 'Tướng ngòi · Mượn Sĩ làm ngòi Pháo',
      en: 'Own Advisor Cannon Mount & King Pin',
      zh: '帥佔肋道・借仕為架',
    },
    description: {
      vi: 'Pháo một mình không thể thắng, nhưng chỉ cần có thêm một Sĩ làm ngòi thì Đỏ đủ sức khóa chết Tướng Đen bằng đòn Khốn tử hoặc chiếu bí.',
      en: 'A lone Cannon cannot mate, yet adding one Advisor supplies the crucial screen needed to seal victory.',
      zh: '孤炮難鳴，但有本方單仕作炮架配合出帥奪中，即可步步緊逼取勝。',
    },
    hintText: {
      vi: 'Đưa Pháo vào trung lộ hoặc thoái về cung để dùng Sĩ/Tướng làm ngòi khống chế trục giữa.',
      en: 'Swing or drop the Cannon onto the central axis behind your Advisor to pin Black’s central file.',
      zh: '將炮調至中線後方借仕或帥作架，先封鎖黑將中路通道。',
    },
  },
  {
    id: 'horse-pawn-vs-advisor-elephant',
    difficulty: 'intermediate',
    category: 'horse',
    chineseName: '馬兵勝單士象',
    fen: '3k2e2/4a4/9/4P4/9/6H2/9/9/9/4K4 w - - 0 1',
    targetMoves: 20,
    title: {
      vi: 'Mã Tốt Cao Thắng Đơn Sĩ Tượng',
      en: 'Horse + High Pawn vs Advisor + Elephant',
      zh: '馬高兵勝單士象',
    },
    technique: {
      vi: 'Mã đổi vị · Tốt áp sát Cửu Cung',
      en: 'High Pawn Infiltration + Horse Fork',
      zh: '高兵入宮・馬踏中士',
    },
    description: {
      vi: 'Tốt cao đang đứng ở hàng tốt Đen kết hợp Mã khéo léo tìm điểm đứng Ngọa Tào hoặc bắt chết Tượng/Sĩ đối phương.',
      en: 'A high central Pawn works hand-in-hand with the Horse to pry open Black’s King–Advisor–Elephant triangle.',
      zh: '高兵佔據要衝，搭配靈活馬步牽制黑將與單象，逐步殲滅防守子力。',
    },
    hintText: {
      vi: 'Đưa Mã lên tuyến 6/7 bên cánh phải (M3+4) trước khi thúc Tốt vào cửu cung để Tượng không kịp giữ trung lộ.',
      en: 'Leap the Horse forward (H3+4) to attack Black’s central defense before advancing the Pawn.',
      zh: '跳馬三進四佔據前線好點，支援中兵伺機破士象。',
    },
  },
  {
    id: 'cannon-pawn-vs-two-elephants',
    difficulty: 'intermediate',
    category: 'cannon',
    chineseName: '炮兵勝雙象',
    fen: '2ek2e2/9/9/5P3/9/9/9/3C5/4A4/4K4 w - - 0 1',
    targetMoves: 20,
    title: {
      vi: 'Pháo Sĩ Tốt Thắng Song Tượng',
      en: 'Cannon + Pawn + Advisor vs Twin Elephants',
      zh: '炮高兵仕勝雙象',
    },
    technique: {
      vi: 'Đoạt lộ 5 · Pháo Tốt ép góc',
      en: 'Control Central Axis · Pin Elephants',
      zh: '搶佔中線・借仕牽象',
    },
    description: {
      vi: 'Có Sĩ làm ngòi và Tốt đã vượt sông sâu, Đỏ dùng Pháo trung lộ kết hợp chuyển Tướng xuất kích để bẻ gãy đôi Tượng bền bỉ của Đen.',
      en: 'Armed with an Advisor mount and deep Pawn, centralize your Cannon and activate your King to overwhelm Black’s Elephants.',
      zh: '有仕作架又有過河高兵，以中炮牽制配合出帥助攻，雙象難防。',
    },
    hintText: {
      vi: 'Bình Pháo hoặc thoái Pháo về tuyến Sĩ để đánh trục thẳng, sau đó điều Tốt sang trói một bên Tượng.',
      en: 'Bring the Cannon behind your Advisor on file 5 (C6-2 or C6=5) to create immediate tactical threats.',
      zh: '調整炮位至中宮後方借仕打擊中線，同時推進高兵逼退黑將。',
    },
  },
  {
    id: 'two-rooks-vs-full-guard',
    difficulty: 'intermediate',
    category: 'chariot',
    chineseName: '雙車破士象全',
    fen: '2ek1ae2/4a4/9/9/9/9/9/1R7/7R1/4K4 w - - 0 1',
    targetMoves: 16,
    title: {
      vi: 'Song Xe Phá Sĩ Tượng Toàn',
      en: 'Twin Rooks vs Full Advisors & Elephants',
      zh: '雙車破士象全',
    },
    technique: {
      vi: 'Song Xe thác chiến · Đâm đáy khóa Tướng',
      en: 'Alternating Rook Checks · Staggered Pin',
      zh: '雙車錯殺法・沉底鎖將',
    },
    description: {
      vi: 'Tuy Đen còn đủ Sĩ Tượng Toàn, sức công phá của đôi Xe Đỏ rất mãnh liệt nếu biết phối hợp tiến ép liên hoàn (Song Xe Thác).',
      en: 'Black possesses a full Advisor–Elephant guard, yet twin Rooks shred it swiftly via coordinated rank-and-file infiltration.',
      zh: '黑方雖士象全且將位穩固，紅方運用「雙車錯」交替叫將或壓制二樓線即可速勝。',
    },
    hintText: {
      vi: 'Đưa một Xe sang lộ sườn hoặc đáy (X2=6 / X8+7) để cắt đứt đường Tướng Đen quay về trung lộ 5.',
      en: 'Swing a Chariot toward the center files (X2=6) to deny Black’s King from returning to file 5.',
      zh: '先運車搶佔六路肋道封鎖黑將回中之路，另一車隨後沉底成殺。',
    },
  },
  {
    id: 'cannon-horse-vs-full-guard',
    difficulty: 'advanced',
    category: 'combined',
    chineseName: '炮馬兵破士象全',
    fen: '2ek1ae2/4a4/9/4P4/9/2H6/9/5C3/4A4/4K4 w - - 0 1',
    targetMoves: 25,
    title: {
      vi: 'Pháo Mã Tốt Thắng Sĩ Tượng Toàn',
      en: 'Cannon + Horse + Pawn vs Full Guard',
      zh: '炮馬兵仕破士象全',
    },
    technique: {
      vi: 'Pháo Mã phối hợp · Tốt phá Sĩ Tượng',
      en: 'Horse-Cannon Coordination & Pawn Wedge',
      zh: '馬踏臥槽・炮擊士象',
    },
    description: {
      vi: 'Thế tàn công phu đòi hỏi kỹ năng chuyển quân kiên nhẫn: Pháo kiềm Tượng/Tướng, Tốt áp sát làm ngòi và Mã nhảy đúng vị trí Ngọa Tào hoặc Chiếu bí.',
      en: 'A true master test: pair Cannon pins with central Pawn pressure while maneuvering your Horse toward decisive mating squares.',
      zh: '經典技巧型實用殘局：需耐心調動馬步搶點，配合中兵逼兌士象，方能攻破全防。',
    },
    hintText: {
      vi: 'Đưa Mã tiến lên áp sát cánh phải Đen (M7+6) chuẩn bị đe dọa vào trung lộ và kết hợp Pháo.',
      en: 'Advance your Horse inward (H7+6) toward the central outpost to support the high Pawn.',
      zh: '躍馬七進六靠近中心線，與高兵和四路炮形成立體威脅。',
    },
  },
  {
    id: 'rook-pawn-vs-full-guard',
    difficulty: 'advanced',
    category: 'chariot',
    chineseName: '車兵破士象全',
    fen: '2ek1ae2/4a4/4P4/9/9/9/9/2R6/9/4K4 w - - 0 1',
    targetMoves: 18,
    title: {
      vi: 'Xe Tốt Cao Phá Sĩ Tượng Toàn',
      en: 'Rook + High Pawn vs Full Guard',
      zh: '車高兵破士象全',
    },
    technique: {
      vi: 'Tốt áp Cửu Cung · Xe giữ sườn đổi Sĩ',
      en: 'High Pawn Bind + Back-Rank Chariot Check',
      zh: '高兵鎖宮・沉車換士成殺',
    },
    description: {
      vi: 'Một trong những thế tàn nổi tiếng nhất thực chiến: Tốt đứng áp sát tuyến Tượng giữ vị trí vàng, giúp Xe xộc thẳng tuyến đáy công phá toàn bộ Sĩ Tượng.',
      en: 'One of the most prized practical endgames: a deep central Pawn freezes Black’s palace so the Chariot breaks through on the back rank.',
      zh: '實戰最常見的經典勝局：三樓高兵死釘宮頂，紅車沉底借帥力强吃中士破防。',
    },
    hintText: {
      vi: 'Phi Xe thẳng lên tuyến đáy (X7+7) ngay từ nước đầu để kẹp Tướng Đen ở hàng trên hoặc chém Sĩ.',
      en: 'Drive the Chariot directly to the back rank (X7+7) to seize immediate initiative against the corner.',
      zh: '紅車果斷進七沉底（車七進七），利用高兵牽制直接威脅底線殺法。',
    },
  },
  {
    id: 'rook-cannon-vs-rook-advisor',
    difficulty: 'advanced',
    category: 'combined',
    chineseName: '車炮勝車單士',
    fen: '3k5/4a4/9/4r4/9/9/9/2R3C2/4A4/4K4 w - - 0 1',
    targetMoves: 25,
    title: {
      vi: 'Xe Pháo Sĩ Thắng Xe Đơn Sĩ',
      en: 'Rook + Cannon vs Rook + Single Advisor',
      zh: '車炮仕勝車單士',
    },
    technique: {
      vi: 'Xe giữ mặt · Pháo Sĩ lập ngòi sát',
      en: 'Cannon Centralization + Chariot Pin',
      zh: '平中炮借架・車威脅抽將',
    },
    description: {
      vi: 'Cuộc đấu trí cân não nhất ở tàn cuộc đỉnh cao: Đen có Xe giữ tuyến nhưng bị Tướng lệch, Đỏ phải đưa Pháo vào trung lộ khống chế rồi dùng Xe-Tướng phối hợp.',
      en: 'Grandmaster endgame finesse: neutralize Black’s active Chariot by snapping the Cannon to the center behind your Advisor.',
      zh: '高難度車炮殘局：先將炮歸中借仕與帥之威牽制黑車將，再調車尋求兌子或絕殺。',
    },
    hintText: {
      vi: 'Bình Pháo 3=5 (P3=5) lập tức để ghim chặt Xe Đen và Tướng Đen cùng lúc trên trục trung lộ!',
      en: 'Swing the Cannon immediately to file 5 (C3=5) — pinning Black’s Chariot and King down the middle!',
      zh: '立即平炮三平五（炮三平五），藉中帥作架反牽制黑方車將中線！',
    },
  },
];

export function getEndgameById(id: string): XiangqiEndgame | undefined {
  return XIANGQI_ENDGAMES.find((e) => e.id === id);
}
