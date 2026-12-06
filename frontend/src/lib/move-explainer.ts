import {
  generateLegalMoves,
  getPiece,
  getPieceInfo,
  indexFromRowCol,
  parseFen,
} from '@repo/xiangqi-core';
import { Color, PieceType } from '@repo/shared';
import { uciToCoords, uciToReadable, uciToVerbose } from './notation';

export interface ExplainMoveParams {
  uci: string;
  fenBefore: string;
  fenAfter: string;
  classification?: string;
  evaluationBefore?: number;
  evaluationAfter?: number;
  bestMoveBefore?: string;
  isCheck?: boolean;
  isCapture?: boolean;
  capturedPiece?: number;
  locale?: string;
}

export interface AlternativeSuggestion {
  uci: string;
  readable: string;
  verbose: string;
  reason: string;
}

export interface MoveAnalysisDetail {
  uci: string;
  readable: string;
  verbose: string;
  moverColor: Color;
  deltaCp: number | null;
  headline: string;
  reasons: string[];
  alternative: AlternativeSuggestion | null;
}

type Loc = 'vi' | 'en' | 'zh';

function normLoc(locale?: string): Loc {
  if (locale?.startsWith('vi')) return 'vi';
  if (locale?.startsWith('zh')) return 'zh';
  return 'en';
}

const PIECE_NAMES: Record<Loc, Record<string, string>> = {
  vi: {
    king: 'Tướng',
    advisor: 'Sĩ',
    elephant: 'Tượng',
    horse: 'Mã',
    chariot: 'Xe',
    cannon: 'Pháo',
    soldier: 'Tốt',
  },
  en: {
    king: 'King',
    advisor: 'Advisor',
    elephant: 'Elephant',
    horse: 'Horse',
    chariot: 'Chariot',
    cannon: 'Cannon',
    soldier: 'Soldier',
  },
  zh: {
    king: '將帥',
    advisor: '士仕',
    elephant: '象相',
    horse: '馬',
    chariot: '車',
    cannon: '炮',
    soldier: '兵卒',
  },
};

function summarizeAlternativeReason(bestUci: string, fenBefore: string, loc: Loc): string {
  const coords = uciToCoords(bestUci);
  if (!coords) {
    return loc === 'vi'
      ? 'Giữ thế chủ động và cân bằng đội hình tốt hơn.'
      : loc === 'zh'
        ? '能更好地保持先手與陣型協調。'
        : 'Maintains stronger initiative and coordination.';
  }

  try {
    const parsed = parseFen(fenBefore);
    const [fromRow, fromCol] = coords.from;
    const [toRow, toCol] = coords.to;
    const targetPiece = getPiece(parsed.board, indexFromRowCol(toRow, toCol));
    const movedPiece = getPiece(parsed.board, indexFromRowCol(fromRow, fromCol));
    const movedInfo = movedPiece ? getPieceInfo(movedPiece) : null;
    const targetInfo = targetPiece ? getPieceInfo(targetPiece) : null;

    if (targetInfo) {
      const capName = PIECE_NAMES[loc][targetInfo.type] || targetInfo.type;
      return loc === 'vi'
        ? `Ăn được ${capName} đối phương để giành lợi thế lực lượng.`
        : loc === 'zh'
          ? `可吃掉對方${capName}取得子力優勢。`
          : `Captures enemy ${capName} for material gain.`;
    }

    if (toCol === 4) {
      return loc === 'vi'
        ? 'Chiếm trục trung lộ 5 gây sức ép trực tiếp lên Tướng đối phương.'
        : loc === 'zh'
          ? '搶佔五路中線，直接向對方將府施壓。'
          : 'Seizes central file 5 to pressure the enemy center.';
    }

    if (movedInfo?.type === PieceType.CHARIOT && (fromRow === 0 || fromRow === 9)) {
      return loc === 'vi'
        ? 'Xuất Xe chủ lực sớm giúp kiểm soát các trục thoáng.'
        : loc === 'zh'
          ? '儘早出動主力大車搶佔要道。'
          : 'Activates your Chariot early onto key open files.';
    }

    return loc === 'vi'
      ? 'Bảo vệ điểm yếu tốt hơn và giữ nhịp phát triển quân hài hòa.'
      : loc === 'zh'
        ? '兼顧防守要點並保持更流暢的子力出動。'
        : 'Provides stronger defense and smoother piece development.';
  } catch {
    return loc === 'vi'
      ? 'Phương án được engine đánh giá tối ưu hơn.'
      : loc === 'zh'
        ? '引擎評估此手整體價值更高。'
        : 'Rated higher by the engine.';
  }
}

export function explainMove(params: ExplainMoveParams): MoveAnalysisDetail {
  const {
    uci,
    fenBefore,
    fenAfter,
    classification,
    evaluationBefore,
    evaluationAfter,
    bestMoveBefore,
    isCheck,
    isCapture,
    capturedPiece,
    locale,
  } = params;

  const loc = normLoc(locale);
  const readable = uciToReadable(uci, fenBefore, loc);
  const verbose = uciToVerbose(uci, fenBefore, loc);

  let moverColor: Color = Color.RED;
  const reasons: string[] = [];

  try {
    const parsedBefore = parseFen(fenBefore);
    moverColor = parsedBefore.turn;
    const opponentColor = moverColor === Color.RED ? Color.BLACK : Color.RED;
    const coords = uciToCoords(uci);

    if (coords) {
      const [fromRow, fromCol] = coords.from;
      const [toRow, toCol] = coords.to;
      const movedCode = getPiece(parsedBefore.board, indexFromRowCol(fromRow, fromCol));
      const movedInfo = movedCode ? getPieceInfo(movedCode) : null;

      // 1. Check & Capture
      if (isCheck) {
        reasons.push(
          loc === 'vi'
            ? 'Chiếu Tướng trực tiếp, buộc đối phương phải xử lý ngay lập tức.'
            : loc === 'zh'
              ? '直接照將，迫使對手必須立即應對。'
              : 'Delivers a direct check, forcing an immediate response.',
        );
      }

      if (isCapture) {
        const capInfo = capturedPiece ? getPieceInfo(capturedPiece) : null;
        const capName = capInfo ? PIECE_NAMES[loc][capInfo.type] : undefined;
        reasons.push(
          capName
            ? loc === 'vi'
              ? `Ăn quân ${capName} đối phương, thu gọn ưu thế lực lượng.`
              : loc === 'zh'
                ? `吃掉對方${capName}，擴大子力優勢。`
                : `Captures enemy ${capName} to gain material.`
            : loc === 'vi'
              ? 'Ăn quân đối phương để cải thiện cán cân lực lượng.'
              : loc === 'zh'
                ? '吃子得先，改善盤面子力對比。'
                : 'Captures an enemy piece.',
        );
      }

      // 2. Analyze resulting board position (hanging piece / newly threatened pieces)
      const parsedAfter = parseFen(fenAfter);
      const oppMoves = generateLegalMoves(parsedAfter.board, opponentColor);
      const isHungAfterMove = oppMoves.some(
        (m) => m.toRow === toRow && m.toCol === toCol,
      );

      if (
        isHungAfterMove &&
        (classification === 'INACCURACY' ||
          classification === 'MISTAKE' ||
          classification === 'BLUNDER' ||
          (evaluationBefore !== undefined &&
            evaluationAfter !== undefined &&
            (moverColor === Color.RED
              ? evaluationAfter - evaluationBefore
              : evaluationBefore - evaluationAfter) <= -120))
      ) {
        const movedName = movedInfo ? PIECE_NAMES[loc][movedInfo.type] : '';
        reasons.push(
          loc === 'vi'
            ? `Cảnh báo: ${movedName || 'Quân vừa đi'} đang rơi vào tầm bắt của đối phương.`
            : loc === 'zh'
              ? `警示：剛移動的${movedName || '棋子'}正處於對方火力攻擊範圍內。`
              : `Warning: The moved ${movedName || 'piece'} can be captured on this square.`,
        );
      } else {
        // Check if mover now attacks high-value enemy pieces (Chariot, Cannon, Horse)
        const ourNextMoves = generateLegalMoves(parsedAfter.board, moverColor);
        const threatenedTypes = new Set<string>();
        for (const m of ourNextMoves) {
          if (m.fromRow !== toRow || m.fromCol !== toCol) continue;
          const targetCode = getPiece(parsedAfter.board, indexFromRowCol(m.toRow, m.toCol));
          if (!targetCode) continue;
          const tInfo = getPieceInfo(targetCode);
          if (
            tInfo &&
            (tInfo.type === PieceType.CHARIOT ||
              tInfo.type === PieceType.CANNON ||
              tInfo.type === PieceType.HORSE)
          ) {
            threatenedTypes.add(PIECE_NAMES[loc][tInfo.type] || tInfo.type);
          }
        }
        if (threatenedTypes.size > 0 && !isCheck) {
          const list = Array.from(threatenedTypes).join(', ');
          reasons.push(
            loc === 'vi'
              ? `Đặt quân vào vị trí công kích, uy hiếp trực tiếp ${list} đối phương.`
              : loc === 'zh'
                ? `搶佔進攻好位，直接威脅對方${list}。`
                : `Places the piece actively, directly threatening enemy ${list}.`,
          );
        }
      }

      // 3. Positional / Strategic heuristics
      if (movedInfo) {
        if (
          movedInfo.type === PieceType.SOLDIER &&
          ((moverColor === Color.RED && fromRow <= 4 && toRow >= 5) ||
            (moverColor === Color.BLACK && fromRow >= 5 && toRow <= 4))
        ) {
          reasons.push(
            loc === 'vi'
              ? 'Tốt vượt sông tăng mạnh giá trị chiến đấu, mở rộng tầm kiểm soát sang phần sân đối phương.'
              : loc === 'zh'
                ? '兵卒過河威力大增，滲透至對方腹地協同作戰。'
                : 'Soldier crosses the river, significantly boosting attacking value.',
          );
        } else if (
          movedInfo.type === PieceType.CHARIOT &&
          ((moverColor === Color.RED && fromRow === 0 && toRow > 0) ||
            (moverColor === Color.BLACK && fromRow === 9 && toRow < 9))
        ) {
          reasons.push(
            loc === 'vi'
              ? 'Kích hoạt Xe chủ lực rời hàng đáy để chiếm tuyến mở trọng yếu.'
              : loc === 'zh'
                ? '主力大車離底出動，搶佔縱橫要道。'
                : 'Activates a Chariot off the back rank onto open lines.',
          );
        } else if (
          (movedInfo.type === PieceType.CANNON || movedInfo.type === PieceType.HORSE) &&
          toCol === 4 &&
          fromCol !== 4
        ) {
          reasons.push(
            loc === 'vi'
              ? 'Đưa quân vào trục trung lộ 5 để kiểm soát trung tâm và gây áp lực lên Tướng.'
              : loc === 'zh'
                ? '調子搶佔五路中線，掌握中心主動權。'
                : 'Centralizes onto file 5 to dominate the heart of the board.',
          );
        } else if (
          movedInfo.type === PieceType.ADVISOR ||
          movedInfo.type === PieceType.ELEPHANT
        ) {
          reasons.push(
            loc === 'vi'
              ? 'Củng cố phòng tuyến Sĩ Tượng, bảo vệ cung Tướng vững chắc trước khi phản công.'
              : loc === 'zh'
                ? '補起士象穩固九宮防線，為反擊打好基礎。'
                : 'Fortifies the Palace defense before launching counterplay.',
          );
        }
      }
    }
  } catch {
    // Fallback cleanly if FEN parsing encounters unexpected edge cases
  }

  if (reasons.length === 0) {
    reasons.push(
      loc === 'vi'
        ? 'Điều phối quân linh hoạt nhằm giữ cân bằng thế trận và chuẩn bị nhịp công thủ tiếp theo.'
        : loc === 'zh'
          ? '靈活調度子力，維持盤面均衡並為後續攻防蓄勢。'
          : 'Repositions cleanly to maintain balance and prepare the next phase.',
    );
  }

  let deltaCp: number | null = null;
  if (evaluationBefore !== undefined && evaluationAfter !== undefined) {
    deltaCp =
      moverColor === Color.RED
        ? evaluationAfter - evaluationBefore
        : evaluationBefore - evaluationAfter;
  }

  // Headline based on classification or delta
  let headline: string;
  switch (classification) {
    case 'BEST':
      headline =
        loc === 'vi'
          ? 'Nước đi tối ưu! Khai thác chính xác nhịp độ và điểm mạnh trên bàn cờ.'
          : loc === 'zh'
            ? '最佳招法！精準把握了當前的最佳機會與步調。'
            : 'Best move! Finds the sharpest continuation in this position.';
      break;
    case 'EXCELLENT':
      headline =
        loc === 'vi'
          ? 'Nước đi rất chuẩn xác, duy trì trọn vẹn áp lực và ưu thế.'
          : loc === 'zh'
            ? '極佳的招法，穩穩延續盤面優勢與壓力。'
            : 'Excellent move, keeping full pressure on the position.';
      break;
    case 'GOOD':
      headline =
        loc === 'vi'
          ? 'Nước đi hợp lý, giữ được thế trận ổn định.'
          : loc === 'zh'
            ? '穩健合理的招法，維持盤面平衡。'
            : 'Solid move that keeps the position well balanced.';
      break;
    case 'INACCURACY':
      headline =
        loc === 'vi'
          ? 'Hơi thiếu chính xác — làm giảm bớt phần nào nhịp độ hoặc ưu thế.'
          : loc === 'zh'
            ? '略顯緩手——讓出了一部分主動權或細微優勢。'
            : 'Slight inaccuracy — concedes a bit of initiative.';
      break;
    case 'MISTAKE':
      headline =
        loc === 'vi'
          ? 'Nước đi sai lầm, tạo cơ hội cho đối phương phản kích hoặc lấy lại thế cân bằng.'
          : loc === 'zh'
            ? '出現失誤，給了對手反擊或扳回局勢的機會。'
            : 'Mistake — gives the opponent a clear chance to strike back.';
      break;
    case 'BLUNDER':
      headline =
        loc === 'vi'
          ? 'Sai lầm nghiêm trọng! Đánh mất lợi thế lớn hoặc để hở đòn chiến thuật.'
          : loc === 'zh'
            ? '嚴重漏招！失去重大優勢或露出明顯破綻。'
            : 'Blunder! Drops significant advantage or allows a tactical shot.';
      break;
    default:
      headline =
        loc === 'vi'
          ? 'Đang tiếp tục phân tích chiều sâu cho nước đi này.'
          : loc === 'zh'
            ? '正在深化分析此手棋的戰術價值。'
            : 'Analyzing the positional impact of this move.';
  }

  let alternative: AlternativeSuggestion | null = null;
  if (
    bestMoveBefore &&
    bestMoveBefore !== uci &&
    (classification === 'INACCURACY' ||
      classification === 'MISTAKE' ||
      classification === 'BLUNDER' ||
      classification === 'GOOD')
  ) {
    alternative = {
      uci: bestMoveBefore,
      readable: uciToReadable(bestMoveBefore, fenBefore, loc),
      verbose: uciToVerbose(bestMoveBefore, fenBefore, loc),
      reason: summarizeAlternativeReason(bestMoveBefore, fenBefore, loc),
    };
  }

  return {
    uci,
    readable,
    verbose,
    moverColor,
    deltaCp,
    headline,
    reasons: reasons.slice(0, 3),
    alternative,
  };
}
