import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import chatService from '../services/chat.service';
import io from 'socket.io-client';
import { Send, User, Search, MessageSquare, Paperclip, Smile, X, Download } from 'lucide-react';
import EmojiPicker from 'emoji-picker-react';
import api from '../services/api';

const ENDPOINT = 'http://localhost:5000'; // Adjust if backend port differs

const Chat = () => {
    const { user } = useAuth();
    const [users, setUsers] = useState([]);
    const [selectedUser, setSelectedUser] = useState(null);
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [socket, setSocket] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const messagesEndRef = useRef(null);
    const [unreadCounts, setUnreadCounts] = useState({});

    // Advanced Features State
    const [onlineUsers, setOnlineUsers] = useState(new Set());
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);
    const fileInputRef = useRef(null);

    useEffect(() => {
        const newSocket = io(ENDPOINT);
        setSocket(newSocket);

        newSocket.emit('join_chat', user.id);

        return () => newSocket.disconnect();
    }, [user]);

    useEffect(() => {
        if (socket) {
            socket.on('receive_message', (message) => {
                if (
                    (selectedUser && message.senderId === selectedUser.id) ||
                    (selectedUser && message.senderId === user.id && message.receiverId === selectedUser.id)
                ) {
                    setMessages((prev) => [...prev, message]);
                    // Mark as read in backend if it's an incoming message from the selected user
                    if (message.senderId === selectedUser.id) {
                        socket.emit('mark_messages_read', {
                            senderId: message.senderId,
                            receiverId: user.id,
                        });
                    }
                } else {
                    // Increment unread count if message is from someone else
                    setUnreadCounts((prev) => ({
                        ...prev,
                        [message.senderId]: (prev[message.senderId] || 0) + 1,
                    }));
                }
            });

            // Online Status Listeners
            socket.on('user_online', (userId) => {
                setOnlineUsers((prev) => new Set(prev).add(userId));
            });

            socket.on('user_offline', (userId) => {
                setOnlineUsers((prev) => {
                    const newSet = new Set(prev);
                    newSet.delete(userId);
                    return newSet;
                });
            });

            socket.on('get_online_users', (users) => {
                setOnlineUsers(new Set(users));
            });
        }
    }, [socket, selectedUser, user]);

    // Fetch unread counts on mount
    useEffect(() => {
        const fetchUnread = async () => {
            try {
                const counts = await chatService.getUnreadCounts();
                setUnreadCounts(counts);
            } catch (error) {
                console.error('Error fetching unread counts:', error);
            }
        };
        fetchUnread();
    }, []);

    useEffect(() => {
        const fetchUsers = async () => {
            try {
                const data = await chatService.getChatUsers();
                setUsers(data);
            } catch (error) {
                console.error('Error fetching users:', error);
            }
        };
        fetchUsers();
    }, [user]);

    useEffect(() => {
        const fetchMessages = async () => {
            if (selectedUser) {
                try {
                    const data = await chatService.getMessages(selectedUser.id);
                    setMessages(data);
                    // Clear unread count locally
                    setUnreadCounts((prev) => {
                        const newCounts = { ...prev };
                        delete newCounts[selectedUser.id];
                        return newCounts;
                    });
                } catch (error) {
                    console.error('Error fetching messages:', error);
                }
            }
        };
        fetchMessages();
    }, [selectedUser]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSendMessage = async (e) => {
        e.preventDefault();
        if ((!newMessage.trim() && !selectedFile) || !selectedUser || !socket) return;

        let attachmentUrl = null;
        let attachmentType = null;

        if (selectedFile) {
            const formData = new FormData();
            formData.append('file', selectedFile);
            try {
                const response = await api.post('/messages/upload', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
                attachmentUrl = response.data.url;
                attachmentType = response.data.type;
            } catch (error) {
                console.error('Error uploading file:', error);
                alert('Failed to upload file');
                return;
            }
        }

        const messageData = {
            senderId: user.id,
            receiverId: selectedUser.id,
            content: newMessage,
            attachmentUrl,
            attachmentType
        };

        socket.emit('send_message', messageData);
        setNewMessage('');
        setSelectedFile(null);
        setShowEmojiPicker(false);
    };

    const handleEmojiClick = (emojiObject) => {
        setNewMessage((prev) => prev + emojiObject.emoji);
    };

    const handleFileSelect = (e) => {
        if (e.target.files && e.target.files[0]) {
            setSelectedFile(e.target.files[0]);
        }
    };

    const filteredUsers = users.filter(u =>
        u.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="flex h-[calc(100vh-8rem)] bg-white rounded-lg shadow-lg overflow-hidden">
            {/* Users List (Sidebar) */}
            <div className="w-1/3 border-r border-gray-200 flex flex-col">
                <div className="p-4 border-b border-gray-200 bg-gray-50">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                        <input
                            type="text"
                            placeholder="Search users..."
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto">
                    {filteredUsers.map((u) => (
                        <div
                            key={u.id}
                            onClick={() => setSelectedUser(u)}
                            className={`flex items-center p-4 cursor-pointer hover:bg-gray-50 transition-colors ${selectedUser?.id === u.id ? 'bg-indigo-50 border-l-4 border-indigo-600' : ''
                                }`}
                        >
                            <div className="relative w-10 h-10 mr-3">
                                <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
                                    {u.name.charAt(0).toUpperCase()}
                                </div>
                                {/* Online Status Indicator */}
                                <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${onlineUsers.has(u.id) ? 'bg-green-500' : 'bg-gray-400'
                                    }`}></div>
                            </div>
                            <div className="flex-1">
                                <div className="flex justify-between items-center">
                                    <h3 className={`font-semibold text-gray-800 ${unreadCounts[u.id] ? 'font-bold' : ''}`}>{u.name}</h3>
                                    {unreadCounts[u.id] > 0 && (
                                        <span className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                                            {unreadCounts[u.id]}
                                        </span>
                                    )}
                                </div>
                                <p className={`text-xs ${unreadCounts[u.id] ? 'text-gray-800 font-medium' : 'text-gray-500'}`}>{u.subtitle || u.role}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Chat Area */}
            <div className="flex-1 flex flex-col bg-gray-50">
                {selectedUser ? (
                    <>
                        {/* Chat Header */}
                        <div className="p-4 border-b border-gray-200 bg-white flex items-center shadow-sm">
                            <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold mr-3">
                                {selectedUser.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                                <h3 className="font-bold text-gray-800">{selectedUser.name}</h3>
                                <p className={`text-xs flex items-center ${onlineUsers.has(selectedUser.id) ? 'text-green-500' : 'text-gray-500'}`}>
                                    <span className={`w-2 h-2 rounded-full mr-1 ${onlineUsers.has(selectedUser.id) ? 'bg-green-500' : 'bg-gray-400'}`}></span>
                                    {onlineUsers.has(selectedUser.id) ? 'Online' : 'Offline'}
                                </p>
                            </div>
                        </div>

                        {/* Messages */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                            {messages.map((msg, index) => {
                                const isMe = msg.senderId === user.id;
                                return (
                                    <div
                                        key={index}
                                        className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                                    >
                                        <div
                                            className={`max-w-[70%] rounded-2xl px-4 py-2 shadow-sm ${isMe
                                                ? 'bg-indigo-600 text-white rounded-br-none'
                                                : 'bg-white text-gray-800 rounded-bl-none border border-gray-100'
                                                }`}
                                        >
                                            {msg.attachmentUrl && (
                                                <div className="mb-2">
                                                    {msg.attachmentType === 'IMAGE' ? (
                                                        <img src={msg.attachmentUrl} alt="Attachment" className="max-w-full rounded-lg max-h-60 object-cover" />
                                                    ) : (
                                                        <a href={msg.attachmentUrl} target="_blank" rel="noopener noreferrer" className="flex items-center p-2 bg-gray-100 rounded text-indigo-600 hover:bg-gray-200">
                                                            <Download className="w-4 h-4 mr-2" />
                                                            Download File
                                                        </a>
                                                    )}
                                                </div>
                                            )}
                                            {msg.content && <p className="text-sm">{msg.content}</p>}
                                            <p className={`text-[10px] mt-1 text-right ${isMe ? 'text-indigo-200' : 'text-gray-400'}`}>
                                                {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </p>
                                        </div>
                                    </div>
                                );
                            })}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Input Area */}
                        <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-gray-200 relative">
                            {/* Emoji Picker */}
                            {showEmojiPicker && (
                                <div className="absolute bottom-20 left-4 z-10">
                                    <EmojiPicker onEmojiClick={handleEmojiClick} />
                                </div>
                            )}

                            {/* Selected File Preview */}
                            {selectedFile && (
                                <div className="absolute bottom-20 left-16 bg-gray-100 p-2 rounded-lg flex items-center shadow-md">
                                    <span className="text-xs text-gray-600 truncate max-w-[150px]">{selectedFile.name}</span>
                                    <button type="button" onClick={() => setSelectedFile(null)} className="ml-2 text-red-500">
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                            )}

                            <div className="flex items-center space-x-2">
                                <button
                                    type="button"
                                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                                    className="p-2 text-gray-500 hover:text-indigo-600 transition-colors"
                                >
                                    <Smile className="w-6 h-6" />
                                </button>

                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    className="hidden"
                                    onChange={handleFileSelect}
                                />
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className={`p-2 transition-colors ${selectedFile ? 'text-indigo-600' : 'text-gray-500 hover:text-indigo-600'}`}
                                >
                                    <Paperclip className="w-6 h-6" />
                                </button>

                                <input
                                    type="text"
                                    value={newMessage}
                                    onChange={(e) => setNewMessage(e.target.value)}
                                    placeholder="Type a message..."
                                    className="flex-1 border border-gray-300 rounded-full px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                />
                                <button
                                    type="submit"
                                    disabled={!newMessage.trim() && !selectedFile}
                                    className="bg-indigo-600 text-white p-2 rounded-full hover:bg-indigo-700 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                >
                                    <Send className="w-5 h-5" />
                                </button>
                            </div>
                        </form>
                    </>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
                        <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                            <MessageSquare className="w-12 h-12 text-gray-300" />
                        </div>
                        <p className="text-lg font-medium">Select a user to start chatting</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Chat;
