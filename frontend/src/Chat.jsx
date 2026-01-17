import React, { useState, useEffect, useRef } from 'react';
import './Chat.css'; // <--- THIS IMPORT IS CRITICAL

const Chat = () => {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState("");
  const [username, setUsername] = useState("");
  const [room, setRoom] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  
  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isLoggedIn && room) {
      const url = `ws://127.0.0.1:8000/ws/chat/${room}/`;
      const socket = new WebSocket(url);
      socketRef.current = socket;

      socket.onopen = () => console.log("Connected");
      
      socket.onmessage = (event) => {
        const data = JSON.parse(event.data);
        setMessages((prev) => [...prev, data]);
      };

      return () => socket.close();
    }
  }, [isLoggedIn, room]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = () => {
    if (inputMessage.trim() === "") return;
    const payload = { message: inputMessage, username: username };
    socketRef.current.send(JSON.stringify(payload));
    setInputMessage("");
  };

  // --- LOGIN SCREEN ---
  if (!isLoggedIn) {
    return (
      <div className="login-container">
        <div className="login-card">
          <h2 className="login-title">Join Chat Room</h2>
          <input 
            className="form-input"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <input 
            className="form-input"
            placeholder="Room Name (e.g. general)"
            value={room}
            onChange={(e) => setRoom(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && username && room && setIsLoggedIn(true)}
          />
          <button 
            className="btn-primary"
            onClick={() => { if(username && room) setIsLoggedIn(true); }}
            disabled={!username || !room}
          >
            Start Chatting
          </button>
        </div>
      </div>
    );
  }

  // --- CHAT SCREEN ---
  return (
    <div className="chat-container">
      
      {/* HEADER */}
      <div className="chat-header">
        <div>
          <h2 className="room-title"># {room}</h2>
          <span style={{color: '#16a34a', fontSize: '0.8rem'}}>● Live</span>
        </div>
        <button className="btn-leave" onClick={() => window.location.reload()}>
          Leave
        </button>
      </div>

      {/* MESSAGES */}
      <div className="messages-area">
        {messages.map((msg, index) => {
            const isMe = msg.username === username;
            return (
                <div key={index} className={`message-group ${isMe ? 'me' : 'other'}`}>
                    {/* Show sender name if it's not me */}
                    {!isMe && <span className="sender-name">{msg.username}</span>}
                    
                    <div className="message-bubble">
                        {msg.message}
                        <span className="timestamp">{msg.time}</span>
                    </div>
                </div>
            );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* INPUT */}
      <div className="input-area">
        <div className="input-wrapper">
            <input 
                className="chat-input"
                placeholder="Type a message..."
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
            />
            <button className="btn-send" onClick={sendMessage}>
              ➤
            </button>
        </div>
      </div>

    </div>
  );
};

export default Chat;