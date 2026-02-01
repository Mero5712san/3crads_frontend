import React, { useState, useEffect } from 'react';
import io from 'socket.io-client';
import confetti from 'canvas-confetti';

const socket = io('http://10.10.67.149:3001');

const PlayingCard = ({ card, onClick, isSelected, isRed, label, disabled }) => (
    <div className="flex flex-col items-center gap-2">
        <div
            onClick={!disabled ? onClick : undefined}
            className={`
                relative w-20 h-32 md:w-24 md:h-36 bg-white rounded-lg flex flex-col items-center justify-center 
                shadow-xl transition-all duration-200 border-4
                ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                ${isSelected ? 'border-yellow-400 -translate-y-4 scale-105 shadow-yellow-500/50' : 'border-transparent hover:-translate-y-2'}
            `}
        >
            <div className={`absolute top-1 left-1 md:top-2 md:left-2 text-lg md:text-xl font-bold ${isRed ? 'text-red-500' : 'text-black'}`}>
                {card.rank === 'Joker' ? 'J' : card.rank}
            </div>
            <div className={`text-3xl md:text-4xl ${isRed ? 'text-red-500' : 'text-black'}`}>
                {card.suit}
            </div>
            <div className={`absolute bottom-1 right-1 md:bottom-2 md:right-2 text-lg md:text-xl font-bold rotate-180 ${isRed ? 'text-red-500' : 'text-black'}`}>
                {card.rank === 'Joker' ? 'J' : card.rank}
            </div>
        </div>
        {label && <span className="text-[10px] text-emerald-300 font-bold uppercase tracking-widest">{label}</span>}
    </div>
);

export default function Game() {
    const [roomId, setRoomId] = useState('');
    const [username, setUsername] = useState('');
    const [roundLimit, setRoundLimit] = useState(5);
    const [room, setRoom] = useState(null);
    const [error, setError] = useState('');
    const [isJoined, setIsJoined] = useState(false);
    const [showPenalty, setShowPenalty] = useState(false);

    const me = room?.players.find(p => p.id === socket.id);
    const isMyTurn = room?.players[room?.turn]?.id === socket.id;
    const isHost = room?.hostId === socket.id;
    const amIEliminated = me?.eliminated;
    const drawnCard = me?.currentDrawnCard;

    const isRed = (suit) => suit === '♥' || suit === '♦';

    useEffect(() => {
        socket.on('room_data', (data) => {
            setRoom(data);
            setError('');
        });

        socket.on('celebration', () => {
            confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
        });

        socket.on('penalty', () => {
            setShowPenalty(true);
            setTimeout(() => setShowPenalty(false), 2000);
        });

        socket.on('error_msg', (msg) => setError(msg));

        return () => {
            socket.off('room_data');
            socket.off('celebration');
            socket.off('penalty');
            socket.off('error_msg');
        };
    }, []);

    const createRoom = () => {
        if (username) socket.emit('create_room', { username, roundLimit });
        setIsJoined(true);
    };

    const joinRoom = () => {
        if (username && roomId) {
            socket.emit('join_room', { roomId: roomId.toUpperCase(), username });
            setIsJoined(true);
        }
    };

    if (!isJoined) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-[#064e3b]">
                <div className="bg-black/30 p-8 rounded-3xl backdrop-blur-xl border border-white/10 w-[350px] shadow-2xl">
                    <h1 className="text-white text-3xl font-black mb-6 text-center tracking-tighter italic">BLUFF MASTER</h1>
                    {error && <p className="text-red-400 text-xs mb-4 text-center bg-red-900/20 p-2 rounded">{error}</p>}
                    <div className="space-y-4">
                        <input className="w-full bg-white/5 border border-white/10 p-4 rounded-2xl text-white outline-none" placeholder="Display Name" onChange={e => setUsername(e.target.value)} />
                        <div className="pt-4 border-t border-white/10">
                            <p className="text-emerald-400 text-[10px] font-bold uppercase mb-2">Host New Game</p>
                            <div className="flex gap-2">
                                <input type="number" className="w-20 bg-white/5 border border-white/10 p-3 rounded-xl text-white outline-none" value={roundLimit} onChange={e => setRoundLimit(e.target.value)} />
                                <button onClick={createRoom} className="flex-1 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-500 transition-all">Create</button>
                            </div>
                        </div>
                        <div className="pt-4 border-t border-white/10">
                            <p className="text-emerald-400 text-[10px] font-bold uppercase mb-2">Join Existing</p>
                            <div className="flex gap-2">
                                <input className="flex-1 bg-white/5 border border-white/10 p-3 rounded-xl text-white outline-none uppercase" placeholder="Code" onChange={e => setRoomId(e.target.value)} />
                                <button onClick={joinRoom} className="px-6 bg-white/10 text-white font-bold rounded-xl hover:bg-white/20 transition-all">Join</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (room?.status === 'WINNER') {
        const winner = room.players.find(p => !p.eliminated) || room.players[0];
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-[#043d2e] text-white text-center p-6">
                <div className="bg-black/40 p-12 rounded-[3rem] border-4 border-yellow-500 shadow-[0_0_50px_rgba(234,179,8,0.3)]">
                    <h1 className="text-6xl font-black text-yellow-400 mb-2 animate-bounce">🏆 CHAMPION</h1>
                    <p className="text-3xl font-bold text-white mb-8">{winner.username}</p>
                    <button onClick={() => window.location.reload()} className="bg-yellow-500 text-black px-10 py-3 rounded-full font-black uppercase hover:scale-105 transition-transform">Play Again</button>
                </div>
            </div>
        );
    }

    return (
        <div className={`min-h-screen transition-all duration-500 ${showPenalty ? 'bg-red-950' : 'bg-[#043d2e]'} p-4 md:p-6 flex flex-col items-center select-none overflow-hidden relative`}>

            {/* WRONG SHOW OVERLAY */}
            {showPenalty && (
                <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
                    <div className="bg-red-600 text-white px-12 py-6 rounded-2xl shadow-[0_0_100px_rgba(220,38,38,0.8)] border-4 border-white animate-ping absolute opacity-20"></div>
                    <div className="relative text-center">
                        <h2 className="text-red-500 text-8xl font-black italic tracking-tighter drop-shadow-[0_5px_15px_rgba(0,0,0,0.5)]">WRONG SHOW</h2>
                        <p className="text-white text-4xl font-black mt-2">+25 POINTS PENALTY</p>
                    </div>
                </div>
            )}

            <style>{`
                @keyframes shake {
                    0% { transform: translate(1px, 1px) rotate(0deg); }
                    10% { transform: translate(-2px, -3px) rotate(-1deg); }
                    20% { transform: translate(-3px, 0px) rotate(1deg); }
                    30% { transform: translate(3px, 2px) rotate(0deg); }
                    40% { transform: translate(1px, -1px) rotate(1deg); }
                    50% { transform: translate(-1px, 3px) rotate(-1deg); }
                }
                .shake-screen { animation: shake 0.4s cubic-bezier(.36,.07,.19,.97) both; }
            `}</style>

            <div className={`w-full max-w-5xl flex flex-col items-center transition-transform ${showPenalty ? 'shake-screen scale-95' : 'scale-100'}`}>
                {/* HUD */}
                <div className="w-full flex justify-between items-center text-emerald-400 mb-4">
                    <div className="bg-black/20 p-3 md:p-4 rounded-xl border border-white/5">
                        <p className="text-[10px] uppercase font-bold opacity-60">Round {room?.currentRound} / {room?.roundLimit}</p>
                        <div className="text-2xl md:text-3xl text-white font-bold flex items-center gap-2">
                            <span className="text-xs uppercase opacity-40">Joker:</span>
                            {room?.openJoker ? <span className={isRed(room.openJoker.suit) ? 'text-red-500' : 'text-white'}>{room.openJoker.rank}{room.openJoker.suit}</span> : '—'}
                        </div>
                    </div>
                    <div className="text-center">
                        <div className={`px-6 py-2 rounded-full border-2 transition-all ${isMyTurn ? 'bg-yellow-400 border-yellow-600 text-black shadow-lg scale-110' : 'bg-emerald-500/10 border-emerald-500/20 text-white'}`}>
                            <p className="text-xs font-black uppercase italic">
                                {room?.status === 'PLAYING' ? (isMyTurn ? "★ YOUR TURN ★" : `${room.players[room.turn]?.username}'s Turn`) : "In Lobby"}
                            </p>
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="text-[10px] uppercase font-bold opacity-60">Room Code</p>
                        <p className="text-xl md:text-2xl text-white font-mono tracking-widest">{room?.roomId}</p>
                    </div>
                </div>

                {/* TABLE AREA */}
                <div className="relative w-full flex flex-col items-center">
                    {/* Scores */}
                    <div className="absolute top-0 right-0 bg-black/40 backdrop-blur-md rounded-2xl border border-white/10 p-3 w-40 z-10 hidden lg:block">
                        <h3 className="text-[10px] font-black text-emerald-400 mb-2 border-b border-white/10 pb-1 uppercase text-center tracking-widest">Scoreboard</h3>
                        {room?.players.map(p => (
                            <div key={p.id} className={`flex justify-between items-center mb-1.5 p-1.5 rounded ${p.eliminated ? 'opacity-30 line-through' : ''} ${room?.players[room?.turn]?.id === p.id ? 'bg-emerald-400/20' : ''}`}>
                                <span className={`text-[11px] truncate ${p.id === socket.id ? 'text-yellow-400 font-bold' : 'text-white/80'}`}>{p.username}</span>
                                <span className="font-mono text-white text-[10px]">{p.totalScore}</span>
                            </div>
                        ))}
                    </div>

                    {/* Table */}
                    <div className="w-full max-w-2xl h-[250px] md:h-[300px] border-[12px] border-[#065f46] rounded-[150px] flex items-center justify-center gap-8 bg-black/20 shadow-[inset_0_0_50px_rgba(0,0,0,0.5)] relative">
                        {room?.status === 'LOBBY' ? (
                            <div className="text-center">
                                {isHost ? (
                                    <button onClick={() => socket.emit('start_game', room.roomId)} className="bg-emerald-500 text-white px-12 py-4 rounded-full font-black text-2xl shadow-2xl hover:bg-emerald-400 hover:scale-105 transition-all">DEAL CARDS</button>
                                ) : (
                                    <p className="text-white/40 animate-pulse font-bold italic">Waiting for host...</p>
                                )}
                            </div>
                        ) : (
                            <>
                                <div
                                    onClick={() => isMyTurn && !drawnCard && socket.emit('draw_card', { roomId: room.roomId })}
                                    className={`w-20 h-32 md:w-24 md:h-36 bg-blue-900 rounded-xl border-4 border-white/20 flex items-center justify-center shadow-2xl transition-all 
                                        ${isMyTurn && !drawnCard ? 'cursor-pointer hover:scale-110 ring-4 ring-yellow-400' : 'opacity-40'}`}
                                >
                                    <div className="w-10 h-14 border-2 border-white/10 rounded-md" />
                                </div>
                                <div className="w-20 h-32 md:w-24 md:h-36 border-4 border-dashed border-white/5 rounded-xl flex items-center justify-center">
                                    {drawnCard && <PlayingCard card={drawnCard} isRed={isRed(drawnCard.suit)} isSelected={true} label="NEW" />}
                                </div>
                            </>
                        )}
                    </div>

                    {/* PLAYER HAND */}
                    <div className="mt-8 flex flex-col items-center gap-6">
                        <div className="flex gap-4">
                            {me?.hand.map((card) => (
                                <PlayingCard
                                    key={card.id}
                                    card={card}
                                    isRed={isRed(card.suit)}
                                    disabled={!isMyTurn || !drawnCard || amIEliminated}
                                    onClick={() => socket.emit('replace_card', { roomId: room.roomId, cardToDiscardId: card.id })}
                                />
                            ))}
                        </div>
                        {room?.status === 'PLAYING' && !drawnCard && isMyTurn && !amIEliminated && (
                            <button
                                onClick={() => socket.emit('declare_show', room.roomId)}
                                className="bg-red-600 text-white px-16 py-4 rounded-full font-black uppercase tracking-widest shadow-[0_10px_0_rgb(153,27,27)] hover:shadow-[0_5px_0_rgb(153,27,27)] hover:translate-y-[5px] active:shadow-none active:translate-y-[10px] transition-all"
                            >
                                SHOW CARDS
                            </button>
                        )}
                        {amIEliminated && <p className="text-red-500 font-black animate-pulse">YOU ARE ELIMINATED - WATCHING</p>}
                    </div>
                </div>
            </div>
        </div>
    );
}