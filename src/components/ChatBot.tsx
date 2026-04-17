/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Bot, User, MapPin } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { chatWithGemini } from '../services/geminiService';
import { collection, query, limit, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';

export default function ChatBot() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<{ role: 'user' | 'model', parts: { text: string }[] }[]>([
    { role: 'model', parts: [{ text: "Hello! I'm your Water Safe AI assistant. How can I help you today? I have access to your current location and nearby reports to assist you better!" }] }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number, lng: number } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  useEffect(() => {
    if (isOpen && !userLocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        (err) => console.warn("Location access denied for chatbot", err)
      );
    }
  }, [isOpen, userLocation]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', parts: [{ text: userMessage }] }]);
    setIsLoading(true);

    try {
      // Fetch recent reports for context
      const q = query(collection(db, 'reports'), orderBy('createdAt', 'desc'), limit(10));
      const snapshot = await getDocs(q);
      const reports = snapshot.docs.map(doc => doc.data());

      const response = await chatWithGemini(userMessage, messages, {
        location: userLocation || undefined,
        recentReports: reports
      });
      
      setMessages(prev => [...prev, { role: 'model', parts: [{ text: response || "I'm having trouble connecting right now." }] }]);
    } catch (error) {
      console.error("Chat error:", error);
      setMessages(prev => [...prev, { role: 'model', parts: [{ text: "I encountered a problem accessing local data." }] }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-24 right-6 z-[60]">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            className="mb-4 w-80 md:w-96 bg-surface-container-lowest rounded-3xl shadow-2xl border border-outline-variant overflow-hidden flex flex-col h-[450px]"
          >
            {/* Header */}
            <div className="bg-primary p-4 flex justify-between items-center text-white relative">
              <div className="flex items-center gap-2">
                <Bot className="w-6 h-6" />
                <div>
                  <span className="font-bold block leading-none">Water Safe Assistant</span>
                  <div className="flex items-center gap-1 mt-1">
                    <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse" />
                    <span className="text-[10px] font-black uppercase tracking-widest opacity-70">AI Active</span>
                    {userLocation && (
                      <div className="flex items-center gap-0.5 ml-2 opacity-60">
                        <MapPin className="w-2 h-2" />
                        <span className="text-[8px] font-bold">Location Aware</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <button onClick={() => setIsOpen(false)} className="p-1 hover:bg-white/10 rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] p-3 rounded-2xl flex gap-2 ${m.role === 'user' ? 'bg-primary text-white rounded-br-none' : 'bg-surface-container text-on-surface rounded-bl-none'}`}>
                    {m.role === 'model' && <Bot className="w-4 h-4 shrink-0 transition-all" />}
                    <p className="text-sm">{m.parts[0].text}</p>
                    {m.role === 'user' && <User className="w-4 h-4 shrink-0 opacity-50" />}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-surface-container p-3 rounded-2xl rounded-bl-none flex gap-2 animate-pulse">
                    <Bot className="w-4 h-4" />
                    <div className="flex gap-1 items-center">
                      <div className="w-1 h-1 bg-outline rounded-full" />
                      <div className="w-1 h-1 bg-outline rounded-full" />
                      <div className="w-1 h-1 bg-outline rounded-full" />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <div className="p-4 bg-surface border-t border-outline-variant flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Ask how to report..."
                className="flex-1 bg-surface-container rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <button
                onClick={handleSend}
                disabled={isLoading}
                className="bg-primary text-white p-2 rounded-xl active:scale-95 transition-transform disabled:opacity-50"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(prev => !prev)}
        className="w-16 h-16 bg-primary text-white rounded-full shadow-xl flex items-center justify-center relative overflow-hidden group"
      >
        <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
        {isOpen ? <X className="w-8 h-8" /> : <MessageCircle className="w-8 h-8" />}
      </motion.button>
    </div>
  );
}
