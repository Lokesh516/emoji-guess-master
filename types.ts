
export enum GameState {
  LOBBY = 'LOBBY',
  PICKING = 'PICKING',
  GUESSING = 'GUESSING',
  REVEAL = 'REVEAL',
  SCOREBOARD = 'SCOREBOARD'
}

export interface Player {
  id: string;
  name: string;
  avatar: string;
  score: number;
  isHost: boolean;
  lastGuess?: string;
  isCorrect?: boolean;
}

export interface Message {
  sender: string;
  text: string;
  isSystem?: boolean;
  isCorrect?: boolean;
}

export interface GameRoom {
  id: string;
  state: GameState;
  players: Player[];
  giverId: string | null;
  currentWord: string;
  currentEmojis: string[];
  timer: number;
  roundNumber: number;
}
