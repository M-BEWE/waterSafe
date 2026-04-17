/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { ShieldCheck, MessageSquare, BookOpen, UserCheck, Send, Star, ChevronRight, Heart, Edit3, LogIn } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, doc, updateDoc, increment, limit } from 'firebase/firestore';
import { db, signIn, signInAnonymous } from '../lib/firebase';
import { useAuth } from '../lib/AuthContext';
import { CommunityPost, UserFeedback } from '../types';

export default function CommunityPortal() {
  const { user, profile } = useAuth();
  const [activeTab, setActiveTab] = useState<'health' | 'feedback' | 'blog'>('blog');

  const AuthPlaceholder = ({ title, desc }: { title: string, desc: string }) => (
    <div className="py-12 flex flex-col items-center justify-center text-center space-y-6 max-w-sm mx-auto bg-surface-container-low rounded-[2.5rem] p-8 border-2 border-dashed border-outline-variant">
      <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
        <LogIn className="w-8 h-8" />
      </div>
      <div className="space-y-2">
        <h3 className="text-xl font-extrabold tracking-tight">{title}</h3>
        <p className="text-xs text-on-surface-variant font-medium leading-relaxed italic">{desc}</p>
      </div>
      <div className="w-full flex flex-col gap-3">
        <button 
          onClick={() => signIn()}
          className="w-full bg-primary text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-primary/20 active:scale-95 transition-all text-xs"
        >
          <LogIn className="w-4 h-4" />
          Sign in with Google
        </button>
        <button 
          onClick={() => signInAnonymous()}
          className="w-full bg-white dark:bg-surface-container border border-outline-variant text-on-surface py-3 rounded-xl font-bold flex items-center justify-center gap-2 active:scale-95 transition-all text-xs"
        >
          <UserCheck className="w-4 h-4" />
          Remain Anonymous
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-8 pb-32">
      <div className="bg-primary-container p-8 rounded-[2.5rem] text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10">
          <h2 className="text-3xl font-black italic mb-2">Community Portal</h2>
          <p className="opacity-80 font-medium">Connect, verify, and share with your community.</p>
        </div>
        <div className="absolute -right-8 -bottom-8 opacity-10">
          <BookOpen className="w-48 h-48" />
        </div>
      </div>

      {/* Portal Tabs */}
      <div className="flex bg-surface-container-low p-2 rounded-3xl gap-2 shadow-inner">
        {[
          { id: 'blog', label: 'Blog', icon: BookOpen },
          { id: 'health', label: 'Verify', icon: ShieldCheck },
          { id: 'feedback', label: 'Feedback', icon: MessageSquare },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl font-bold text-sm transition-all ${
              activeTab === tab.id ? 'bg-primary text-white shadow-lg' : 'text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            <span className="hidden md:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      <div className="mt-8">
        {activeTab === 'blog' && <BlogSection isHealthWorker={profile?.role === 'health_worker'} />}
        {activeTab === 'health' && (
          user ? <HealthVerification isVerified={profile?.verified} /> : <AuthPlaceholder title="Verification Required" desc="To apply for health worker status, you need to sign in or choose to remain anonymous." />
        )}
        {activeTab === 'feedback' && (
          user ? <FeedbackSection /> : <AuthPlaceholder title="Share your Thoughts" desc="Submit feedback to help us improve. Sign in to post your star rating." />
        )}
      </div>
    </div>
  );
}

function BlogSection({ isHealthWorker }: { isHealthWorker: boolean }) {
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [showPostingArea, setShowPostingArea] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const { user, profile } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CommunityPost));
      setPosts(docs);
    });
    return () => unsubscribe();
  }, []);

  const handleCreatePost = async () => {
    if (!title || !content || !user) return;
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'posts'), {
        authorId: user.uid,
        authorName: profile?.displayName || user.displayName || 'Anonymous',
        title,
        content,
        likes: 0,
        createdAt: serverTimestamp(),
      });
      setTitle('');
      setContent('');
      setShowPostingArea(false);
    } catch (error) {
      console.error("Error creating post", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLike = async (post: CommunityPost) => {
    const postRef = doc(db, 'posts', post.id);
    await updateDoc(postRef, {
      likes: increment(1)
    });

    // Notify author (if not self)
    if (user && post.authorId !== user.uid) {
      await addDoc(collection(db, 'notifications'), {
        userId: post.authorId,
        title: 'New Like!',
        message: `Someone liked your update: "${post.title}"`,
        type: 'info',
        read: false,
        createdAt: serverTimestamp(),
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between px-2">
        <h3 className="text-xl font-extrabold tracking-tight">Community Blog</h3>
        {isHealthWorker && (
          <button 
            onClick={() => setShowPostingArea(prev => !prev)}
            className="text-primary font-bold text-sm flex items-center gap-1"
          >
            <Edit3 className="w-4 h-4" />
            Post Update
          </button>
        )}
      </div>

      <AnimatePresence>
        {showPostingArea && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-surface-container-lowest p-6 rounded-[2rem] border border-primary/20 space-y-4 mb-6 shadow-lg shadow-primary/5">
              <input 
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="Post Title" 
                className="w-full bg-surface-container-low p-3 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-primary border-none"
              />
              <textarea 
                value={content}
                onChange={e => setContent(e.target.value)}
                placeholder="What is your update?" 
                className="w-full bg-surface-container-low p-4 rounded-2xl min-h-[120px] focus:outline-none focus:ring-2 focus:ring-primary border-none"
              />
              <div className="flex gap-2">
                <button 
                  onClick={handleCreatePost}
                  disabled={isSubmitting}
                  className="flex-1 bg-primary text-white py-3 rounded-xl font-bold active:scale-95 transition-all flex items-center justify-center gap-2"
                >
                  {isSubmitting ? 'Posting...' : 'Publish'}
                </button>
                <button 
                  onClick={() => setShowPostingArea(false)}
                  className="px-6 py-3 rounded-xl font-bold text-on-surface-variant hover:bg-surface-container transition-all"
                >
                  Cancel
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-4">
        {posts.map(post => (
          <motion.div 
            key={post.id} 
            whileHover={{ scale: 0.99 }}
            className="bg-surface-container-lowest p-6 rounded-[2rem] shadow-sm space-y-4 border border-outline-variant/30"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary-container/10 flex items-center justify-center text-primary">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-sm">{post.authorName}</p>
                <p className="text-[10px] text-outline font-bold tracking-widest uppercase">
                  {post.createdAt ? new Date((post.createdAt as any).seconds * 1000).toLocaleDateString() : 'Just now'}
                </p>
              </div>
            </div>
            <h4 className="text-lg font-extrabold leading-tight">{post.title}</h4>
            <p className="text-sm text-on-surface-variant leading-relaxed">{post.content}</p>
            <div className="flex items-center justify-between pt-2">
              <button 
                onClick={() => handleLike(post)}
                className="flex items-center gap-2 text-primary font-bold text-xs hover:scale-110 transition-transform"
              >
                <Heart className="w-4 h-4 fill-primary" />
                <span>{post.likes}</span>
              </button>
              <button className="text-primary font-bold text-xs flex items-center gap-1">
                Read More <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function HealthVerification({ isVerified }: { isVerified: boolean | undefined }) {
  const { user, refreshProfile } = useAuth();
  const [isVerifying, setIsVerifying] = useState(false);

  const startVerification = async () => {
    if (!user) return;
    setIsVerifying(true);
    try {
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        role: 'health_worker',
        verified: true
      });
      
      // Add notification
      await addDoc(collection(db, 'notifications'), {
        userId: user.uid,
        title: 'Status: Health Worker',
        message: 'Your verification is complete. You can now publish to the Community Blog.',
        type: 'success',
        read: false,
        createdAt: serverTimestamp(),
      });

      await refreshProfile();
      alert("Verification successful! You are now a Health Worker.");
    } catch (error) {
      console.error("Error verifying worker", error);
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-secondary-container/10 p-8 rounded-[2.5rem] border-2 border-dashed border-secondary/30 text-center space-y-4">
        <div className={`w-20 h-20 rounded-full flex items-center justify-center shadow-lg mx-auto transition-colors ${isVerified ? 'bg-secondary text-white' : 'bg-secondary-container text-secondary'}`}>
          <ShieldCheck className="w-10 h-10" />
        </div>
        <div className="space-y-2">
          <h3 className="text-xl font-extrabold">{isVerified ? 'You are Verified!' : 'Health worker?'}</h3>
          <p className="text-sm text-outline max-w-[240px] mx-auto">
            {isVerified ? 'Thank you for your service in keeping the community safe.' : 'Verify your status to provide official health advice and verify reports.'}
          </p>
        </div>
        {!isVerified && (
          <button 
            onClick={startVerification}
            disabled={isVerifying}
            className="bg-secondary text-white px-8 py-3 rounded-2xl font-bold text-sm shadow-lg shadow-secondary/20 active:scale-95 transition-transform"
          >
            {isVerifying ? 'Processing...' : 'Start Verification'}
          </button>
        )}
      </div>

      <div className="bg-surface-container-low p-6 rounded-[2rem] space-y-4">
        <h4 className="font-bold">Why verify?</h4>
        <ul className="space-y-3">
          {[
            'Official "Verified Guardian" badge',
            'Priority reporting for outbreaks',
            'Ability to post to Community Blog',
            'Direct line to Water Authority'
          ].map((item, i) => (
            <li key={i} className="flex items-center gap-3 text-sm font-medium text-on-surface-variant">
              <div className="w-5 h-5 bg-secondary/10 rounded-full flex items-center justify-center shrink-0">
                <ShieldCheck className="w-3 h-3 text-secondary" />
              </div>
              {item}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function FeedbackSection() {
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [recentFeedback, setRecentFeedback] = useState<UserFeedback[]>([]);
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'feedback'), orderBy('createdAt', 'desc'), limit(10));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as UserFeedback));
      setRecentFeedback(docs);
    });
    return () => unsubscribe();
  }, []);

  const handleSubmitFeedback = async () => {
    if (rating === 0 || !user) return;
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'feedback'), {
        userId: user.uid,
        rating,
        text: feedback,
        createdAt: serverTimestamp(),
      });
      setRating(0);
      setFeedback('');
    } catch (error) {
      console.error("Error submitting feedback", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="bg-white dark:bg-surface-container p-8 rounded-[2.5rem] shadow-sm space-y-6 border border-outline-variant/30">
        <div className="space-y-2">
          <h3 className="text-xl font-extrabold tracking-tight">How are we doing?</h3>
          <p className="text-sm text-on-surface-variant leading-relaxed">Your feedback helps us keep the community safe and improve our service.</p>
        </div>

        <div className="flex gap-2">
          {[1, 2, 3, 4, 5].map(star => (
            <button 
              key={star} 
              onClick={() => setRating(star)}
              className={`p-2 transition-transform active:scale-90 ${rating >= star ? 'text-yellow-400' : 'text-outline-variant'}`}
            >
              <Star className={`w-8 h-8 ${rating >= star ? 'fill-current' : ''}`} />
            </button>
          ))}
        </div>

        <div className="space-y-4">
          <textarea 
            value={feedback}
            onChange={e => setFeedback(e.target.value)}
            placeholder="Tell us what you think..." 
            className="w-full bg-surface-container-low rounded-2xl p-4 text-sm min-h-[120px] focus:outline-none focus:ring-2 focus:ring-primary border-none shadow-inner"
          />
          <button 
            onClick={handleSubmitFeedback}
            disabled={isSubmitting || rating === 0}
            className="w-full bg-primary text-white py-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 shadow-xl shadow-primary/20 active:scale-95 transition-transform disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            {isSubmitting ? 'Sending...' : 'Submit Feedback'}
          </button>
        </div>
      </div>

      <div className="space-y-4">
        <h4 className="text-lg font-extrabold px-2 tracking-tight">Recent Community Feedback</h4>
        <div className="space-y-3">
          {recentFeedback.map(item => (
            <motion.div 
              key={item.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-surface-container-low p-5 rounded-[1.5rem] border border-outline-variant/10 shadow-sm"
            >
              <div className="flex justify-between items-start mb-2">
                <div className="flex gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className={`w-3 h-3 ${i < item.rating ? 'text-yellow-400 fill-current' : 'text-outline-variant opacity-30'}`} />
                  ))}
                </div>
                <span className="text-[9px] font-black uppercase tracking-widest text-outline">
                  {item.createdAt ? new Date((item.createdAt as any).seconds * 1000).toLocaleDateString() : 'Just now'}
                </span>
              </div>
              <p className="text-xs text-on-surface-variant font-medium leading-relaxed italic">"{item.text || 'No comment provided'}"</p>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
