
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { socket } from './services/mockSocket';
import { GameState, Player, GameRoom, Message } from './types';
import { WORDS_DATA } from './constants';

const AVATARS = ['🐱', '🐶', '🦊', '🐨', '🦁', '🐯', '🐸', '🐼', '🦄', '🐲', '🐙', '🦖'];

const App: React.FC = () => {
  const [userName, setUserName] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState(AVATARS[0]);
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [joined, setJoined] = useState(false);
  const [myId, setMyId] = useState('');
  const [room, setRoom] = useState<(GameRoom & { emojiPool?: string[] }) | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [myEmojis, setMyEmojis] = useState<string[]>([]);
  const [guessInput, setGuessInput] = useState('');
  const [error, setError] = useState('');
  const [cooldown, setCooldown] = useState(false);
  const [status, setStatus] = useState<'IDLE' | 'MATCHMAKING'>('IDLE');
  
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    socket.on('JOINED_SUCCESS', (data: { roomId: string, myId: string }) => {
      setJoined(true);
      setMyId(data.myId);
      setStatus('IDLE');
    });

    socket.on('ROOM_UPDATE', (updatedRoom: GameRoom & { emojiPool?: string[] }) => {
      setRoom(updatedRoom);
    });

    socket.on('JOIN_ERROR', (err: string) => {
      setError(err);
      setStatus('IDLE');
    });

    socket.on('GUESS_COOLDOWN', () => {
      setCooldown(true);
      setTimeout(() => setCooldown(false), 1500);
    });

    socket.on('CHAT_MESSAGE', (msg: Message) => {
      setMessages(prev => [...prev.slice(-49), msg]);
    });

    socket.on('CORRECT_GUESS', (data: { name: string, points: number }) => {
      setMessages(prev => [...prev, { 
        sender: 'System', 
        text: `${data.name} guessed it! +${data.points} pts 💎`, 
        isSystem: true, 
        isCorrect: true 
      }]);
    });

    socket.on('TIMER_TICK', (time: number) => {
      setRoom(prev => prev ? { ...prev, timer: time } : null);
    });
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleQuickPlay = () => {
    if (!userName.trim()) return setError('Enter a name first!');
    setStatus('MATCHMAKING');
    socket.emit('QUICK_PLAY', { name: userName, avatar: selectedAvatar });
  };

  const handleCreatePrivate = () => {
    if (!userName.trim()) return setError('Enter a name first!');
    socket.emit('CREATE_PRIVATE', { name: userName, avatar: selectedAvatar });
  };

  const handleJoinPrivate = () => {
    if (!userName.trim() || !roomCodeInput.trim()) return setError('Need name and code!');
    socket.emit('JOIN_PRIVATE', { name: userName, avatar: selectedAvatar, roomId: roomCodeInput });
  };

  const startGame = () => {
    if (room) socket.emit('START_GAME', { roomId: room.id });
  };

  const addEmoji = (e: string) => {
    if (myEmojis.length < 5) setMyEmojis([...myEmojis, e]);
  };

  const removeEmoji = (index: number) => {
    setMyEmojis(myEmojis.filter((_, i) => i !== index));
  };

  const submitEmojis = () => {
    if (myEmojis.length < 3 || !room) return;
    socket.emit('SUBMIT_EMOJIS', { roomId: room.id, emojis: myEmojis });
    setMyEmojis([]);
  };

  const handleGuess = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guessInput.trim() || !room || cooldown) return;
    socket.emit('GUESS', { roomId: room.id, playerId: myId, text: guessInput });
    setGuessInput('');
  };

  const me = room?.players.find(p => p.id === myId);
  const isGiver = room?.giverId === myId;
  const currentPotential = room ? (100 + (room.timer * 5)) : 0;

  if (!joined) {
    return (
      <div className="flex flex-col items-center justify-center h-screen p-4 bg-slate-900 text-white overflow-y-auto">
        <div className="text-6xl mb-4 emoji-float">{selectedAvatar}</div>
        <h1 className="text-5xl font-black mb-2 text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600 text-center">
          Emoji Guess
        </h1>
        <p className="text-slate-400 mb-8 font-semibold">Social Mystery Challenge</p>
        
        <div className="w-full max-w-sm space-y-6">
          <div className="space-y-4">
            <div className="space-y-2">
                <label className="text-xs font-bold uppercase text-slate-500 tracking-widest ml-1">Your Alias</label>
                <input
                type="text"
                placeholder="Username"
                className="w-full p-4 rounded-2xl bg-slate-800 border border-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-500 text-xl text-center font-bold"
                value={userName}
                onChange={(e) => { setUserName(e.target.value); setError(''); }}
                />
            </div>
            
            <div className="space-y-2">
                <label className="text-xs font-bold uppercase text-slate-500 tracking-widest ml-1 text-center block">Pick Your Avatar</label>
                <div className="grid grid-cols-6 gap-2 p-3 bg-slate-800/50 rounded-2xl border border-slate-700">
                    {AVATARS.map((a) => (
                        <button
                            key={a}
                            onClick={() => setSelectedAvatar(a)}
                            className={`text-2xl p-2 rounded-xl transition-all ${selectedAvatar === a ? 'bg-purple-600 scale-110 shadow-lg' : 'hover:bg-slate-700'}`}
                        >
                            {a}
                        </button>
                    ))}
                </div>
            </div>
          </div>

          {status === 'MATCHMAKING' ? (
            <div className="p-8 bg-slate-800/50 rounded-3xl text-center space-y-4 animate-pulse">
               <div className="text-4xl animate-spin inline-block">⏳</div>
               <p className="font-bold text-xl">Entering lobby...</p>
               <button onClick={() => setStatus('IDLE')} className="text-xs text-slate-500 underline uppercase">Cancel</button>
            </div>
          ) : (
            <>
              <button
                onClick={handleQuickPlay}
                className="w-full p-5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 rounded-2xl font-black text-xl transition-all shadow-xl active:scale-95"
              >
                Quick Play ⚡
              </button>
              <div className="relative flex py-2 items-center">
                  <div className="flex-grow border-t border-slate-700"></div>
                  <span className="flex-shrink mx-4 text-slate-500 font-bold text-xs uppercase">Join Friends</span>
                  <div className="flex-grow border-t border-slate-700"></div>
              </div>
              <div className="grid grid-cols-1 gap-3">
                <button
                  onClick={handleCreatePrivate}
                  className="w-full p-4 bg-slate-800 border-2 border-slate-700 hover:border-purple-500 rounded-2xl font-bold transition-all text-slate-300"
                >
                  Create Private Room
                </button>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Room Code"
                    className="flex-1 p-4 rounded-2xl bg-slate-800 border border-slate-700 focus:outline-none focus:ring-1 focus:ring-purple-500 text-center font-mono uppercase tracking-widest"
                    value={roomCodeInput}
                    onChange={(e) => setRoomCodeInput(e.target.value)}
                  />
                  <button
                    onClick={handleJoinPrivate}
                    className="px-6 bg-purple-600 rounded-2xl font-bold hover:bg-purple-500 transition-all active:scale-95"
                  >
                    Join
                  </button>
                </div>
              </div>
            </>
          )}
          {error && <p className="text-red-400 text-center font-bold text-sm animate-bounce">⚠️ {error}</p>}
        </div>
      </div>
    );
  }

  if (!room) return <div className="p-8 text-center text-white">Connecting...</div>;

  return (
    <div className="flex flex-col h-screen bg-slate-900 text-slate-100 overflow-hidden">
      <header className="p-4 bg-slate-800/80 flex justify-between items-center border-b border-slate-700 shrink-0 z-10 backdrop-blur-md">
        <div className="flex items-center gap-6">
           <div className="hidden sm:block">
              <span className="text-[10px] text-slate-500 font-black block uppercase tracking-widest">ROOM</span>
              <span className="font-mono text-purple-400 font-bold bg-slate-900/50 px-3 py-0.5 rounded-lg border border-purple-500/20">{room.id}</span>
           </div>
           <div className="flex items-center gap-3">
              <div>
                <span className="text-[10px] text-slate-500 font-black uppercase tracking-widest block">ROUND</span>
                <span className="text-xl font-black">{room.roundNumber} <span className="text-xs text-slate-600 font-bold">/ {room.players.length * 2}</span></span>
              </div>
              <div className="h-8 w-px bg-slate-700"></div>
              <div>
                <span className="text-[10px] text-slate-500 font-black uppercase tracking-widest block">TIMER</span>
                <div className="text-xl font-black flex items-center gap-2">
                   <span className={`${room.timer <= 10 ? 'text-red-500 animate-pulse' : 'text-purple-400'}`}>{room.timer}s</span>
                </div>
              </div>
           </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="text-right">
            <span className="text-[10px] text-slate-500 font-black uppercase tracking-widest block">YOUR SCORE</span>
            <span className="text-2xl font-black text-yellow-400 leading-none drop-shadow-sm">{me?.score ?? 0}</span>
          </div>
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-500 flex items-center justify-center font-black text-lg border-2 border-white/20 shadow-lg select-none">
            {me?.avatar}
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col md:flex-row p-4 gap-4 overflow-hidden">
        <div className="flex-1 bg-slate-800/40 rounded-[2.5rem] p-6 flex flex-col items-center justify-center relative border border-white/5 order-1 overflow-hidden shadow-inner">
          {room.state === GameState.LOBBY && (
            <div className="text-center space-y-6">
              <div className="text-9xl mb-4 scale-up-center">🏠</div>
              <h2 className="text-4xl font-black tracking-tight">Game Lobby</h2>
              <div className="space-y-4">
                 <p className="text-slate-400 font-medium">{room.id.startsWith('PUBLIC_') ? 'Waiting for more challengers...' : 'Share this code with friends:'}</p>
                 <div className="text-6xl font-black bg-slate-950/80 p-6 rounded-3xl border border-white/5 tracking-[0.3em] shadow-2xl text-purple-400">{room.id}</div>
                 {me?.isHost && room.players.length >= 2 && (
                    <button onClick={startGame} className="mt-8 px-12 py-5 bg-green-600 hover:bg-green-500 text-white rounded-2xl font-black text-2xl transition-all shadow-xl active:scale-95 uppercase tracking-wide">
                      Launch Game 🚀
                    </button>
                 )}
                 {!me?.isHost && <p className="text-sm text-purple-400 animate-pulse italic mt-4 font-bold">Host will start soon...</p>}
              </div>
            </div>
          )}

          {room.state === GameState.PICKING && (
            <div className="w-full text-center space-y-6 max-w-2xl">
              {isGiver ? (
                <>
                  <div className="inline-block px-4 py-1.5 bg-purple-600/20 border border-purple-500/30 rounded-full mb-2">
                    <span className="text-xs text-purple-400 font-black uppercase tracking-widest">YOU ARE THE EMOJI GIVER</span>
                  </div>
                  <h2 className="text-6xl font-black text-white drop-shadow-md mb-8">
                    {room.currentWord}
                  </h2>
                  
                  <div className="flex justify-center gap-4 min-h-[100px] items-center bg-slate-950/30 p-6 rounded-3xl border border-white/5 mb-8">
                    {myEmojis.map((e, i) => (
                      <button key={i} onClick={() => removeEmoji(i)} className="text-6xl hover:scale-110 active:scale-90 transition-transform relative group animate-bounce-in">
                        {e}
                        <div className="absolute -top-2 -right-2 bg-red-500 text-[10px] w-5 h-5 rounded-full flex items-center justify-center border-2 border-slate-900 group-hover:scale-125 transition-all">✕</div>
                      </button>
                    ))}
                    {[...Array(Math.max(0, 5 - myEmojis.length))].map((_, i) => (
                      <div key={i} className={`w-16 h-16 border-2 border-dashed rounded-2xl flex items-center justify-center text-slate-700 font-black text-xl transition-colors ${(myEmojis.length + i) < 3 ? 'border-purple-500/30 bg-purple-500/5' : 'border-slate-800'}`}>
                        {myEmojis.length + i + 1}
                      </div>
                    ))}
                  </div>

                  <button 
                    disabled={myEmojis.length < 3}
                    onClick={submitEmojis}
                    className={`px-16 py-5 rounded-2xl font-black text-2xl transition-all shadow-2xl active:scale-95 mb-10 ${myEmojis.length < 3 ? 'bg-slate-700 text-slate-500 cursor-not-allowed' : 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:scale-105'}`}
                  >
                    {myEmojis.length < 3 ? `Pick ${3 - myEmojis.length} more` : 'SEND CLUES ⚡'}
                  </button>

                  <div className="grid grid-cols-5 sm:grid-cols-10 md:grid-cols-5 gap-3 p-4 bg-slate-950/40 rounded-[2rem] border border-white/5 overflow-y-auto max-h-56">
                    {(room.emojiPool || []).map((e, i) => (
                      <button 
                        key={i} 
                        disabled={myEmojis.length >= 5} 
                        onClick={() => addEmoji(e)} 
                        className={`text-4xl p-3 rounded-2xl transition-all ${myEmojis.length >= 5 ? 'opacity-20 grayscale cursor-not-allowed' : 'hover:bg-white/10 hover:scale-110 active:scale-90 bg-white/5 shadow-sm'}`}
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <div className="space-y-6">
                  <div className="text-9xl animate-bounce">🎨</div>
                  <h2 className="text-3xl font-black text-white">Cryptic Clues Incoming...</h2>
                  <p className="text-lg text-slate-400 font-medium">Get ready to race! The Emoji Giver is choosing their hints.</p>
                </div>
              )}
            </div>
          )}

          {room.state === GameState.GUESSING && (
            <div className="w-full text-center space-y-12 max-w-xl">
              <div className="flex justify-center gap-6 flex-wrap">
                {room.currentEmojis.map((e, i) => (
                  <div key={i} className="text-[10rem] md:text-[8rem] emoji-float drop-shadow-[0_20px_50px_rgba(139,92,246,0.3)] select-none" style={{ animationDelay: `${i * 0.15}s` }}>
                    {e}
                  </div>
                ))}
              </div>
              <div className="w-full space-y-4">
                {isGiver ? (
                  <div className="bg-purple-600/10 p-10 rounded-[2.5rem] border border-purple-500/20 shadow-2xl">
                    <span className="text-xs font-black text-purple-400 uppercase tracking-widest block mb-4">THEY ARE GUESSING:</span>
                    <p className="text-6xl font-black text-white tracking-tight">{room.currentWord}</p>
                    <p className="mt-8 text-sm text-slate-400 font-medium">You get <span className="text-yellow-400 font-black">+50 bonus pts</span> for every correct guesser!</p>
                  </div>
                ) : me?.isCorrect ? (
                  <div className="bg-green-500/10 p-12 rounded-[2.5rem] border border-green-500/20 shadow-2xl scale-up-center">
                    <div className="text-6xl mb-4">🎯</div>
                    <p className="text-4xl font-black text-green-400">CORRECT!</p>
                    <p className="text-slate-400 mt-2 font-medium">Points secured. Wait for the reveal.</p>
                  </div>
                ) : (
                  <form onSubmit={handleGuess} className="flex flex-col gap-4">
                    <div className={`relative group transition-all duration-300 ${cooldown ? 'animate-shake' : ''}`}>
                      <input
                        autoFocus
                        disabled={cooldown}
                        type="text"
                        placeholder={cooldown ? "WAIT..." : "Enter your guess..."}
                        className={`w-full p-8 rounded-[1.5rem] bg-slate-950 border-4 focus:outline-none text-3xl text-white text-center font-black shadow-2xl transition-all ${cooldown ? 'border-red-500/40 opacity-50' : 'border-white/5 focus:border-purple-600 active:scale-[0.98]'}`}
                        value={guessInput}
                        onChange={(e) => setGuessInput(e.target.value)}
                      />
                      <div className="absolute top-0 right-0 h-full flex items-center pr-8 pointer-events-none">
                        <span className="text-sm font-black text-yellow-500 opacity-60">💰 {currentPotential}</span>
                      </div>
                    </div>
                    {cooldown && <p className="text-xs text-red-400 font-black uppercase tracking-widest animate-pulse">SPAM DETECTED! RELAX ✋</p>}
                    <button 
                      type="submit" 
                      disabled={cooldown}
                      className={`w-full py-6 rounded-[1.5rem] font-black text-2xl transition-all shadow-2xl active:scale-95 text-white ${cooldown ? 'bg-slate-800' : 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:scale-105'}`}
                    >
                      {cooldown ? 'LOCKED' : 'GUESS!'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}

          {room.state === GameState.REVEAL && (
            <div className="text-center animate-in fade-in zoom-in duration-500">
              <span className="text-[10px] text-slate-500 font-black uppercase tracking-[0.2em] block mb-4">THE ANSWER WAS</span>
              <h2 className="text-8xl md:text-9xl font-black mb-10 text-transparent bg-clip-text bg-gradient-to-r from-green-400 via-emerald-400 to-blue-500 leading-none">
                {room.currentWord}
              </h2>
              <div className="flex justify-center gap-6 text-5xl mb-12 opacity-40">
                {room.currentEmojis.map((e, i) => <span key={i} className="animate-pulse" style={{ animationDelay: `${i * 0.2}s` }}>{e}</span>)}
              </div>
              <div className="h-1.5 w-64 bg-slate-900 mx-auto rounded-full overflow-hidden border border-white/5">
                 <div className="h-full bg-purple-500 transition-all duration-1000" style={{ width: `${(room.timer / 7) * 100}%` }}></div>
              </div>
            </div>
          )}

          {room.state === GameState.SCOREBOARD && (
            <div className="w-full max-w-md text-center">
              <div className="text-8xl mb-6">🏆</div>
              <h2 className="text-6xl font-black mb-10 text-yellow-400 tracking-tight">Final Rankings</h2>
              <div className="space-y-3 mb-12">
                {room.players.sort((a,b) => b.score - a.score).map((p, i) => (
                  <div key={p.id} className={`flex items-center justify-between p-6 rounded-3xl bg-slate-950/60 border border-white/5 ${i === 0 ? 'ring-4 ring-yellow-400 scale-110 shadow-2xl z-10' : ''}`}>
                    <div className="flex items-center gap-4">
                      <span className={`text-3xl font-black w-8 ${i === 0 ? 'text-yellow-400' : 'text-slate-600'}`}>{i + 1}</span>
                      <div className="text-2xl">{p.avatar}</div>
                      <span className="font-black text-xl text-white">{p.name}</span>
                    </div>
                    <span className="text-3xl font-black text-yellow-500">{p.score}</span>
                  </div>
                ))}
              </div>
              {me?.isHost && (
                <button onClick={startGame} className="w-full py-6 bg-purple-600 text-white rounded-[1.5rem] font-black text-2xl hover:bg-purple-500 transition-all shadow-2xl active:scale-95 uppercase tracking-widest">
                  NEW GAME 🔄
                </button>
              )}
            </div>
          )}
        </div>

        <aside className="w-full md:w-80 flex flex-col gap-4 shrink-0 order-2 md:order-2 overflow-hidden">
          <section className="flex-1 bg-slate-800/40 rounded-[2rem] border border-white/5 flex flex-col overflow-hidden shadow-lg">
            <div className="p-5 border-b border-white/5 bg-white/5">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] text-center">SOCIAL SCOREBOARD</h3>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2 scrollbar-none">
              {room.players.sort((a, b) => b.score - a.score).map((p, index) => {
                const isUser = p.id === myId;
                const isGiverPlayer = p.id === room.giverId;
                const justCorrect = p.isCorrect && room.state === GameState.GUESSING;
                
                return (
                  <div 
                    key={p.id} 
                    className={`relative group flex items-center justify-between p-3.5 rounded-[1.25rem] transition-all duration-500 border
                      ${isUser ? 'bg-yellow-400/5 border-yellow-400/20 shadow-[0_0_20px_rgba(250,204,21,0.05)]' : 'bg-slate-900/40 border-white/5'}
                      ${isGiverPlayer ? 'ring-2 ring-purple-500/50 bg-purple-500/5' : ''}
                      ${justCorrect ? 'bg-green-500/10 border-green-500/40 translate-x-1' : ''}
                    `}
                  >
                    <div className="flex items-center gap-3 overflow-hidden">
                      <div className={`relative w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-xl border-2 
                        ${isGiverPlayer ? 'bg-purple-600 border-purple-400 shadow-lg' : 'bg-slate-800 border-white/10'}`}>
                        {p.avatar}
                        {isGiverPlayer && <div className="absolute -top-2 -left-1 text-[10px]">👑</div>}
                        {p.isCorrect && <div className="absolute -top-1 -right-1 bg-green-500 w-4 h-4 rounded-full flex items-center justify-center text-[8px] border-2 border-slate-900">✓</div>}
                      </div>
                      <div className="truncate">
                        <div className="flex items-center gap-1.5">
                          <span className={`font-black text-sm truncate ${isUser ? 'text-yellow-400' : 'text-slate-100'}`}>
                            {p.name}
                          </span>
                          {isUser && <span className="text-[8px] bg-yellow-400 text-slate-900 px-1 rounded font-black">ME</span>}
                        </div>
                        {isGiverPlayer && <span className="text-[8px] text-purple-400 font-black uppercase tracking-widest block leading-none">The Giver</span>}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-lg font-black text-white leading-none block">{p.score}</span>
                      <span className="text-[9px] text-slate-500 font-bold uppercase tracking-tighter">PTS</span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="p-4 bg-slate-950/20 text-[9px] text-slate-500 font-bold uppercase tracking-widest text-center border-t border-white/5">
              {room.players.length} Players connected
            </div>
          </section>

          <section className="h-64 md:h-80 bg-slate-800/40 rounded-[2rem] border border-white/5 flex flex-col overflow-hidden shadow-lg">
            <div className="p-4 border-b border-white/5 bg-white/5 flex justify-between items-center">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">LIVE FEED</h3>
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></div>
                <span className="text-[8px] font-black text-red-500">LIVE</span>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2 scrollbar-none text-[11px]">
              {messages.map((m, i) => (
                <div key={i} className={`p-2.5 rounded-xl animate-slide-in ${m.isSystem ? 'bg-purple-900/20 text-purple-300 font-bold border border-purple-500/10' : 'bg-slate-900/60 border border-white/5 shadow-sm'}`}>
                  {!m.isSystem && (
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-[9px] font-black text-slate-500 uppercase">{m.sender}</span>
                    </div>
                  )}
                  <p className={`${m.isCorrect ? 'text-green-400 font-black text-xs' : 'text-slate-200'}`}>{m.text}</p>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>
          </section>
        </aside>
      </main>
    </div>
  );
};

export default App;
