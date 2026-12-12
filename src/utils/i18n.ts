export type Language = "uz" | "ru" | "en";

export const I18N = {
  uz: {
    matchLobby: "O‘YIN XONASI", chooseSide: "TOMONNI TANLANG", cyan: "KO‘K", crimson: "QIZIL", random: "TASODIF",
    timeControl: "VAQT", startMatch: "O‘YINNI BOSHLASH", back: "ORQAGA", ready: "TAYYOR",
    waiting: "KUTILMOQDA", cyborg: "SAYBORG AI", tacticalCore: "TAKTIK YAADER",
    localPlayer: "LOKAL O‘YINCHI", matchPaused: "O‘YIN PAUZADA", resume: "DAVOM ETISH",
    restart: "O‘YINNI QAYTADAN BOSHLASH", mute: "OVOZNI O‘CHIRISH", unmute: "OVOZNI YOQISH",
    exitMenu: "MENYUGA CHIQISH", pausesLeft: "PAUZALAR QOLDI", remaining: "QOLDI",
    settings: "SOZLAMALAR", gameConfig: "OYIN SOZLAMALARI", gameSound: "O‘YIN OVOSI",
    soundVolume: "OVOZ BALANDLIGI", language: "TIL", boardView: "DOSKA KO‘RINISHI",
    flip: "AGDARISH", on: "YOQIQ", off: "O‘CHIQ", whiteToMove: "OQ YOZADI", blackToMove: "QORA YOZADI",
    white: "OQ", black: "QORA", you: "SIZ", aiThinking: "AI HISOBLAMOQDA",
    promotion: "PIYODA ALMASHTIRISH", queen: "FERZ", rook: "TORA", bishop: "OFITSER", knight: "OT",
    moveLogEmpty: "YURISHLAR YO‘Q", selectPiece: "DONANI TANLANG", moveLog: "YURISHLAR",
    combatants: "O‘YINCHILAR", board: "DOSKA", rematch: "QAYTADAN O‘YNASH", exitConfirm: "Rostan ham chiqmoqchimisiz?",
    yes: "HA", no: "YO‘Q", whitePrevails: "OQ YUTDI", blackPrevails: "QORA YUTDI",
  },
  ru: {
    matchLobby: "ЛОББИ МАТЧА", chooseSide: "ВЫБЕРИТЕ СТОРОНУ", cyan: "СИНИЙ", crimson: "КРАСНЫЙ", random: "СЛУЧАЙНО",
    timeControl: "ВРЕМЯ", startMatch: "НАЧАТЬ ИГРУ", back: "НАЗАД", ready: "ГОТОВ",
    waiting: "ОЖИДАНИЕ", cyborg: "САЙБОРГ AI", tacticalCore: "ТАКТИЧЕСКОЕ ЯДРО",
    localPlayer: "ЛОКАЛЬНЫЙ ИГРОК", matchPaused: "ИГРА НА ПАУЗЕ", resume: "ПРОДОЛЖИТЬ",
    restart: "ПЕРЕЗАПУСТИТЬ ИГРУ", mute: "ВЫКЛЮЧИТЬ ЗВУК", unmute: "ВКЛЮЧИТЬ ЗВУК",
    exitMenu: "ВЫЙТИ В МЕНЮ", pausesLeft: "ПАУЗ ОСТАЛОСЬ", remaining: "ОСТАЛОСЬ",
    settings: "НАСТРОЙКИ", gameConfig: "НАСТРОЙКИ ИГРЫ", gameSound: "ЗВУК ИГРЫ",
    soundVolume: "ГРОМКОСТЬ", language: "ЯЗЫК", boardView: "ВИД ДОСКИ",
    flip: "ПЕРЕВЕРНУТЬ", on: "ВКЛ", off: "ВЫКЛ", whiteToMove: "ХОД БЕЛЫХ", blackToMove: "ХОД ЧЕРНЫХ",
    white: "БЕЛЫЕ", black: "ЧЕРНЫЕ", you: "ВЫ", aiThinking: "AI ДУМАЕТ",
    promotion: "ПРЕВРАЩЕНИЕ ПЕШКИ", queen: "ФЕРЗЬ", rook: "ЛАДЬЯ", bishop: "СЛОН", knight: "КОНЬ",
    moveLogEmpty: "ХОДОВ НЕТ", selectPiece: "ВЫБЕРИТЕ ФИГУРУ", moveLog: "ЖУРНАЛ ХОДОВ",
    combatants: "ИГРОКИ", board: "ДОСКА", rematch: "РЕВАНШ", exitConfirm: "Вы действительно хотите выйти?",
    yes: "ДА", no: "НЕТ", whitePrevails: "БЕЛЫЕ ПОБЕДИЛИ", blackPrevails: "ЧЕРНЫЕ ПОБЕДИЛИ",
  },
  en: {
    matchLobby: "MATCH LOBBY", chooseSide: "CHOOSE SIDE", cyan: "CYAN", crimson: "CRIMSON", random: "RANDOM",
    timeControl: "TIME CONTROL", startMatch: "START MATCH", back: "BACK", ready: "READY",
    waiting: "WAITING", cyborg: "CYBORG AI", tacticalCore: "TACTICAL CORE",
    localPlayer: "LOCAL PLAYER", matchPaused: "MATCH PAUSED", resume: "RESUME",
    restart: "RESTART MATCH", mute: "MUTE SOUND", unmute: "ENABLE SOUND",
    exitMenu: "EXIT TO MENU", pausesLeft: "PAUSES LEFT", remaining: "REMAINING",
    settings: "SETTINGS", gameConfig: "GAME CONFIG", gameSound: "GAME SOUND",
    soundVolume: "SOUND VOLUME", language: "LANGUAGE", boardView: "BOARD VIEW",
    flip: "FLIP", on: "ON", off: "OFF", whiteToMove: "WHITE TO MOVE", blackToMove: "BLACK TO MOVE",
    white: "WHITE", black: "BLACK", you: "YOU", aiThinking: "AI CALCULATING",
    promotion: "PAWN PROMOTION", queen: "QUEEN", rook: "ROOK", bishop: "BISHOP", knight: "KNIGHT",
    moveLogEmpty: "MOVE LOG EMPTY", selectPiece: "SELECT A PIECE", moveLog: "MOVE LOG",
    combatants: "COMBATANTS", board: "BOARD", rematch: "REMATCH", exitConfirm: "Are you sure you want to exit?",
    yes: "YES", no: "NO", whitePrevails: "WHITE PREVAILS", blackPrevails: "BLACK PREVAILS",
  },
} as const;

export function i18n(language: Language) {
  return I18N[language];
}
