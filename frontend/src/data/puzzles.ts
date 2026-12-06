export type PuzzleDifficulty = 'basic' | 'intermediate' | 'advanced';

export interface XiangqiPuzzle {
  id: string;
  difficulty: PuzzleDifficulty;
  movesToMate: number;
  motif: Record<'vi' | 'en' | 'zh', string>;
  title: Record<'vi' | 'en' | 'zh', string>;
  description: Record<'vi' | 'en' | 'zh', string>;
  hintText: Record<'vi' | 'en' | 'zh', string>;
  fen: string;
  /** Valid forcing sequences (alternating Red/Black UCI moves ending in Red checkmate) */
  solutions: string[][];
  /** Explanation for each ply in solutions[0] */
  stepNotes: Record<'vi' | 'en' | 'zh', string[]>;
}

export const XIANGQI_PUZZLES: XiangqiPuzzle[] = [
  // ─── BASIC (1 move) ───
  {
    id: 'p01-white-face',
    difficulty: 'basic',
    movesToMate: 1,
    motif: {
      vi: 'Bạch Kiểm Tướng · Sát cục 1 nước',
      en: 'White-Face General · Mate in 1',
      zh: '白臉將 · 一步殺',
    },
    title: {
      vi: 'Thế 1 · Bạch Kiểm Tướng',
      en: 'Puzzle 1 · White-Face General',
      zh: '第1題 · 白臉將殺',
    },
    description: {
      vi: 'Tướng Đỏ đang khống chế lộ 6. Hãy tận dụng mặt tướng để tung đòn chiếu bí ngay trong 1 nước.',
      en: 'The Red King already seals Black’s right escape square. Deliver an immediate back-rank checkmate.',
      zh: '紅帥遙控肋道，藉助「將帥不照面」規則一招制敵。',
    },
    hintText: {
      vi: 'Đưa Xe lộ 9 lên đáy (hàng cuối) — Tướng Đen không thể né sang trái vì lộ mặt tướng!',
      en: 'Drive the file-9 Chariot straight to the back rank — the Black King cannot step into the opposing King file.',
      zh: '將九路車直沉底線將軍，黑將因對臉禁著無法躲閃。',
    },
    fen: '4ka3/4c4/9/8p/9/9/9/9/R8/3K5 w - - 0 1',
    solutions: [['a1a9']],
    stepNotes: {
      vi: ['Xe 9 tiến 8 sát cục! Tướng Đen không thể rẽ sang lộ 4 vì phạm luật mặt tướng với Tướng Đỏ lộ 6.'],
      en: ['Chariot 9 +8 checkmate! Black cannot step left because of the Flying General rule.'],
      zh: ['車九進八絕殺！黑將受紅帥照面限制無處可逃。'],
    },
  },
  {
    id: 'p02-double-cannon',
    difficulty: 'basic',
    movesToMate: 1,
    motif: {
      vi: 'Trùng Pháo Sát · Sát cục 1 nước',
      en: 'Double Cannon Mate · Mate in 1',
      zh: '重炮殺 · 一步殺',
    },
    title: {
      vi: 'Thế 2 · Trùng Pháo Sát',
      en: 'Puzzle 2 · Double Cannon Checkmate',
      zh: '第2題 · 重炮絕殺',
    },
    description: {
      vi: 'Hai Pháo thẳng hàng trên cùng một lộ tạo ra đòn Trùng Pháo không thể che chắn. Hãy hoàn tất thế Trùng Pháo.',
      en: 'Two aligned Cannons create an unblockable Double Cannon battery. Align the second Cannon to strike.',
      zh: '雙炮同線即可構成無法阻擋的重炮殺法，調整後炮到位即可取勝。',
    },
    hintText: {
      vi: 'Chuyển Pháo sau vào trục giữa lộ 5 để làm ngòi cho nhau chiếu Tướng Đen.',
      en: 'Swing the rear Cannon onto central file 5 behind your front Cannon.',
      zh: '將七路炮平至五路，組成中路重炮殺勢。',
    },
    fen: '4k4/9/4C4/8p/2C6/9/9/9/9/3K1R3 w - - 0 1',
    solutions: [['c5e5']],
    stepNotes: {
      vi: ['Pháo 7 bình 5 sát cục! Khi tiến lên hay đứng yên, Pháo trước vẫn là ngòi cố định khiến Tướng Đen không thể thoát.'],
      en: ['Cannon 7 =5 checkmate! Double Cannons leave no legal escape on the center file.'],
      zh: ['炮七平五絕殺！雙炮前後相疊，黑將上退皆被照將。'],
    },
  },
  {
    id: 'p03-iron-bolt',
    difficulty: 'basic',
    movesToMate: 1,
    motif: {
      vi: 'Thiết Môn Thuyên · Sát cục 1 nước',
      en: 'Iron Bolt · Mate in 1',
      zh: '鐵門閂 · 一步殺',
    },
    title: {
      vi: 'Thế 3 · Thiết Môn Thuyên',
      en: 'Puzzle 3 · The Iron Bolt',
      zh: '第3題 · 鐵門閂殺',
    },
    description: {
      vi: 'Sĩ Đen ở tâm cung đang bị Pháo Đỏ lộ 5 ghim chặt. Hãy tìm đòn kết liễu chớp nhoáng.',
      en: 'Black’s central Advisor is pinned by your Central Cannon. Exploit the pin for an instant mate.',
      zh: '黑方中士被紅中炮牽制動彈不得，趁機直取底線。',
    },
    hintText: {
      vi: 'Phóng Xe xuống đáy chiếu Tướng! Sĩ Đen ở tâm cung không thể thoái về cản vì sẽ lộ pháo chiếu.',
      en: 'Launch your Chariot to the back rank; the pinned central Advisor cannot retreat to block.',
      zh: '車直插底線將軍，黑中士一旦移動即成空心炮照將。',
    },
    fen: '4ka3/4a4/9/4c3p/9/4C4/9/9/R8/3K5 w - - 0 1',
    solutions: [['a1a9']],
    stepNotes: {
      vi: ['Xe 9 tiến 8 sát cục! Sĩ Đen bị Pháo lộ 5 ghim cứng qua ngòi Pháo Đen nên không thể lùi về che chắn hàng đáy.'],
      en: ['Chariot 9 +8 checkmate! Black’s center Advisor is pinned by the Central Cannon battery.'],
      zh: ['車九進八絕殺！黑中士被中炮牽制無法退防底線。'],
    },
  },
  {
    id: 'p04-horse-cannon',
    difficulty: 'basic',
    movesToMate: 1,
    motif: {
      vi: 'Mã Hậu Pháo · Sát cục 1 nước',
      en: 'Horse-Behind-Cannon · Mate in 1',
      zh: '馬後炮 · 一步殺',
    },
    title: {
      vi: 'Thế 4 · Mã Hậu Pháo',
      en: 'Puzzle 4 · Horse-Behind-Cannon',
      zh: '第4題 · 馬後炮殺',
    },
    description: {
      vi: 'Mã Đỏ đã chiếm điểm khóa đẹp ngay trước cung Đen. Chỉ còn thiếu một nước điều Pháo.',
      en: 'Your Horse already locks the palace escapes. Position the Cannon behind it for checkmate.',
      zh: '紅馬已封鎖將門退路，只需把炮移至馬後即可絕殺。',
    },
    hintText: {
      vi: 'Kéo Pháo sang lộ 6 đúng phía sau Mã Đỏ để chiếu xuyên qua ngòi Mã.',
      en: 'Slide the Cannon behind your Horse on the same file as the Black King.',
      zh: '將炮平至紅馬後方同線（六路）發砲將軍。',
    },
    fen: '3k1a3/4a4/3H5/8p/9/9/9/2C6/9/4K4 w - - 0 1',
    solutions: [['c2d2']],
    stepNotes: {
      vi: ['Pháo 7 bình 6 sát cục! Mã Đỏ vừa làm ngòi Pháo, vừa chặn đường Tướng Đen rẽ vào trung lộ.'],
      en: ['Cannon 7 =6 checkmate! The Horse acts as screen and blocks the central escape simultaneously.'],
      zh: ['炮七平六絕殺！紅馬既當炮架又鎖住中路退步。'],
    },
  },

  // ─── INTERMEDIATE (2 moves) ───
  {
    id: 'p05-crouching-horse',
    difficulty: 'intermediate',
    movesToMate: 2,
    motif: {
      vi: 'Ngọa Tào Mã · Sát cục 2 nước',
      en: 'Crouching Slot Horse · Mate in 2',
      zh: '臥槽馬 · 二步殺',
    },
    title: {
      vi: 'Thế 5 · Ngọa Tào Mã',
      en: 'Puzzle 5 · Crouching Slot Horse',
      zh: '第5題 · 臥槽馬殺',
    },
    description: {
      vi: 'Đen đỏ mặt thủ chắc với đôi Sĩ giữ hai góc thượng cung. Dùng đòn Ngọa Tào Mã kinh điển để kết liễu trong 2 nước.',
      en: 'Black guards the upper corners with twin Advisors. Unleash the classic Crouching Slot Horse for mate in 2.',
      zh: '黑方雙士固守九宮，運用經典「臥槽馬」配合大車兩步絕殺。',
    },
    hintText: {
      vi: 'Nước 1: Nhảy Mã 2 tiến 2 vào điểm Ngọa Tào (cạnh cung Đen) chiếu Tướng, ép Tướng bước xuống hàng 8 rồi dùng Xe khóa chặt.',
      en: 'Jump the Horse into the Crouching Slot (file 3, one rank below the back rank) with check, then seal rank 8 with the Chariot.',
      zh: '第一步跳馬臥槽將軍逼黑將下二樓，第二步平車封線絕殺。',
    },
    fen: '3aka3/9/9/7Hp/9/9/9/9/R8/3K5 w - - 0 1',
    solutions: [['h6g8', 'e9e8', 'a1a8']],
    stepNotes: {
      vi: [
        'Mã 2 tiến 3 (Ngọa Tào)! Chiếu Tướng đồng thời khóa chân Tướng ở điểm tâm cung.',
        'Bắt buộc: Tướng Đen phải xuống 1 bước vì hai góc đã có Sĩ đứng sẵn.',
        'Xe 9 tiến 7 sát cục! Điểm đứng và ô bên dưới đều nằm trong tầm chân Mã Ngọa Tào.',
      ],
      en: [
        'Horse 2 +3! Crouching Slot check controlling the lower retreat square.',
        'Forced: Black King must step down to rank 8.',
        'Chariot 9 +7 checkmate! The King has no vertical or horizontal escape.',
      ],
      zh: [
        '傌二進三（臥槽馬）照將並鎖住底線與中路。',
        '黑方無士可遮，只能無奈退將。',
        '車九進七絕殺！黑將進退無門。',
      ],
    },
  },
  {
    id: 'p06-double-chariot',
    difficulty: 'intermediate',
    movesToMate: 2,
    motif: {
      vi: 'Song Xa Thác · Sát cục 2 nước',
      en: 'Double Chariot Ladder · Mate in 2',
      zh: '雙車錯 · 二步殺',
    },
    title: {
      vi: 'Thế 6 · Song Xa Thác',
      en: 'Puzzle 6 · Double Chariot Ladder',
      zh: '第6題 · 雙車錯殺',
    },
    description: {
      vi: 'Tướng Đen không còn Sĩ Tượng che chắn. Hãy phối hợp hai Xe đan xen khóa hết mọi hàng ngang.',
      en: 'Without Palace defenders, Black’s King falls to alternating horizontal Chariot checks.',
      zh: '黑方缺士無象，雙車輪番橫排叫將即可成殺。',
    },
    hintText: {
      vi: 'Dùng một Xe chiếu để ép Tướng Đen đi vào biên/chân tường, sau đó Xe còn lại tiến 1 bước kết thúc.',
      en: 'Check with the lead Chariot to push the King onto an edge rank, then deliver mate with the second Chariot.',
      zh: '先用前車將軍逼黑將退步，後車隨即進一補殺。',
    },
    fen: '9/4k4/R8/1R6p/9/9/9/9/9/3K5 w - - 0 1',
    solutions: [
      ['a7a8', 'e8e7', 'b6b7'],
      ['b6b8', 'e8e9', 'a7a9'],
    ],
    stepNotes: {
      vi: [
        'Xe 9 tiến 1 chiếu! Ép Tướng Đen phải chạy xuống cửa cung (hoặc lên đáy nếu đánh biến còn lại).',
        'Bắt buộc: Tướng Đen chỉ còn duy nhất ô thoát khỏi đường chiếu của Xe Đỏ.',
        'Xe 8 tiến 1 sát cục! Hai Xe khóa chặt hai hàng liền kề khiến Tướng Đen hết đường xoay xở.',
      ],
      en: [
        'Chariot 9 +1 check, herding the King toward the palace edge.',
        'Forced retreat onto the final rank.',
        'Chariot 8 +1 checkmate! Classic two-rank Chariot ladder.',
      ],
      zh: [
        '車九進一將軍，迫使黑將移動。',
        '黑將唯一退路。',
        '車八進一絕殺！雙車交替封鎖兩排橫線。',
      ],
    },
  },
  {
    id: 'p07-corner-horse',
    difficulty: 'intermediate',
    movesToMate: 2,
    motif: {
      vi: 'Quải Giác Mã · Sát cục 2 nước',
      en: 'Palace-Corner Horse · Mate in 2',
      zh: '掛角馬 · 二步殺',
    },
    title: {
      vi: 'Thế 7 · Quải Giác Mã',
      en: 'Puzzle 7 · Palace-Corner Horse',
      zh: '第7題 · 掛角馬殺',
    },
    description: {
      vi: 'Đen có đôi Sĩ giữ hai góc trên. Hãy nhảy Mã vào góc sĩ (Quải Giác) tạo thế phối hợp cùng hai Xe kết liễu trong 2 nước.',
      en: 'Black holds both top corners with Advisors. Leap to the Palace-Corner square with check and finish in 2 moves.',
      zh: '黑方雙士鎮守底角，紅馬跳入士角（掛角馬）配合雙車兩步成殺。',
    },
    hintText: {
      vi: 'Nước 1: Mã 3 tiến 4 vào đúng góc sĩ chiếu Tướng Đen, sau đó dùng Xe dưới đáy tiến thẳng lên khóa ngang.',
      en: 'Jump the Horse to the Palace Corner (file 4) with check, forcing the King down before slamming the second Chariot onto rank 8.',
      zh: '第一步跳馬掛角照將逼將下二樓，再以底線長車上壓成殺。',
    },
    fen: '3aka3/9/1R7/8p/6H2/9/9/9/R8/3K5 w - - 0 1',
    solutions: [['g5f7', 'e9e8', 'a1a8']],
    stepNotes: {
      vi: [
        'Mã 3 tiến 4 (Quải Giác Mã)! Chiếu Tướng trực diện và khóa luôn hướng né sang trái của Tướng Đen.',
        'Bắt buộc: Hai góc có Sĩ, Tướng Đen buộc phải bước xuống hàng 8.',
        'Xe 9 tiến 7 sát cục! Xe trên đã khóa hàng 7 còn Xe dưới khóa hàng 8 — góc trái bị chân Mã kiểm soát.',
      ],
      en: [
        'Horse 3 +4! Palace-Corner check covering the left palace square.',
        'Forced: King steps down to rank 8.',
        'Chariot 9 +7 checkmate! The twin Chariots + Corner Horse seal every escape.',
      ],
      zh: [
        '傌三進四（掛角馬）將軍並控制左側退路。',
        '黑將無處可去只能下降。',
        '車九進七絕殺！雙車壓線配掛角馬天衣無縫。',
      ],
    },
  },
  {
    id: 'p08-fishing-horse',
    difficulty: 'intermediate',
    movesToMate: 2,
    motif: {
      vi: 'Điếu Ngư Mã · Sát cục 2 nước',
      en: 'Fishing Horse · Mate in 2',
      zh: '釣魚馬 · 二步殺',
    },
    title: {
      vi: 'Thế 8 · Điếu Ngư Mã',
      en: 'Puzzle 8 · The Fishing Horse',
      zh: '第8題 · 釣魚馬殺',
    },
    description: {
      vi: 'Mã Đỏ đã đứng sẵn ở vị trí Điếu Ngư (hàng 7 lộ 3) khóa chặt cả ô tâm và góc phải. Hãy tìm đòn Xe kết thúc trong 2 nước.',
      en: 'Your Horse sits in the lethal Fishing-Horse outpost blocking two key escapes. Finish with the Chariot in 2 moves.',
      zh: '紅馬已佔領「釣魚馬」絕佳位置封鎖黑將右翼與中腹，出車底線兩步殺棋。',
    },
    hintText: {
      vi: 'Phóng thẳng Xe lộ 1 xuống đáy chiếu Tướng! Nếu Xe Đen kéo về cản thì ăn luôn sát cục.',
      en: 'Send your file-1 Chariot all the way to the back rank with check — Black can only interpose their Chariot once.',
      zh: '一路車一插到底叫將，黑車只能回防墊將，再吃掉即成絕殺。',
    },
    fen: '3ak4/6r2/6H2/p8/9/9/9/9/8R/3K5 w - - 0 1',
    solutions: [['i1i9', 'g8g9', 'i9g9']],
    stepNotes: {
      vi: [
        'Xe 1 tiến 8 chiếu! Nhờ Mã Điếu Ngư khóa ô tâm & góc phải và Tướng Đỏ lộ 6 giữ cánh trái, Tướng Đen bất động.',
        'Bắt buộc: Xe Đen chỉ có nước duy nhất lùi về đáy che chắn.',
        'Xe 1 bình 3 ăn Xe sát cục! Toàn bộ lối thoát đều bị Mã và Mặt Tướng bịt kín.',
      ],
      en: [
        'Chariot 1 +8 check! Fishing Horse + King opposition paralyze the Black King.',
        'Forced block by Black’s Chariot.',
        'Chariot captures on file 3 — checkmate!',
      ],
      zh: [
        '車一進八照將！釣魚馬與紅帥封死黑將全盤逃路。',
        '黑車無奈退底墊吃。',
        '車一平三吃車絕殺！',
      ],
    },
  },

  // ─── ADVANCED (2-3 moves, sacrifices & breakthroughs) ───
  {
    id: 'p09-chariot-sac',
    difficulty: 'advanced',
    movesToMate: 2,
    motif: {
      vi: 'Phế Xe Sát Tướng · Sát cục 2 nước',
      en: 'Chariot Sacrifice · Mate in 2',
      zh: '棄車絕殺 · 二步殺',
    },
    title: {
      vi: 'Thế 9 · Phế Xe Dẫn Hổ',
      en: 'Puzzle 9 · The Chariot Sacrifice',
      zh: '第9題 · 棄車引離',
    },
    description: {
      vi: 'Đen thủ kín kẽ với hai Sĩ. Hãy mạnh dạn phế Xe phá Sĩ để mở toang hàng đáy trong 2 nước.',
      en: 'Twin Advisors guard the back rank. Boldly sacrifice a Chariot to drag the Black King off its refuge.',
      zh: '黑方雙士嚴密護宮，果斷棄車砍士誘出黑將，隨後二路車直搗黃龍。',
    },
    hintText: {
      vi: 'Dùng Xe lộ 6 chém thẳng Sĩ đáy chiếu Tướng! Tướng Đen buộc phải ăn ra rồi dính đòn của Xe còn lại.',
      en: 'Smash the Advisor on the back rank with your file-6 Chariot — forcing the King out for your second Chariot.',
      zh: '以六路車砍殺底士將軍，迫使黑將出面吃車後再雙車會殺。',
    },
    fen: '3aka3/2P6/6H2/8p/3R5/9/9/9/1R7/5K3 w - - 0 1',
    solutions: [['d5d9', 'e9d9', 'b1b9']],
    stepNotes: {
      vi: [
        'Xe 6 tiến 4 chém Sĩ phế Xe! Đây là đòn dẫn ly ép Tướng Đen rời trung cung (vì ô tâm đã bị Mã Điếu Ngư khóa).',
        'Bắt buộc: Tướng Đen không thể xuống tâm cung nên bắt buộc phải ăn Xe.',
        'Xe 8 tiến 8 sát cục! Nhờ có Tốt lộ 7 che chân, Tướng Đen không thể thoát xuống hàng 8.',
      ],
      en: [
        'Chariot 6 +4! Brilliant sacrifice smashing the Advisor while the Fishing Horse seals the center.',
        'Forced capture by the Black King.',
        'Chariot 8 +8 checkmate! Your high Pawn on file 7 cuts off the diagonal/rank escape.',
      ],
      zh: [
        '車六進四棄車砍士！配合釣魚馬封鎖中路逼黑將應吃。',
        '黑將無路可退只能吃車。',
        '車八進八絕殺！七路高兵同時鎖住下二線退路。',
      ],
    },
  },
  {
    id: 'p10-high-pawn',
    difficulty: 'advanced',
    movesToMate: 2,
    motif: {
      vi: 'Tiểu Đao Khoét Tâm · Sát cục 2 nước',
      en: 'Heart-Piercing Pawn · Mate in 2',
      zh: '小刀剜心 · 二步殺',
    },
    title: {
      vi: 'Thế 10 · Tiểu Đao Khoét Tâm',
      en: 'Puzzle 10 · Heart-Piercing Pawn',
      zh: '第10題 · 小刀剜心殺',
    },
    description: {
      vi: 'Tốt Đỏ đã áp sát cửa cung Đen. Thực hiện thế cờ kinh điển "Tiểu Đao Khoét Tâm" (lấy Tốt xuyên tâm cung) hạ gục trong 2 nước.',
      en: 'Your Pawn stands at the Palace gate. Execute the famed "Heart-Piercing Pawn" thrust to mate in 2.',
      zh: '紅兵直逼九宮門戶，運用名局「小刀剜心」棄兵開路兩步成殺。',
    },
    hintText: {
      vi: 'Lao Tốt 5 thẳng vào tâm cung chiếu Tướng — Sĩ Đen bắt buộc ăn vào, để lộ trục giữa cho Xe ăn thẳng sát cục.',
      en: 'Plunge the central Pawn straight into the center of the Palace, luring Black’s Advisor away from the back rank.',
      zh: '大膽挺五兵直入花心叫將，誘使黑士吃兵離位後紅車直奪中心。',
    },
    fen: '3akr3/9/4P1H2/8p/9/9/4R4/9/9/3K5 w - - 0 1',
    solutions: [['e7e8', 'd9e8', 'e3e8']],
    stepNotes: {
      vi: [
        'Tốt 5 tiến 1 (Tiểu Đao Khoét Tâm)! Tướng Đen không thể ăn vì có Xe lộ 5 giữ, buộc Sĩ phải nhảy xuống cản.',
        'Bắt buộc: Sĩ 4 thoái 5 ăn Tốt.',
        'Xe 5 tiến 5 ăn Sĩ sát cục! Mã Đỏ giữ chân Xe, mặt tướng lộ 6 khóa cánh trái và Xe Đen tự bịt cánh phải.',
      ],
      en: [
        'Soldier 5 +1! The King cannot capture due to the file-5 Chariot, forcing the Advisor off the back rank.',
        'Forced capture by the Advisor.',
        'Chariot 5 +5 checkmate! Protected by your Horse while Flying General seals the left.',
      ],
      zh: [
        '兵五進一（小刀剜心）直衝九宮，黑將受紅車威懾不敢動手。',
        '黑士只能落中吃兵。',
        '車五進五吃士絕殺！紅馬護車，白臉將鎖住左側。',
      ],
    },
  },
  {
    id: 'p11-horse-rook-m3',
    difficulty: 'advanced',
    movesToMate: 3,
    motif: {
      vi: 'Ngọa Tào Phá Xa · Sát cục 3 nước',
      en: 'Crouching Horse Breakthrough · Mate in 3',
      zh: '臥槽破車 · 三步殺',
    },
    title: {
      vi: 'Thế 11 · Ngọa Tào Phá Xa',
      en: 'Puzzle 11 · Crouching Horse Breakthrough',
      zh: '第11題 · 臥槽破車殺',
    },
    description: {
      vi: 'Xe Đen ở đáy đang canh phòng cẩn mật nhưng không thể cứu nổi thế công phối hợp Ngọa Tào Mã + Xe trong 3 nước.',
      en: 'Black’s back-rank Chariot looks watchful, yet collapses to a crisp 3-move Crouching Horse + Chariot breakthrough.',
      zh: '黑車雖守底線，但難敵紅方臥槽馬配車的連環三步絕殺。',
    },
    hintText: {
      vi: 'Nước 1: Nhảy Mã Ngọa Tào (h6→g8) ép Tướng xuống; Nước 2: Tiến Xe chiếu hàng 8 bắt buộc Xe Đen lùi về chắn rồi chém luôn!',
      en: 'First jump the Horse to the Crouching Slot; then drive your Chariot to rank 8, forcing Black’s Chariot down to meet capture-mate.',
      zh: '先跳臥槽馬逼將下線，再挺車壓進二路逼黑車退守，最後吃車成殺。',
    },
    fen: '1r1aka3/9/R8/7Hp/9/9/9/9/9/3K5 w - - 0 1',
    solutions: [['h6g8', 'e9e8', 'a7a8', 'b9b8', 'a8b8']],
    stepNotes: {
      vi: [
        'Mã 2 tiến 3 (Ngọa Tào) chiếu Tướng! Khóa chặt điểm tâm cung bên dưới.',
        'Bắt buộc: Tướng Đen buộc phải xuống hàng 8 (Xe Đen lộ 8 không thể cản chân Mã).',
        'Xe 9 tiến 1 chiếu! Ép Xe Đen duy nhất phải lùi về hàng 8 che mặt cho Tướng.',
        'Bắt buộc: Xe 2 thoái 1 cản chiếu.',
        'Xe 9 bình 8 ăn Xe sát cục! Tướng Đen bị chân Mã Ngọa Tào khóa cả trên lẫn dưới.',
      ],
      en: [
        'Horse 2 +3! Crouching Slot check.',
        'Forced descent by the Black King.',
        'Chariot 9 +1 check! Forces Black’s Chariot to block rank 8.',
        'Forced Chariot interposition.',
        'Chariot captures Chariot — checkmate!',
      ],
      zh: [
        '傌二進三（臥槽馬）叫將。',
        '黑將無奈退至二線。',
        '車九進一叫將，迫使黑車退守二線阻擋。',
        '黑車無奈落一。',
        '車九平八吃車絕殺！',
      ],
    },
  },
  {
    id: 'p12-sac-breakthrough',
    difficulty: 'advanced',
    movesToMate: 3,
    motif: {
      vi: 'Phế Xe Đột Phá · Sát cục 3 nước',
      en: 'Twin-Rook Sacrifice · Mate in 3',
      zh: '雙車破宮 · 三步殺',
    },
    title: {
      vi: 'Thế 12 · Phế Xe Đột Phá',
      en: 'Puzzle 12 · Twin-Rook Sacrifice Breakthrough',
      zh: '第12題 · 棄車雙殺',
    },
    description: {
      vi: 'Thế sát tổng lực 3 nước kết hợp Tốt cao, Điếu Ngư Mã và đòn phế Xe xé toang hàng thủ có Xe Đen bảo vệ.',
      en: 'A grand finale combining a High Pawn, Fishing Horse, and Chariot sacrifice to shatter Black’s back-rank defense in 3 moves.',
      zh: '高兵與釣魚馬鎖局，紅方毅然棄車破士再逼退黑車，三步完成華麗絕殺。',
    },
    hintText: {
      vi: 'Bắt đầu bằng đòn phế Xe chém Sĩ đáy (d5→d9) để lôi Tướng Đen ra, rồi phóng Xe lộ 9 xuống đáy bắt chết Xe Đen.',
      en: 'Open with the Chariot sacrifice on the Advisor (file 6 back rank), then sweep your file-9 Chariot down to pin and capture Black’s Chariot.',
      zh: '先棄六路車砍士誘出黑將，再沉九路車叫將奪車成殺。',
    },
    fen: '3aka3/1rP6/6H2/8p/3R5/9/9/9/R8/5K3 w - - 0 1',
    solutions: [['d5d9', 'e9d9', 'a1a9', 'b8b9', 'a9b9']],
    stepNotes: {
      vi: [
        'Xe 6 tiến 4 phế Xe chém Sĩ! Khai màn tổ hợp sát cục (vì Mã Điếu Ngư khóa ô tâm cung).',
        'Bắt buộc: Tướng Đen phải bước sang trái ăn Xe.',
        'Xe 9 tiến 8 chiếu đáy! Nhờ Tốt Đỏ giữ hướng tiến sang phải (hàng 8), Xe Đen buộc phải kéo lên đáy cản.',
        'Bắt buộc: Xe 2 tiến 1 bảo vệ mặt đáy.',
        'Xe 9 bình 8 ăn Xe sát cục! Thế kẹp giữa Tướng, Tốt và Xe hoàn mỹ.',
      ],
      en: [
        'Chariot 6 +4! Sacrifices a Rook on the Advisor while the Fishing Horse guards the center.',
        'Forced capture by Black’s King.',
        'Chariot 9 +8 check! The High Pawn cuts off rank 8, forcing Black’s Rook to block.',
        'Forced back-rank block by Black’s Chariot.',
        'Chariot captures Chariot — checkmate!',
      ],
      zh: [
        '車六進四棄車砍士，發動連環殺著！',
        '黑將唯一應手，吃車出位。',
        '車九進八沉底叫將！紅高兵封鎖二線，逼黑車回防。',
        '黑車無奈上底墊將。',
        '車九平八吃車絕殺！',
      ],
    },
  },
];

export function getPuzzleById(id: string): XiangqiPuzzle | undefined {
  return XIANGQI_PUZZLES.find((p) => p.id === id);
}
