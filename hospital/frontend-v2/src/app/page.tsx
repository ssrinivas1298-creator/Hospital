"use client";

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MessageSquare, 
  Calendar, 
  UserCircle, 
  Info, 
  Mic, 
  Send, 
  Trash2, 
  Volume2, 
  VolumeX, 
  Sun, 
  Moon, 
  ShieldCheck,
  Stethoscope,
  Clock,
  Navigation,
  CreditCard,
  Phone,
  HeartPulse,
  Users,
  Search,
  MoreVertical,
  Paperclip,
  Smile,
  Check,
  CheckCheck
} from 'lucide-react';
import axios from 'axios';
import ReactMarkdown from 'react-markdown';

const API_URL = 'http://localhost:8000/api';

export default function MedAssistApp() {
  const [messages, setMessages] = useState([
    { id: 1, text: "Hello! I'm MedAssist, your futuristic City Hospital AI. How can I navigate your health journey today?", sender: 'assistant' }
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isTtsEnabled, setIsTtsEnabled] = useState(false);
  const [activeTab, setActiveTab] = useState('Chat');
  const [sessionUser, setSessionUser] = useState(null);
  
  // Messaging States
  const [contacts, setContacts] = useState([]);
  const [activeContact, setActiveContact] = useState(null);
  const [directMessages, setDirectMessages] = useState([]);
  const [messageInput, setMessageInput] = useState("");
  const [searchContact, setSearchContact] = useState("");

  useEffect(() => {
    if (!isTtsEnabled) {
      window.speechSynthesis.cancel();
    }
  }, [isTtsEnabled]);
  
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const user = localStorage.getItem('userName');
    if (user) {
      setSessionUser(user);
    } else {
      const guestId = 'Guest_' + Math.floor(Math.random() * 1000);
      setSessionUser(guestId);
      localStorage.setItem('userName', guestId);
    }
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSend = async (text = input) => {
    if (!text.trim()) return;
    
    const userMsg = { id: Date.now(), text, sender: 'user' };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    const botMsgId = Date.now() + 1;
    setMessages(prev => [...prev, { id: botMsgId, text: "", sender: 'assistant' }]);

    try {
      const response = await fetch(`${API_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          session_id: sessionUser || 'guest',
          language: 'en'
        })
      });

      if (!response.body) return;
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulatedText = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        accumulatedText += chunk;
        
        setMessages(prev => prev.map(msg => 
          msg.id === botMsgId ? { ...msg, text: accumulatedText } : msg
        ));
      }
      
      if (isTtsEnabled && 'speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(accumulatedText);
        window.speechSynthesis.speak(utterance);
      }
    } catch (error) {
      setMessages(prev => prev.map(msg => 
        msg.id === botMsgId ? { ...msg, text: "Connectivity error. Ensure the Antigravity core is active." } : msg
      ));
    } finally {
      setIsTyping(false);
    }
  };

  const fetchContacts = async () => {
    try {
      const res = await axios.get(`${API_URL}/contacts`);
      setContacts(res.data);
      if (res.data.length > 0 && !activeContact) {
        setActiveContact(res.data[0]);
      }
    } catch (error) {
      console.error("Error fetching contacts", error);
    }
  };

  const fetchDirectMessages = async (contactId) => {
    if (!sessionUser || !contactId) return;
    try {
      const res = await axios.get(`${API_URL}/messages?sender=${sessionUser}&receiver=${contactId}`);
      setDirectMessages(res.data);
    } catch (error) {
      console.error("Error fetching direct messages", error);
    }
  };

  const sendDirectMessage = async () => {
    if (!messageInput.trim() || !activeContact || !sessionUser) return;
    
    const newMsg = {
      sender_id: sessionUser,
      receiver_id: activeContact.id,
      content: messageInput
    };

    try {
      await axios.post(`${API_URL}/messages`, newMsg);
      setMessageInput("");
      fetchDirectMessages(activeContact.id);
    } catch (error) {
      console.error("Error sending direct message", error);
    }
  };

  useEffect(() => {
    if (activeTab === 'Connect') {
      fetchContacts();
    }
  }, [activeTab]);

  useEffect(() => {
    if (activeContact && activeTab === 'Connect') {
      fetchDirectMessages(activeContact.id);
      const interval = setInterval(() => fetchDirectMessages(activeContact.id), 3000);
      return () => clearInterval(interval);
    }
  }, [activeContact, activeTab]);

  const clearChat = () => {
    setMessages([{ id: 1, text: "System cleared. New session initiated.", sender: 'assistant' }]);
  };

  const sidebarItems = [
    { name: 'Chat', icon: <MessageSquare size={20} /> },
    { name: 'Connect', icon: <Users size={20} /> },
    { name: 'Appointments', icon: <Calendar size={20} /> },
    { name: 'Doctors', icon: <Stethoscope size={20} /> },
    { name: 'Information', icon: <Info size={20} /> },
  ];

  return (
    <main className="flex h-screen w-full relative overflow-hidden font-sans">
      <div className="antigravity-bg" />

      {/* Sidebar */}
      <motion.nav 
        initial={{ x: -100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="w-64 glass m-4 rounded-2xl p-6 flex flex-col justify-between"
      >
        <div>
          <div className="flex items-center gap-3 mb-10">
            <div className="bg-primary p-2 rounded-lg shadow-lg shadow-primary/30">
              <HeartPulse className="text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-neon">MedAssist AI</h1>
          </div>

          <div className="space-y-4">
            {sidebarItems.map((item) => (
              <button
                key={item.name}
                onClick={() => {
                  setActiveTab(item.name);
                  if(item.name === 'Doctors') handleSend("List all doctors");
                  if(item.name === 'Information') handleSend("Show hospital visiting hours and info");
                  if(item.name === 'Appointments') handleSend("Show my appointment details");
                }}
                className={`w-full flex items-center gap-4 p-3 rounded-xl transition-all duration-300 ${
                  activeTab === item.name 
                    ? 'bg-primary/20 border border-primary/50 text-white shadow-lg shadow-primary/20' 
                    : 'hover:bg-white/5 text-gray-400'
                }`}
              >
                {item.icon}
                <span className="font-medium">{item.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <a href="/auth" className="w-full flex items-center gap-4 p-4 glass rounded-xl bg-primary/5 border border-primary/20 text-primary hover:bg-primary/10 transition-all group">
            <ShieldCheck size={20} className="group-hover:scale-110 transition-transform" />
            <div className="flex flex-col text-left">
              <span className="text-sm font-bold">Admin Portal</span>
              <span className="text-[10px] opacity-60">Manage Doctors & AI</span>
            </div>
          </a>
        </div>
      </motion.nav>

      {/* Main Content */}
      <div className="flex-1 flex flex-col m-4 ml-0 gap-4">
        {/* Header */}
        <header className="h-20 glass rounded-2xl px-8 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div>
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                MedAssist Active
              </h2>
              <p className="text-xs text-gray-400">Core: Antigravity Engine v2.0</p>
            </div>
            <div className="h-8 w-px bg-white/10 hidden md:block" />
            <div className="hidden md:flex items-center gap-4">
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-gray-500 uppercase">AI Model</span>
                <span className="text-xs font-medium">Llama-3.1 (Groq)</span>
              </div>
              <div className="flex flex-col border-l border-white/10 pl-4">
                <span className="text-[10px] font-bold text-gray-500 uppercase">Status</span>
                <span className="text-xs font-medium text-green-400">Optimized</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsTtsEnabled(!isTtsEnabled)}
              className="p-3 rounded-xl glass hover:bg-white/10 transition-all"
            >
              {isTtsEnabled ? <Volume2 size={18} className="text-secondary" /> : <VolumeX size={18} />}
            </button>
            <button 
              onClick={clearChat}
              className="p-3 rounded-xl glass hover:bg-red-500/20 transition-all text-red-400"
            >
              <Trash2 size={18} />
            </button>
          </div>
        </header>

        {/* Main Display Area */}
        <div className="flex-1 flex flex-col gap-4 overflow-hidden">
          {activeTab === 'Information' ? (
            <div className="flex-1 glass rounded-2xl p-8 overflow-y-auto custom-scrollbar">
              <h3 className="text-2xl font-bold mb-8 flex items-center gap-3">
                <Info className="text-primary" /> Hospital Information
              </h3>
              <div className="grid grid-cols-2 gap-6">
                <div className="glass p-6 rounded-2xl border-l-4 border-secondary">
                  <h4 className="font-bold text-lg mb-3 flex items-center gap-2">
                    <Clock size={20} className="text-secondary" /> Visiting Hours
                  </h4>
                  <p className="text-gray-300">Morning: 10:00 AM - 12:00 PM</p>
                  <p className="text-gray-300">Evening: 04:00 PM - 07:00 PM</p>
                  <p className="text-xs text-gray-500 mt-2">*Only one visitor allowed per patient.</p>
                </div>
                <div className="glass p-6 rounded-2xl border-l-4 border-primary">
                  <h4 className="font-bold text-lg mb-3 flex items-center gap-2">
                    <CreditCard size={20} className="text-primary" /> Billing Info
                  </h4>
                  <p className="text-gray-300">OPD: ₹500 | Specialist: ₹1000+</p>
                  <p className="text-gray-300">Payment: Card, UPI, Insurance</p>
                  <p className="text-xs text-gray-500 mt-2">*Online payment receipts are instant.</p>
                </div>
                <div className="glass p-6 rounded-2xl border-l-4 border-accent">
                  <h4 className="font-bold text-lg mb-3 flex items-center gap-2">
                    <Phone size={20} className="text-accent" /> Emergency
                  </h4>
                  <p className="text-gray-300">Helpline: +1-800-MED-AI</p>
                  <p className="text-gray-300">Ambulance: 911 / 102</p>
                </div>
                <div className="glass p-6 rounded-2xl border-l-4 border-green-500">
                  <h4 className="font-bold text-lg mb-3 flex items-center gap-2">
                    <ShieldCheck size={20} className="text-green-500" /> Insurance
                  </h4>
                  <p className="text-gray-300">All major providers accepted.</p>
                  <p className="text-gray-300">Cashless claim desk on 1st Floor.</p>
                </div>
              </div>
            </div>
          ) : activeTab === 'Connect' ? (
            <div className="flex-1 flex gap-4 overflow-hidden">
              {/* WhatsApp Style Contacts List */}
              <div className="w-80 glass rounded-2xl flex flex-col overflow-hidden">
                <div className="p-4 border-b border-white/10">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                    <input 
                      type="text" 
                      placeholder="Search contacts..." 
                      value={searchContact}
                      onChange={(e) => setSearchContact(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-2 pl-10 pr-4 text-sm focus:border-primary/50 outline-none transition-all"
                    />
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-1">
                  {contacts.filter(c => c.name.toLowerCase().includes(searchContact.toLowerCase())).map(contact => (
                    <button
                      key={contact.id}
                      onClick={() => setActiveContact(contact)}
                      className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${
                        activeContact?.id === contact.id ? 'bg-primary/20 border border-primary/30' : 'hover:bg-white/5'
                      }`}
                    >
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary/40 to-secondary/40 flex items-center justify-center font-bold text-white shadow-inner">
                        {contact.name[0]}
                      </div>
                      <div className="flex-1 text-left min-w-0">
                        <div className="flex justify-between items-center mb-0.5">
                          <span className="font-semibold text-sm truncate">{contact.name}</span>
                          <span className="text-[10px] text-gray-500">12:45 PM</span>
                        </div>
                        <p className="text-[11px] text-gray-400 truncate flex items-center gap-1">
                          {contact.type === 'Doctor' ? <Stethoscope size={10} className="text-primary/60" /> : <Info size={10} className="text-secondary/60" />}
                          {contact.department}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* WhatsApp Style Chat Area */}
              <div className="flex-1 glass rounded-2xl flex flex-col overflow-hidden">
                {activeContact ? (
                  <>
                    <div className="p-4 border-b border-white/10 flex items-center justify-between bg-white/5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/40 to-secondary/40 flex items-center justify-center font-bold text-white text-sm">
                          {activeContact.name[0]}
                        </div>
                        <div>
                          <h4 className="font-bold text-sm">{activeContact.name}</h4>
                          <div className="flex items-center gap-1">
                            <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                            <span className="text-[10px] text-gray-400">Online</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone size={18} className="text-gray-400 hover:text-primary cursor-pointer transition-colors p-1" />
                        <MoreVertical size={18} className="text-gray-400 hover:text-primary cursor-pointer transition-colors p-1" />
                      </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar bg-[url('https://w0.peakpx.com/wallpaper/818/148/HD-wallpaper-whatsapp-dark-patterns-thumbnail.jpg')] bg-repeat opacity-90">
                      {directMessages.length === 0 && (
                        <div className="flex flex-col items-center justify-center h-full text-center p-10">
                          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                            <MessageSquare className="text-primary" size={32} />
                          </div>
                          <h5 className="font-bold text-lg">No messages yet</h5>
                          <p className="text-sm text-gray-400 max-w-xs">Start a secure, encrypted conversation with {activeContact.name}.</p>
                        </div>
                      )}
                      {directMessages.map((msg) => (
                        <div key={msg.id} className={`flex ${msg.sender_id === sessionUser ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[70%] p-3 px-4 rounded-2xl relative shadow-md ${
                            msg.sender_id === sessionUser 
                              ? 'bg-[#005c4b] text-white rounded-tr-none' 
                              : 'bg-[#202c33] text-gray-100 rounded-tl-none border border-white/5'
                          }`}>
                            <p className="text-[14px] leading-relaxed">{msg.content}</p>
                            <div className="flex items-center justify-end gap-1 mt-1">
                              <span className="text-[10px] opacity-60">
                                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                              {msg.sender_id === sessionUser && (
                                <CheckCheck size={12} className={msg.is_read ? "text-blue-400" : "text-gray-400"} />
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                      <div ref={messagesEndRef} />
                    </div>

                    <div className="p-4 bg-white/5 flex items-center gap-3">
                      <button className="text-gray-400 hover:text-white transition-colors">
                        <Smile size={22} />
                      </button>
                      <button className="text-gray-400 hover:text-white transition-colors">
                        <Paperclip size={22} />
                      </button>
                      <div className="flex-1 bg-[#2a3942] rounded-xl px-4 py-2 border border-white/5">
                        <input 
                          type="text" 
                          placeholder="Type a message" 
                          value={messageInput}
                          onChange={(e) => setMessageInput(e.target.value)}
                          onKeyPress={(e) => e.key === 'Enter' && sendDirectMessage()}
                          className="w-full bg-transparent border-none outline-none text-sm text-white placeholder:text-gray-500"
                        />
                      </div>
                      <button 
                        onClick={sendDirectMessage}
                        className="bg-primary p-3 rounded-full hover:scale-105 active:scale-95 transition-all text-white shadow-lg"
                      >
                        <Send size={18} />
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-center p-10">
                    <div className="w-20 h-20 rounded-full bg-primary/5 flex items-center justify-center mb-6">
                      <Users className="text-primary/40" size={40} />
                    </div>
                    <h4 className="text-xl font-bold mb-2">Connect with MedAssist Professionals</h4>
                    <p className="text-gray-400 max-w-sm">Select a contact from the left to start a secure messaging session.</p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex-1 glass rounded-2xl p-6 overflow-y-auto space-y-6 custom-scrollbar">
              <AnimatePresence initial={false}>
                {messages.map((msg) => (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className={`max-w-[70%] p-4 rounded-2xl relative ${
                      msg.sender === 'user' 
                        ? 'bg-primary/80 text-white rounded-br-none shadow-lg shadow-primary/20' 
                        : 'glass rounded-bl-none'
                    }`}>
                      <div className="text-[15px] leading-relaxed markdown-content">
                        <ReactMarkdown>{msg.text}</ReactMarkdown>
                      </div>
                      <span className="text-[10px] opacity-40 mt-2 block">
                        {new Date(msg.id).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              {isTyping && (
                <div className="flex justify-start">
                  <div className="glass p-4 rounded-2xl rounded-bl-none">
                    <div className="typing-dots">
                      <span></span><span></span><span></span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Suggestions / Floating Cards - Only show on Chat tab */}
        {activeTab === 'Chat' && (
          <div className="grid grid-cols-6 gap-4 h-32">
            <motion.button 
              whileHover={{ y: -5 }}
              onClick={() => handleSend("Book an appointment")}
              className="glass rounded-2xl p-4 flex flex-col items-center justify-center gap-2 hover:border-secondary/50 group transition-all"
            >
              <Calendar className="text-secondary group-hover:scale-110 transition-transform" size={24} />
              <span className="text-[10px] font-bold uppercase tracking-wider">Book</span>
            </motion.button>
            
            <motion.button 
              whileHover={{ y: -5 }}
              onClick={() => handleSend("Reschedule my appointment")}
              className="glass rounded-2xl p-4 flex flex-col items-center justify-center gap-2 hover:border-primary/50 group transition-all"
            >
              <Clock className="text-primary group-hover:scale-110 transition-transform" size={24} />
              <span className="text-[10px] font-bold uppercase tracking-wider">Reschedule</span>
            </motion.button>

            <motion.button 
              whileHover={{ y: -5 }}
              onClick={() => handleSend("Cancel my appointment")}
              className="glass rounded-2xl p-4 flex flex-col items-center justify-center gap-2 hover:border-red-400/50 group transition-all"
            >
              <Trash2 className="text-red-400 group-hover:scale-110 transition-transform" size={24} />
              <span className="text-[10px] font-bold uppercase tracking-wider">Cancel</span>
            </motion.button>

            <motion.button 
              whileHover={{ y: -5 }}
              onClick={() => handleSend("Help me find the right doctor for my symptoms")}
              className="glass rounded-2xl p-4 flex flex-col items-center justify-center gap-2 hover:border-accent/50 group transition-all"
            >
              <Navigation className="text-accent group-hover:scale-110 transition-transform" size={24} />
              <span className="text-[10px] font-bold uppercase tracking-wider">Map</span>
            </motion.button>

            <motion.button 
              whileHover={{ y: -5 }}
              onClick={() => handleSend("Tell me about billing, payments, and insurance")}
              className="glass rounded-2xl p-4 flex flex-col items-center justify-center gap-2 hover:border-blue-400/50 group transition-all"
            >
              <CreditCard className="text-blue-400 group-hover:scale-110 transition-transform" size={24} />
              <span className="text-[10px] font-bold uppercase tracking-wider">Billing</span>
            </motion.button>

            <motion.button 
              whileHover={{ y: -5 }}
              onClick={() => handleSend("Emergency contact")}
              className="glass rounded-2xl p-4 flex flex-col items-center justify-center gap-2 border-red-600/20 hover:border-red-600/50 group transition-all"
            >
              <Phone className="text-red-600 group-hover:scale-110 transition-transform" size={24} />
              <span className="text-[10px] font-bold uppercase tracking-wider">Emergency</span>
            </motion.button>
          </div>
        )}

        {/* Input Area - Only show on Chat tab */}
        {activeTab === 'Chat' && (
          <div className="h-24 glass rounded-2xl p-4 flex items-center gap-4 relative">
            <button className="p-3 rounded-xl hover:bg-white/5 transition-colors text-gray-400">
              <Mic size={22} />
            </button>
            <input 
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Query the MedAssist network..."
              className="flex-1 bg-transparent border-none outline-none text-[15px] placeholder:text-gray-600"
            />
            <button 
              onClick={() => handleSend()}
              className="bg-primary p-4 rounded-xl shadow-lg shadow-primary/30 hover:scale-105 active:scale-95 transition-all"
            >
              <Send size={20} className="text-white" />
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
