/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { User, ShieldCheck, LogOut, ChevronRight, MessageSquareMore, Sun, Moon, Settings, MapPin, Edit, Save, Phone, Home, Check, RotateCcw, LogIn, Waves } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Theme, WaterReport } from '../types';
import { useAuth } from '../lib/AuthContext';
import { auth, db, signIn } from '../lib/firebase';
import { signOut } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { collection, query, where, orderBy, onSnapshot, doc, updateDoc } from 'firebase/firestore';

interface ProfileScreenProps {
  theme: Theme;
  onToggleTheme: () => void;
}

export default function ProfileScreen({ theme, onToggleTheme }: ProfileScreenProps) {
  const { user, profile, refreshProfile } = useAuth();
  const [reports, setReports] = useState<WaterReport[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(profile?.displayName || '');
  const [editPhone, setEditPhone] = useState(profile?.phoneNumber || '');
  const [editHomeArea, setEditHomeArea] = useState(profile?.homeArea || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);

  const handleSignOut = () => {
    signOut(auth);
  };

  const handleSignIn = async () => {
    setIsSigningIn(true);
    try {
      await signIn();
    } catch (e) {
      console.error(e);
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    setIsSaving(true);
    try {
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        displayName: editName,
        phoneNumber: editPhone,
        homeArea: editHomeArea,
      });
      await refreshProfile();
      setIsEditing(false);
    } catch (error) {
      console.error("Error updating profile", error);
      alert("Failed to update profile. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    if (isEditing && profile) {
      setEditName(profile.displayName || '');
      setEditPhone(profile.phoneNumber || '');
      setEditHomeArea(profile.homeArea || '');
    }
  }, [isEditing, profile]);

  useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'reports'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as WaterReport));
      setReports(docs);
    });
    return () => unsubscribe();
  }, [user]);

  return (
    <div className="space-y-10 pb-32">
      {/* Profile Hero Section */}
      {!user ? (
        <section className="relative overflow-hidden rounded-[2.5rem] bg-surface-container-low p-8 md:p-12 text-center border-2 border-dashed border-outline-variant shadow-sm">
          <div className="relative z-10 flex flex-col items-center">
            <div className="w-20 h-20 bg-primary/10 rounded-3xl flex items-center justify-center mb-6">
              <User className="text-primary w-10 h-10" />
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight mb-2">Guest Explorer</h2>
            <p className="text-on-surface-variant text-sm mb-8 max-w-[260px] mx-auto leading-relaxed">
              Explore safe zones and recent reports. Sign in to post updates and track your history.
            </p>
            <button 
              onClick={handleSignIn}
              disabled={isSigningIn}
              className="w-full max-w-[240px] bg-primary text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-3 shadow-xl shadow-primary/20 active:scale-95 transition-all text-sm disabled:opacity-50"
            >
              <LogIn className="w-4 h-4" />
              {isSigningIn ? 'Signing in...' : 'Sign in with Google'}
            </button>
          </div>
          <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-primary/5 rounded-full blur-3xl" />
        </section>
      ) : (
        <section className="relative overflow-hidden rounded-[2.5rem] bg-primary-container p-6 md:p-10 text-white shadow-xl">
        <div className="relative z-10">
          <div className="flex flex-col items-center text-center">
            <div className="w-28 h-28 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center border-4 border-white/30 mb-6 group overflow-hidden">
              {user?.photoURL ? (
                <img src={user.photoURL} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <User className="text-white w-14 h-14" fill="currentColor" />
              )}
            </div>
            
            {!isEditing ? (
              <>
                <h2 className="text-3xl font-black mb-1 italic tracking-tight">{profile?.displayName || user?.displayName || 'User'}</h2>
                <div className="flex flex-col gap-1 items-center">
                  <p className="text-primary-fixed opacity-90 font-bold tracking-wider text-sm">{user?.email}</p>
                  {profile?.phoneNumber && (
                    <div className="flex items-center gap-1.5 text-xs font-medium opacity-80">
                      <Phone className="w-3 h-3" />
                      <span>{profile.phoneNumber}</span>
                    </div>
                  )}
                  {profile?.homeArea && (
                    <div className="flex items-center gap-1.5 text-xs font-medium opacity-80">
                      <Home className="w-3 h-3" />
                      <span>{profile.homeArea}</span>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="w-full max-w-xs space-y-4 pt-2">
                <div className="space-y-1 text-left">
                  <label className="text-[10px] uppercase tracking-widest font-black opacity-60 ml-1">Display Name</label>
                  <input 
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    placeholder="Your Name"
                    className="w-full bg-white/10 border-2 border-white/20 rounded-2xl px-4 py-3 font-bold text-white placeholder:text-white/40 focus:outline-none focus:border-white/50 transition-all text-sm"
                  />
                </div>
                <div className="space-y-1 text-left">
                  <label className="text-[10px] uppercase tracking-widest font-black opacity-60 ml-1">Phone Number</label>
                  <input 
                    value={editPhone}
                    onChange={e => setEditPhone(e.target.value)}
                    placeholder="e.g. +260 97..."
                    className="w-full bg-white/10 border-2 border-white/20 rounded-2xl px-4 py-3 font-bold text-white placeholder:text-white/40 focus:outline-none focus:border-white/50 transition-all text-sm"
                  />
                </div>
                <div className="space-y-1 text-left">
                  <label className="text-[10px] uppercase tracking-widest font-black opacity-60 ml-1">Home Area</label>
                  <input 
                    value={editHomeArea}
                    onChange={e => setEditHomeArea(e.target.value)}
                    placeholder="e.g. Woodlands, Lusaka"
                    className="w-full bg-white/10 border-2 border-white/20 rounded-2xl px-4 py-3 font-bold text-white placeholder:text-white/40 focus:outline-none focus:border-white/50 transition-all text-sm"
                  />
                </div>
              </div>
            )}
            
            <div className={`mt-6 inline-flex items-center gap-2 px-6 py-2 rounded-full text-xs font-bold uppercase tracking-widest ${profile?.role === 'health_worker' ? 'bg-secondary text-white shadow-lg shadow-secondary/20' : 'bg-white/20 backdrop-blur-md'}`}>
              <ShieldCheck className={`w-4 h-4 ${profile?.role === 'health_worker' ? 'fill-white' : ''}`} />
              <span>{profile?.role === 'health_worker' ? (profile.verified ? 'Verified Health Guardian' : 'Health Worker (Pending)') : 'Community Member'}</span>
            </div>

            <div className="mt-8 flex gap-3">
              {!isEditing ? (
                <button 
                  onClick={() => setIsEditing(true)}
                  className="flex items-center gap-2 bg-white text-primary px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg active:scale-95 transition-all"
                >
                  <Edit className="w-4 h-4" />
                  Edit Profile
                </button>
              ) : (
                <>
                  <button 
                    onClick={handleSaveProfile}
                    disabled={isSaving}
                    className="flex items-center gap-2 bg-secondary text-white px-8 py-3 rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg active:scale-95 transition-all disabled:opacity-50"
                  >
                    {isSaving ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    Save Changes
                  </button>
                  <button 
                    onClick={() => setIsEditing(false)}
                    disabled={isSaving}
                    className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest active:scale-95 transition-all border border-white/20"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Cancel
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
        
        {/* Theme Toggle in Hero */}
        <button 
          onClick={onToggleTheme}
          className="absolute top-6 right-6 p-3 bg-white/10 hover:bg-white/20 rounded-2xl backdrop-blur-md transition-all active:scale-95 border border-white/10"
        >
          {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
        </button>

        {/* Decorative background element */}
        <div className="absolute -right-10 -bottom-10 w-56 h-56 bg-white/10 rounded-full blur-3xl animate-pulse" />
      </section>
      )}

      {/* Settings List */}
      <section className="space-y-4">
        <h3 className="text-xl font-extrabold px-2 tracking-tight">Account Settings</h3>
        <div className="bg-white dark:bg-surface-container rounded-[2rem] overflow-hidden shadow-sm border border-outline-variant/10">
          {[
            { label: 'Display Mode', value: theme === 'light' ? 'Light' : 'Dark', icon: theme === 'light' ? Sun : Moon, action: onToggleTheme },
            { label: 'Push Notifications', value: 'Enabled', icon: MessageSquareMore },
            { label: 'App Language', value: 'English', icon: Settings },
          ].map((item, i) => (
            <button 
              key={i}
              onClick={item.action}
              className="w-full flex items-center justify-between p-6 hover:bg-surface-container-low transition-colors border-b last:border-none border-outline-variant/10 group"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-surface-container-low flex items-center justify-center text-primary group-hover:bg-primary/10 transition-colors">
                  <item.icon className="w-5 h-5" />
                </div>
                <span className="font-bold text-sm">{item.label}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-outline font-bold">{item.value}</span>
                <ChevronRight className="w-4 h-4 text-outline-variant" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Reported Issues List */}
      <section className="space-y-4">
        <h3 className="text-xl font-extrabold px-2 tracking-tight">My Recent Reports</h3>
        <div className="space-y-3">
          {reports.length > 0 ? reports.map((report) => (
            <motion.div 
              key={report.id}
              whileHover={{ x: 4 }}
              className="bg-surface-container-low p-4 rounded-[2rem] flex items-center gap-4 cursor-pointer border border-outline-variant/10"
            >
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0 shadow-sm border border-primary/5">
                <MapPin className="text-primary w-8 h-8" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-start">
                  <h5 className="font-extrabold text-on-surface truncate pr-2 capitalize">{report.issueType} Alert</h5>
                  <span className={`text-[9px] font-black uppercase px-2 py-1 rounded-md ${
                    report.status === 'resolved' ? 'bg-secondary-container text-on-secondary-container' : 'bg-surface-container-highest text-outline'
                  }`}>{report.status}</span>
                </div>
                <p className="text-xs text-outline font-medium truncate mt-0.5">ID: #{report.id.slice(0, 8)}</p>
                <p className="text-[9px] text-outline mt-1 font-bold tracking-widest uppercase">
                  {report.createdAt ? new Date((report.createdAt as any).seconds * 1000).toLocaleString() : 'Just now'}
                </p>
              </div>
              <ChevronRight className="w-5 h-5 text-outline-variant" />
            </motion.div>
          )) : (
            <div className="bg-surface-container-low p-10 rounded-[2.5rem] text-center border-2 border-dashed border-outline-variant/20">
              <p className="text-outline font-bold italic">No reports found yet.</p>
            </div>
          )}
        </div>
      </section>

      {/* Danger Zone */}
      {user && (
        <section className="pt-4">
          <button 
            onClick={handleSignOut}
            className="w-full flex items-center justify-center gap-2 py-5 rounded-[2rem] bg-white dark:bg-surface-container border-2 border-error/10 text-error font-extrabold text-sm tracking-widest uppercase active:scale-[0.98] transition-all hover:bg-error/5"
          >
            <LogOut className="w-5 h-5" />
            Sign Out
          </button>
        </section>
      )}
    </div>
  );
}
