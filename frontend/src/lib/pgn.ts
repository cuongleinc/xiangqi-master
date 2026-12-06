import { uciToReadable } from './notation';
import { AI_LEVEL_CONFIG, Color } from '@repo/shared';
import type { Difficulty } from '@repo/shared';
import type { SavedMoveRecord } from './storage';

interface PgnGameData {
  gameId: string;
  fen: string;
  status: string;
  difficulty: Difficulty;
  playerColor: Color;
  moves: SavedMoveRecord[];
}

function resultString(status: string): string {
  switch (status) {
    case 'red_wins': return '1-0';
    case 'black_wins': return '0-1';
    case 'draw': return '1/2-1/2';
    default: return '*';
  }
}

function todayDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}.${m}.${day}`;
}

export function buildPgn(data: PgnGameData): string {
  const { fen, status, difficulty, playerColor, moves } = data;
  const cfg = AI_LEVEL_CONFIG[difficulty];
  const aiLabel = `Xiangqi Master AI (Lv.${cfg.level} ${cfg.id} · ${cfg.elo})`;
  const redName = playerColor === Color.RED ? 'Player' : aiLabel;
  const blackName = playerColor === Color.BLACK ? 'Player' : aiLabel;

  const lines: string[] = [
    '[Event "AI Training Match"]',
    '[Site "Xiangqi Master"]',
    `[Date "${todayDate()}"]`,
    `[Red "${redName}"]`,
    `[Black "${blackName}"]`,
    `[Result "${resultString(status)}"]`,
    `[FEN "${fen}"]`,
    '',
  ];

  const movetextLines: string[] = [];
  for (let i = 0; i < moves.length; i += 2) {
    const moveNum = Math.floor(i / 2) + 1;
    const red = moves[i];
    const black = moves[i + 1];

    const redNotation = red ? uciToReadable(red.uci, red.fenBefore) : '';
    const blackNotation = black ? uciToReadable(black.uci, black.fenBefore) : '';

    let line = `${moveNum}. ${redNotation}`;
    if (blackNotation) {
      line += ` ${blackNotation}`;
    }
    movetextLines.push(line);
  }

  const result = resultString(status);
  if (movetextLines.length > 0) {
    movetextLines[movetextLines.length - 1] += ` ${result}`;
  } else {
    movetextLines.push(result);
  }

  lines.push(movetextLines.join('  '));
  lines.push('');

  return lines.join('\n');
}

export function downloadPgn(data: PgnGameData): void {
  const pgn = buildPgn(data);
  const blob = new Blob([pgn], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `xiangqi-master-lv${AI_LEVEL_CONFIG[data.difficulty].level}-${todayDate()}.pgn`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
