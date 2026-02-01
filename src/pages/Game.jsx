import React, { useState, useEffect } from 'react';
import io from 'socket.io-client';
import confetti from 'canvas-confetti';

const socket = io('http://localhost:3001');

const PlayingCard = ({ card, onClick, isSelected, isRed, label }) => (
    <div className="flex flex-col items-center gap-2">
        <div
            onClick={onClick}
            className={`
                relative w-20 h-32 md:w-24 md:h-36 bg-white rounded-lg flex flex-col items-center justify-center 
                shadow-xl cursor-pointer transition-all duration-200 border-4
                ${isSelected ? 'border-yellow-400 -translate-y-4 scale-105 shadow-yellow-500/50' : 'border-transparent hover:-translate-y-2'}
            `}
        >
            <div className={`absolute top-1 left-1 md:top-2 md:left-2 text-lg md:text-xl font-bold ${isRed ? 'text-red-500' : 'text-black'}`}>
                {card.rank}
            </div>
            <div className={`text-3xl md:text-4xl ${isRed ? 'text-red-500' : 'text-black'}`}>
                {card.suit}
            </div>
            <div className={`absolute bottom-1 right-1 md:bottom-2 md:right-2 text-lg md:text-xl font-bold rotate-180 ${isRed ? 'text-red-500' : 'text-black'}`}>
                {card.rank}
            </div>
        </div>
        {label && <span className="text-[10px] text-emerald-300 font-bold uppercase tracking-tighter">{label}</span>}
    </div>
);

export default function Game() {
    const [roomId, setRoomId] = useState('');
    const [username, setUsername] = useState('');
    const [roundLimit, setRoundLimit] = useState(5);
    const [room, setRoom] = useState(null);
    const [myHand, setMyHand] = useState([]);
    const [drawnCard, setDrawnCard] = useState(null);
    const [isJoined, setIsJoined] = useState(false);
    const [error, setError] = useState('');

    const isMyTurn = room?.players[room?.turn]?.id === socket.id;
    const isHost = room?.hostId === socket.id;
    const amIEliminated = room?.players.find(p => p.id === socket.id)?.eliminated;
    const isRed = (suit) => suit === '♥' || suit === '♦';

    useEffect(() => {
        socket.on('room_created', ({ roomId, room }) => {
            setRoomId(roomId);
            setRoom(room);
            setIsJoined(true);
        });

        socket.on('room_data', (data) => {
            setRoom(data);
            const me = data.players.find(p => p.id === socket.id);
            if (me) setMyHand(me.hand);
            setDrawnCard(null);
        });

        socket.on('celebration', () => {
            confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
        });

        socket.on('player_eliminated', (name) => {
            alert(`ROUND LIMIT REACHED! ${name} has been eliminated!`);
        });

        socket.on('error_msg', (msg) => { setError(msg); setIsJoined(false); });
        socket.on('card_drawn', (card) => setDrawnCard(card));

        return () => {
            socket.off('room_created');
            socket.off('room_data');
            socket.off('celebration');
            socket.off('player_eliminated');
            socket.off('error_msg');
            socket.off('card_drawn');
        };
    }, []);

    const createRoom = () => { if (username) socket.emit('create_room', { username, roundLimit }); };
    const joinRoom = () => { if (username && roomId) { socket.emit('join_room', { roomId: roomId.toUpperCase(), username }); setIsJoined(true); } };

    if (!isJoined) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-[#064e3b]">
                <div className="bg-black/30 p-8 rounded-3xl backdrop-blur-xl border border-white/10 w-[350px] shadow-2xl">
                    <h1 className="text-white text-3xl font-black mb-6 text-center tracking-tighter italic">BLUFF MASTER</h1>
                    {error && <p className="text-red-400 text-xs mb-4 text-center">{error}</p>}
                    <div className="space-y-4">
                        <input className="w-full bg-white/5 border border-white/10 p-4 rounded-2xl text-white outline-none" placeholder="Display Name" onChange={e => setUsername(e.target.value)} />
                        <div className="pt-4 border-t border-white/10">
                            <p className="text-emerald-400 text-[10px] font-bold uppercase mb-2">Host</p>
                            <div className="flex gap-2">
                                <input type="number" className="w-20 bg-white/5 border border-white/10 p-3 rounded-xl text-white outline-none" value={roundLimit} onChange={e => setRoundLimit(e.target.value)} />
                                <button onClick={createRoom} className="flex-1 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-500 transition-all">Create Room</button>
                            </div>
                        </div>
                        <div className="pt-4 border-t border-white/10">
                            <p className="text-emerald-400 text-[10px] font-bold uppercase mb-2">Join</p>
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

    if (amIEliminated) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-black text-white text-center p-6">
                <h1 className="text-7xl font-black text-red-600 mb-4">ELIMINATED</h1>
                <p className="text-gray-400 text-lg mb-8">You exceeded the points limit for this round.</p>
                <button onClick={() => window.location.reload()} className="bg-emerald-500 px-10 py-3 rounded-full font-bold">Try Again</button>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#043d2e] p-4 md:p-6 flex flex-col items-center select-none overflow-x-hidden">
            {/* TOP INFO */}
            <div className="w-full max-w-5xl flex justify-between items-center text-emerald-400 mb-4">
                <div className="bg-black/20 p-3 md:p-4 rounded-xl border border-white/5">
                    <p className="text-[10px] uppercase font-bold opacity-60">Round {room?.currentRound} / {room?.roundLimit}</p>
                    <div className="text-2xl md:text-3xl text-white font-bold">
                        {room?.openJoker ? <span className={isRed(room.openJoker.suit) ? 'text-red-500' : 'text-white'}>{room.openJoker.rank}{room.openJoker.suit}</span> : '—'}
                    </div>
                </div>
                <div className="text-center hidden md:block">
                    <div className="bg-emerald-500/10 px-6 py-2 rounded-full border border-emerald-500/20">
                        <p className="text-xs font-bold text-white uppercase">{room?.status === 'PLAYING' ? (isMyTurn ? "Your Turn" : `${room.players[room.turn]?.username}'s Turn`) : "In Lobby"}</p>
                    </div>
                </div>
                <div className="text-right">
                    <p className="text-[10px] uppercase font-bold opacity-60">Room Code</p>
                    <p className="text-xl md:text-2xl text-white font-mono">{roomId}</p>
                </div>
            </div>

            {/* TABLE */}
            <div className="relative w-full max-w-5xl flex flex-col items-center justify-center">
                {/* Scoreboard */}
                <div className="absolute top-0 right-0 bg-black/40 backdrop-blur-md rounded-2xl border border-white/10 p-3 w-40 md:w-48 z-10">
                    <h3 className="text-[10px] font-black text-emerald-400 mb-2 border-b border-white/10 pb-1 uppercase text-center tracking-widest">Players</h3>
                    {room?.players.map(p => (
                        <div key={p.id} className={`flex justify-between items-center mb-1.5 last:mb-0 p-1 rounded ${p.eliminated ? 'opacity-30' : ''} ${room?.players[room?.turn]?.id === p.id ? 'bg-emerald-400/20' : ''}`}>
                            <span className={`text-[11px] truncate ${p.id === socket.id ? 'text-yellow-400 font-bold' : 'text-white/80'}`}>{p.username} {p.eliminated && "💀"}</span>
                            <span className="bg-black/30 px-1.5 py-0.5 rounded text-[10px] font-mono text-white">{p.totalScore}</span>
                        </div>
                    ))}
                </div>

                {/* Oval Table */}
                <div className="w-full max-w-2xl h-[250px] md:h-[300px] border-[8px] border-[#065f46] rounded-[150px] flex items-center justify-center gap-6 md:gap-12 bg-black/10 shadow-inner">
                    {room?.status === 'LOBBY' ? (
                        <div className="text-center">
                            {isHost ? (
                                <button onClick={() => socket.emit('start_game', roomId)} className="bg-emerald-500 text-white px-10 py-3 rounded-full font-black text-xl shadow-xl hover:bg-emerald-400 transition-all uppercase">Deal Cards</button>
                            ) : (
                                <p className="text-white/40 animate-pulse font-bold italic">Waiting for host...</p>
                            )}
                        </div>
                    ) : (
                        <>
                            <div onClick={() => isMyTurn && !drawnCard && socket.emit('draw_card', { roomId })} className={`w-20 h-32 md:w-24 md:h-36 bg-blue-900 rounded-xl border-4 border-white/10 flex items-center justify-center shadow-2xl transition-all ${isMyTurn && !drawnCard ? 'cursor-pointer hover:scale-105 ring-4 ring-emerald-400' : 'opacity-40 cursor-not-allowed'}`}>
                                <div className="w-10 h-14 border border-white/20 rounded-md" />
                            </div>
                            <div className="w-20 h-32 md:w-24 md:h-36 border-4 border-dashed border-white/10 rounded-xl flex items-center justify-center">
                                {drawnCard && <PlayingCard card={drawnCard} isRed={isRed(drawnCard.suit)} isSelected={true} label="NEW" />}
                            </div>
                        </>
                    )}
                </div>

                {/* HAND AREA */}
                <div className="mt-8 flex flex-col items-center gap-6">
                    {drawnCard && <p className="text-yellow-400 text-xs font-bold animate-bounce uppercase tracking-tighter">Choose a card to throw away</p>}
                    <div className="flex gap-3 md:gap-4">
                        {myHand.map((card, idx) => (
                            <PlayingCard
                                key={idx}
                                card={card}
                                isRed={isRed(card.suit)}
                                onClick={() => isMyTurn && drawnCard && socket.emit('replace_card', { roomId, cardToDiscardId: card.id, newCard: drawnCard })}
                            />
                        ))}
                    </div>
                    {room?.status === 'PLAYING' && !drawnCard && isMyTurn && (
                        <button onClick={() => socket.emit('declare_show', roomId)} className="bg-red-600 text-white px-12 py-3 rounded-full font-black uppercase tracking-widest shadow-2xl hover:bg-red-500 transition-all border-b-4 border-red-900">Show Cards</button>
                    )}
                </div>
            </div>
        </div>
    );
}