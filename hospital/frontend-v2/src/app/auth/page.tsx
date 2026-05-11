"use client";

import { useState } from 'react';
import { motion } from 'framer-motion';
import { HeartPulse, ArrowLeft, ShieldCheck, Mail, Lock, User } from 'lucide-react';
import axios from 'axios';

const API_URL = 'http://localhost:8000/api';

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ username: '', password: '', email: '' });
  const [msg, setMsg] = useState({ text: '', type: '' });
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');

  const handleAuth = async (e) => {
    e.preventDefault();
    const endpoint = isLogin ? '/user/login' : '/user/register';
    try {
      const resp = await axios.post(`${API_URL}${endpoint}`, formData);
      if (isLogin) {
        localStorage.setItem('userToken', resp.data.access_token);
        localStorage.setItem('userName', resp.data.user.username);
        setMsg({ text: 'Access granted. Synchronizing systems...', type: 'success' });
        setTimeout(() => window.location.href = '/', 1500);
      } else {
        setMsg({ text: 'Biometrics recorded. You may now proceed to login.', type: 'success' });
        setIsLogin(true);
      }
    } catch (err) {
      setMsg({ text: err.response?.data?.error || 'Authentication sequence failed.', type: 'error' });
    }
  };

  const handleForgot = async () => {
    try {
      const resp = await axios.post(`${API_URL}/user/forgot-password`, { email: forgotEmail });
      alert(resp.data.message);
      setShowForgot(false);
    } catch (err) {
      alert("System could not verify identity.");
    }
  };

  return (
    <main className="min-h-screen w-full relative flex items-center justify-center font-sans">
      <div className="antigravity-bg" />
      
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-md glass p-8 rounded-[32px] relative z-10 mx-4"
      >
        <div className="flex flex-col items-center mb-8">
          <motion.div 
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 4, repeat: Infinity }}
            className="bg-primary p-4 rounded-2xl shadow-xl shadow-primary/40 mb-4"
          >
            <HeartPulse className="text-white" size={32} />
          </motion.div>
          <h1 className="text-2xl font-bold text-neon">MedAssist Network</h1>
          <p className="text-gray-400 text-sm">Secure Portal Initialization</p>
        </div>

        <div className="flex glass rounded-xl mb-8 p-1">
          <button 
            onClick={() => setIsLogin(true)}
            className={`flex-1 py-3 rounded-lg text-sm font-semibold transition-all ${isLogin ? 'bg-primary text-white shadow-lg' : 'text-gray-400 hover:text-white'}`}
          >
            Login
          </button>
          <button 
            onClick={() => setIsLogin(false)}
            className={`flex-1 py-3 rounded-lg text-sm font-semibold transition-all ${!isLogin ? 'bg-primary text-white shadow-lg' : 'text-gray-400 hover:text-white'}`}
          >
            Register
          </button>
        </div>

        {msg.text && (
          <div className={`p-4 rounded-xl mb-6 text-sm ${msg.type === 'success' ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
            {msg.text}
          </div>
        )}

        <form onSubmit={handleAuth} className="space-y-5">
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Terminal ID</label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
              <input 
                type="text"
                placeholder="Enter Username"
                className="w-full glass bg-white/5 border-white/10 rounded-xl py-4 pl-12 pr-4 outline-none focus:border-primary/50 transition-all"
                onChange={(e) => setFormData({...formData, username: e.target.value})}
                required
              />
            </div>
          </div>

          {!isLogin && (
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Digital Mail</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                <input 
                  type="email"
                  placeholder="Enter Email Address"
                  className="w-full glass bg-white/5 border-white/10 rounded-xl py-4 pl-12 pr-4 outline-none focus:border-primary/50 transition-all"
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  required
                />
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-widest ml-1">Access Key</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
              <input 
                type="password"
                placeholder="Enter Password"
                className="w-full glass bg-white/5 border-white/10 rounded-xl py-4 pl-12 pr-4 outline-none focus:border-primary/50 transition-all"
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                required
              />
            </div>
            {isLogin && (
              <button 
                type="button"
                onClick={() => setShowForgot(true)}
                className="text-xs text-primary hover:text-secondary transition-colors float-right mt-2"
              >
                Restore Access?
              </button>
            )}
          </div>

          <button 
            type="submit"
            className="w-full bg-primary hover:bg-primary/80 text-white font-bold py-4 rounded-xl shadow-xl shadow-primary/30 transition-all mt-8 active:scale-[0.98]"
          >
            {isLogin ? 'INITIALIZE LOGIN' : 'ESTABLISH ACCOUNT'}
          </button>
        </form>

        <a href="/" className="flex items-center justify-center gap-2 text-gray-500 hover:text-white transition-colors mt-8 text-sm">
          <ArrowLeft size={16} /> Return to Network
        </a>
      </motion.div>

      {/* Forgot Password Modal */}
      {showForgot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="w-full max-w-sm glass p-8 rounded-3xl"
          >
            <h3 className="text-xl font-bold mb-2">Restore Access</h3>
            <p className="text-gray-400 text-sm mb-6">Confirm your digital mail to receive reset coordinates.</p>
            <input 
              type="email"
              placeholder="Email Address"
              className="w-full glass bg-white/5 border-white/10 rounded-xl py-4 px-4 outline-none focus:border-primary/50 mb-6"
              onChange={(e) => setForgotEmail(e.target.value)}
            />
            <div className="flex gap-3">
              <button onClick={handleForgot} className="flex-1 bg-primary py-3 rounded-xl font-bold text-sm">Send</button>
              <button onClick={() => setShowForgot(false)} className="flex-1 glass py-3 rounded-xl font-bold text-sm">Cancel</button>
            </div>
          </motion.div>
        </div>
      )}
    </main>
  );
}
