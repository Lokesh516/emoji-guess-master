
import { GameState, Player, GameRoom } from '../types';
import { WORDS_DATA, CATEGORIES, GLOBAL_DISTRACTORS, TIMER_PICKING, TIMER_GUESSING, TIMER_REVEAL } from '../constants';

type Callback = (data: any) => void;

class MockSocketServer {
  private listeners: Record<string, Callback[]> = {};
  private rooms: Record<string, GameRoom> = {};
  private intervals: Record<string, any> = {};
  private lastWords: Record<string, string[]> = {};
  private lastGuessTime: Record<string, number> = {};

  on(event: string, cb: Callback) {
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].push(cb);
  }

  private broadcast(roomId: string, event: string, data: any) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(cb => cb(data));
    }
  }

  private generateEmojiPool(word: string): string[] {
    const data = WORDS_DATA[word];
    if (!data) return GLOBAL_DISTRACTORS.slice(0, 20);

    const clues = [...data.indirect].sort(() => 0.5 - Math.random()).slice(0, 6);
    const traps = [...data.traps].sort(() => 0.5 - Math.random()).slice(0, 6);
    
    const pool = [...clues, ...traps];
    const availableDistractors = GLOBAL_DISTRACTORS.filter(d => !data.blocked.includes(d));
    
    while (pool.length < 20) {
      const rand = availableDistractors[Math.floor(Math.random() * availableDistractors.length)];
      if (!pool.includes(rand)) pool.push(rand);
    }

    return pool.sort(() => 0.5 - Math.random());
  }

  emit(event: string, data: any) {
    if (event === 'QUICK_PLAY') {
      let roomId = Object.keys(this.rooms).find(id => id.startsWith('PUBLIC_') && this.rooms[id].players.length < 8 && this.rooms[id].state === GameState.LOBBY);
      if (!roomId) {
        roomId = 'PUBLIC_' + Math.random().toString(36).substr(2, 4).toUpperCase();
        this.createRoom(roomId);
      }
      this.joinRoom(roomId, data.name, data.avatar);
    }

    if (event === 'CREATE_PRIVATE') {
      const roomId = Math.random().toString(36).substr(2, 4).toUpperCase();
      this.createRoom(roomId);
      this.joinRoom(roomId, data.name, data.avatar);
    }

    if (event === 'JOIN_PRIVATE') {
      const roomId = data.roomId.toUpperCase();
      if (this.rooms[roomId]) {
        this.joinRoom(roomId, data.name, data.avatar);
      } else {
        this.broadcast(roomId, 'JOIN_ERROR', 'Room not found');
      }
    }

    if (event === 'START_GAME') {
      this.startNewRound(data.roomId);
    }

    if (event === 'SUBMIT_EMOJIS') {
      const room = this.rooms[data.roomId];
      if (room && data.emojis?.length >= 3 && data.emojis?.length <= 5) {
        room.currentEmojis = data.emojis;
        room.state = GameState.GUESSING;
        room.timer = TIMER_GUESSING;
        this.broadcast(room.id, 'ROOM_UPDATE', { ...room });
        this.startTimer(room.id);
      }
    }

    if (event === 'GUESS') {
      const room = this.rooms[data.roomId];
      if (!room || room.state !== GameState.GUESSING) return;
      const player = room.players.find(p => p.id === data.playerId);
      if (player && !player.isCorrect) {
        const now = Date.now();
        const lastGuess = this.lastGuessTime[player.id] || 0;
        if (now - lastGuess < 1500) {
          this.broadcast(room.id, 'GUESS_COOLDOWN', { playerId: player.id });
          return;
        }
        this.lastGuessTime[player.id] = now;

        if (data.text.toLowerCase().trim() === room.currentWord.toLowerCase()) {
          const points = 100 + (room.timer * 5);
          player.isCorrect = true;
          player.score += points;
          const giver = room.players.find(p => p.id === room.giverId);
          if (giver) giver.score += 50;
          this.broadcast(room.id, 'CORRECT_GUESS', { name: player.name, points });
          if (room.players.filter(p => p.id !== room.giverId).every(p => p.isCorrect)) {
            this.revealWord(room.id);
          }
        } else {
          this.broadcast(room.id, 'CHAT_MESSAGE', { sender: player.name, text: data.text });
        }
        this.broadcast(room.id, 'ROOM_UPDATE', { ...room });
      }
    }
  }

  private createRoom(roomId: string) {
    this.rooms[roomId] = {
      id: roomId,
      state: GameState.LOBBY,
      players: [],
      giverId: null,
      currentWord: '',
      currentEmojis: [],
      timer: 0,
      roundNumber: 0
    };
    this.lastWords[roomId] = [];
  }

  private joinRoom(roomId: string, name: string, avatar: string) {
    const room = this.rooms[roomId];
    const newPlayer: Player = { 
      id: Math.random().toString(36).substr(2, 9), 
      name, 
      avatar: avatar || '👤',
      score: 0, 
      isHost: room.players.length === 0 
    };
    room.players.push(newPlayer);
    this.broadcast(roomId, 'JOINED_SUCCESS', { roomId, myId: newPlayer.id });
    this.broadcast(roomId, 'ROOM_UPDATE', { ...room });
    if (roomId.startsWith('PUBLIC_') && room.players.length >= 4 && room.state === GameState.LOBBY) {
      this.startNewRound(roomId);
    }
  }

  private startNewRound(roomId: string) {
    const room = this.rooms[roomId];
    if (!room) return;
    
    const cats = Object.keys(CATEGORIES);
    let pickedWord = "";
    while(!pickedWord || this.lastWords[roomId].includes(pickedWord)) {
      const cat = cats[Math.floor(Math.random() * cats.length)];
      const words = CATEGORIES[cat as keyof typeof CATEGORIES];
      pickedWord = words[Math.floor(Math.random() * words.length)];
    }
    
    this.lastWords[roomId].push(pickedWord);
    if (this.lastWords[roomId].length > 10) this.lastWords[roomId].shift();

    room.roundNumber++;
    room.state = GameState.PICKING;
    room.timer = TIMER_PICKING;
    room.currentEmojis = [];
    room.currentWord = pickedWord;
    room.players.forEach(p => p.isCorrect = false);

    const currentIndex = room.players.findIndex(p => p.id === room.giverId);
    room.giverId = room.players[(currentIndex + 1) % room.players.length].id;

    const pool = this.generateEmojiPool(pickedWord);
    this.broadcast(roomId, 'ROOM_UPDATE', { ...room, emojiPool: pool });
    this.startTimer(roomId);
  }

  private revealWord(roomId: string) {
    const room = this.rooms[roomId];
    if (!room) return;
    room.state = GameState.REVEAL;
    room.timer = TIMER_REVEAL;
    this.broadcast(roomId, 'ROOM_UPDATE', { ...room });
  }

  private startTimer(roomId: string) {
    if (this.intervals[roomId]) clearInterval(this.intervals[roomId]);
    this.intervals[roomId] = setInterval(() => {
      const room = this.rooms[roomId];
      if (!room) return clearInterval(this.intervals[roomId]);
      if (room.timer > 0) {
        room.timer--;
        this.broadcast(roomId, 'TIMER_TICK', room.timer);
      } else {
        this.handleTimerEnd(roomId);
      }
    }, 1000);
  }

  private handleTimerEnd(roomId: string) {
    const room = this.rooms[roomId];
    if (!room) return;
    if (room.state === GameState.PICKING || room.state === GameState.GUESSING) {
      this.revealWord(roomId);
    } else if (room.state === GameState.REVEAL) {
      if (room.roundNumber >= room.players.length * 2) {
        room.state = GameState.SCOREBOARD;
        this.broadcast(roomId, 'ROOM_UPDATE', { ...room });
      } else {
        this.startNewRound(roomId);
      }
    }
  }
}

export const socket = new MockSocketServer();
