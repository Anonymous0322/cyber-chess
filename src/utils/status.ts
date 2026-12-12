import type { Color } from "chess.js";
import { i18n, type Language } from "./i18n";

export interface StatusInfo {
  label: string;
  detail: string;
  tone: "white" | "black" | "danger" | "neutral";
}

export function getStatusInfo(args: {
  turn: Color;
  isCheck: boolean;
  isCheckmate: boolean;
  isStalemate: boolean;
  isDraw: boolean;
  winner: Color | "draw" | null;
  isAiThinking: boolean;
  language?: Language;
}): StatusInfo {
  const { turn, isCheck, isCheckmate, isStalemate, isDraw, winner, isAiThinking, language = "en" } = args;
  const t = i18n(language);

  if (isCheckmate && winner) {
    return {
      label: language === "uz" ? "MAT" : language === "ru" ? "МАТ" : "CHECKMATE",
      detail: "",
      tone: winner === "w" ? "white" : "black",
    };
  }
  if (isStalemate) {
    return { label: language === "uz" ? "PAT" : language === "ru" ? "ПАТ" : "STALEMATE", detail: "", tone: "neutral" };
  }
  if (isDraw) {
    return { label: language === "uz" ? "DURANG" : language === "ru" ? "НИЧЬЯ" : "DRAW", detail: "", tone: "neutral" };
  }
  if (isCheck) {
    return { label: language === "uz" ? "SHAX" : language === "ru" ? "ШАХ" : "CHECK", detail: "", tone: "danger" };
  }
  if (isAiThinking) {
    return { label: t.aiThinking, detail: "", tone: turn === "w" ? "white" : "black" };
  }
  return turn === "w"
    ? { label: t.whiteToMove, detail: "", tone: "white" }
    : { label: t.blackToMove, detail: "", tone: "black" };
}
