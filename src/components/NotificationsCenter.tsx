/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { Bell, X, Info, AlertTriangle, CheckCircle2, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, query, where, orderBy, onSnapshot, doc, updateDoc, deleteDoc, writeBatch } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../lib/AuthContext';
import { Notification } from '../types';

export default function NotificationsCenter() {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toMillis() || Date.now()
      })) as Notification[];
      
      setNotifications(msgs);
      setUnreadCount(msgs.filter(m => !m.read).length);
    });

    return () => unsubscribe();
  }, [user]);

  const markAsRead = async (id: string) => {
    try {
      await updateDoc(doc(db, 'notifications', id), { read: true });
    } catch (err) {
      console.error("Error marking as read", err);
    }
  };

  const markAllAsRead = async () => {
    if (!user || notifications.length === 0) return;
    const batch = writeBatch(db);
    notifications.forEach(notif => {
      if (!notif.read) {
        batch.update(doc(db, 'notifications', notif.id), { read: true });
      }
    });
    await batch.commit();
  };

  const deleteNotification = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'notifications', id));
    } catch (err) {
      console.error("Error deleting notification", err);
    }
  };

  const getIcon = (type: Notification['type']) => {
    switch (type) {
      case 'alert': return <AlertTriangle className="text-error w-5 h-5" />;
      case 'success': return <CheckCircle2 className="text-secondary w-5 h-5" />;
      default: return <Info className="text-primary w-5 h-5" />;
    }
  };

  return (
    <div className="relative">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="text-white/90 p-2 hover:bg-white/10 transition-colors rounded-full flex items-center justify-center relative"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-error text-white text-[10px] font-black rounded-full flex items-center justify-center border-2 border-primary">
            {unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <div 
              className="fixed inset-0 z-40 bg-black/5 backdrop-blur-[2px]" 
              onClick={() => setIsOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="absolute right-0 mt-3 w-[320px] max-h-[480px] bg-surface-container-highest shadow-2xl rounded-3xl z-50 overflow-hidden border border-outline-variant flex flex-col"
            >
              <div className="p-4 border-b border-outline-variant flex items-center justify-between bg-surface-container-highest/80 backdrop-blur-md sticky top-0">
                <h3 className="font-extrabold text-sm uppercase tracking-widest text-primary">Notifications</h3>
                <div className="flex gap-2">
                  {unreadCount > 0 && (
                    <button 
                      onClick={markAllAsRead}
                      className="text-[10px] font-bold text-secondary hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                  <button onClick={() => setIsOpen(false)}>
                    <X className="w-4 h-4 text-outline" />
                  </button>
                </div>
              </div>

              <div className="overflow-y-auto flex-1 custom-scrollbar">
                {notifications.length === 0 ? (
                  <div className="py-12 px-6 text-center space-y-3">
                    <div className="w-12 h-12 bg-surface-container rounded-full flex items-center justify-center mx-auto opacity-40">
                      <Bell className="w-6 h-6 text-outline" />
                    </div>
                    <p className="text-outline text-sm">No notifications yet</p>
                  </div>
                ) : (
                  <div className="divide-y divide-outline-variant">
                    {notifications.map((notif) => (
                      <div 
                        key={notif.id}
                        className={`p-4 transition-colors group relative ${notif.read ? 'opacity-70' : 'bg-primary/5'}`}
                        onClick={() => markAsRead(notif.id)}
                      >
                        <div className="flex gap-3">
                          <div className={`mt-0.5 w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                            notif.type === 'alert' ? 'bg-error/10' : 
                            notif.type === 'success' ? 'bg-secondary/10' : 
                            'bg-primary/10'
                          }`}>
                            {getIcon(notif.type)}
                          </div>
                          <div className="space-y-1 pr-6">
                            <h4 className={`text-sm font-bold leading-none ${notif.read ? 'text-on-surface' : 'text-primary'}`}>
                              {notif.title}
                            </h4>
                            <p className="text-xs text-on-surface-variant line-clamp-2">
                              {notif.message}
                            </p>
                            <span className="text-[10px] text-outline font-medium">
                              {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </div>
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteNotification(notif.id);
                          }}
                          className="absolute right-3 top-4 opacity-0 group-hover:opacity-100 transition-opacity p-1.5 hover:bg-error/10 rounded-lg text-error"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        {!notif.read && (
                          <div className="absolute left-2 top-4 w-1.5 h-1.5 bg-primary rounded-full" />
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
