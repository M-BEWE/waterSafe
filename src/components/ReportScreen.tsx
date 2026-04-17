/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, ChangeEvent, useRef, useEffect } from 'react';
import { MapPin, Wind, Palette, PlusCircle, Camera, Send, X, AlertTriangle, MoreHorizontal, CheckCircle2, Video, LogIn, User, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, signIn, signInAnonymous } from '../lib/firebase';
import { useAuth } from '../lib/AuthContext';
import { WaterReport } from '../types';

interface ReportScreenProps {
  onComplete: () => void;
}

export default function ReportScreen({ onComplete }: ReportScreenProps) {
  const { user, profile } = useAuth();
  const [selectedIssue, setSelectedIssue] = useState<WaterReport['issueType'] | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [showLiveCamera, setShowLiveCamera] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isAuthProcessing, setIsAuthProcessing] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

  useEffect(() => {
    if (showLiveCamera && stream && videoRef.current) {
      videoRef.current.srcObject = stream;
    }
  }, [showLiveCamera, stream]);

  const handleManualSignIn = async () => {
    setIsAuthProcessing(true);
    try {
      await signIn();
    } finally {
      setIsAuthProcessing(false);
    }
  };

  const handleAnonymousSignIn = async () => {
    setIsAuthProcessing(true);
    try {
      await signInAnonymous();
    } finally {
      setIsAuthProcessing(false);
    }
  };

  const startCamera = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      setStream(s);
      setShowLiveCamera(true);
    } catch (err) {
      console.error("Camera access denied", err);
      alert("Could not access camera. Please check permissions and ensure you're on HTTPS.");
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setShowLiveCamera(false);
  };

  const captureLive = () => {
    if (videoRef.current && canvasRef.current) {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0);
        setPhoto(canvas.toDataURL('image/jpeg'));
        stopCamera();
      }
    }
  };

  const fetchLocation = () => {
    if (navigator.geolocation) {
      setIsLocating(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setIsLocating(false);
        },
        (err) => {
          console.error("Error getting location", err);
          setIsLocating(false);
          alert("Could not determine location. Please ensure location services are enabled.");
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    } else {
      alert("Geolocation is not supported by this browser.");
    }
  };

  const handleCapture = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhoto(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async () => {
    if (!selectedIssue || !user) return;
    setIsSubmitting(true);
    
    try {
      await addDoc(collection(db, 'reports'), {
        userId: user.uid,
        userName: profile?.displayName || user.displayName || 'Anonymous',
        issueType: selectedIssue,
        status: 'pending',
        location: location || { lat: -15.42, lng: 28.24 }, // Default to Lusaka if not found
        evidence: photo, // Store as base64 for prototype
        createdAt: serverTimestamp(),
      });

      // Add notification for the user
      await addDoc(collection(db, 'notifications'), {
        userId: user.uid,
        title: 'Report Received',
        message: `Your ${selectedIssue} report has been successfully submitted and is under review.`,
        type: 'info',
        read: false,
        createdAt: serverTimestamp(),
      });
      
      setIsSubmitting(false);
      setIsSuccess(true);
      setTimeout(() => {
        onComplete();
      }, 2000);
    } catch (error) {
      console.error("Error submitting report", error);
      setIsSubmitting(false);
      alert("Failed to submit report. Please try again.");
    }
  };

  if (isSuccess) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center space-y-6">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="w-32 h-32 bg-secondary/10 rounded-full flex items-center justify-center text-secondary"
        >
          <CheckCircle2 className="w-16 h-16" />
        </motion.div>
        <div className="space-y-2">
          <h2 className="text-3xl font-extrabold tracking-tight">Report Submitted!</h2>
          <p className="text-on-surface-variant max-w-[280px]">Your report has been sent to the authorities. Thank you for keeping us safe.</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="py-12 flex flex-col items-center justify-center text-center space-y-8 max-w-sm mx-auto">
        <div className="w-20 h-20 bg-primary/10 rounded-[2rem] flex items-center justify-center text-primary">
          <ShieldCheck className="w-10 h-10" />
        </div>
        <div className="space-y-3">
          <h2 className="text-3xl font-black tracking-tight">One More Step</h2>
          <p className="text-on-surface-variant font-medium leading-relaxed">To submit a report, choose how you would like to participate.</p>
        </div>
        
        <div className="w-full space-y-4">
          <button 
            onClick={handleManualSignIn}
            disabled={isAuthProcessing}
            className="w-full bg-primary text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-3 shadow-xl shadow-primary/20 active:scale-95 transition-all text-sm disabled:opacity-50"
          >
            <LogIn className="w-4 h-4" />
            Sign in with Google
          </button>
          
          <button 
            onClick={handleAnonymousSignIn}
            disabled={isAuthProcessing}
            className="w-full bg-surface-container-highest border-2 border-outline-variant text-on-surface py-4 rounded-2xl font-bold flex items-center justify-center gap-3 active:scale-95 transition-all text-sm disabled:opacity-50"
          >
            <User className="w-4 h-4 shadow-sm" />
            Remain Anonymous
          </button>
        </div>
        
        <p className="text-[10px] text-outline font-bold uppercase tracking-[0.2em]">Your privacy is our priority</p>
      </div>
    );
  }

  return (
    <div className="space-y-10 pb-32 pt-4">
      {/* Step 1: Location */}
      <section className="space-y-6">
        <div className="space-y-1">
          <span className="text-primary font-bold tracking-[0.2em] text-[10px] uppercase">Step 1</span>
          <h2 className="text-3xl font-extrabold tracking-tight">Where is the issue?</h2>
        </div>
        <div className="relative rounded-[2.5rem] overflow-hidden bg-surface-container-low shadow-sm aspect-[16/9] group">
          <img 
            alt="Map Preview" 
            className="w-full h-full object-cover grayscale-[0.2] contrast-[0.9]" 
            src="https://picsum.photos/seed/report-map/800/450" 
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="bg-primary-container p-3 rounded-full shadow-lg border-4 border-white">
              <MapPin className="text-white w-6 h-6 fill-white" />
            </div>
          </div>
          <div className="absolute bottom-4 left-4 right-4">
            <button 
              onClick={(e) => {
                e.preventDefault();
                fetchLocation();
              }}
              disabled={isLocating}
              className={`w-full bg-white/95 dark:bg-surface-container shadow-lg backdrop-blur-md font-bold py-4 px-4 rounded-2xl flex items-center justify-center gap-2 active:scale-95 transition-all text-sm ${
                location ? 'text-secondary border-2 border-secondary/20' : 'text-primary'
              } ${isLocating ? 'opacity-80 animate-pulse' : ''}`}
            >
              {isLocating ? (
                <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              ) : location ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <PlusCircle className="w-4 h-4" />
              )}
              <span>
                {isLocating ? 'Locating...' : location ? `Location Fixed (${location.lat.toFixed(4)}, ${location.lng.toFixed(4)})` : 'Use Current Location'}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Step 2: Issue Type */}
      <section className="space-y-6">
        <div className="space-y-1">
          <span className="text-primary font-bold tracking-[0.2em] text-[10px] uppercase">Step 2</span>
          <h2 className="text-3xl font-extrabold tracking-tight">What is the issue?</h2>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {[
            { id: 'smell', label: 'Smell', icon: Wind },
            { id: 'color', label: 'Color', icon: Palette },
            { id: 'illness', label: 'Illness Nearby', icon: AlertTriangle },
            { id: 'other', label: 'Other', icon: MoreHorizontal },
          ].map((item) => {
            const Icon = item.icon;
            const isSelected = selectedIssue === item.id;
            return (
              <button 
                key={item.id}
                onClick={() => setSelectedIssue(item.id)}
                className={`flex flex-col items-center justify-center p-8 border-2 transition-all group shadow-sm rounded-[2rem] ${
                  isSelected ? 'bg-primary/5 border-primary' : 'bg-white dark:bg-surface-container border-transparent hover:border-outline-variant'
                }`}
              >
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 transition-colors ${
                  isSelected ? 'bg-primary text-white' : 'bg-surface-container group-hover:bg-primary/10 group-hover:text-primary'
                }`}>
                  <Icon className="w-8 h-8" />
                </div>
                <span className={`font-bold text-lg ${isSelected ? 'text-primary' : ''}`}>{item.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Step 3: Add Photo */}
      <section className="space-y-6">
        <div className="space-y-1">
          <span className="text-primary font-bold tracking-[0.2em] text-[10px] uppercase">Step 3</span>
          <h2 className="text-3xl font-extrabold tracking-tight">Add Photo <span className="font-normal text-outline text-xl">(Optional)</span></h2>
        </div>
        
        <div className="relative">
          {photo ? (
            <div className="relative w-full aspect-video rounded-[2.5rem] overflow-hidden shadow-lg border-4 border-white group">
              <img src={photo} alt="Preview" className="w-full h-full object-cover" />
              <button 
                onClick={(e) => {
                  e.preventDefault();
                  setPhoto(null);
                }}
                className="absolute top-4 right-4 bg-error/90 text-white p-3 rounded-2xl shadow-lg backdrop-blur-md active:scale-95 transition-transform"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="absolute inset-x-0 bottom-0 bg-secondary px-4 py-2 flex items-center justify-center gap-2">
                <CheckCircle2 className="text-white w-4 h-4" />
                <span className="text-white text-[10px] font-black uppercase tracking-widest">Evidence Attached</span>
              </div>
            </div>
          ) : showLiveCamera ? (
            <div className="relative w-full aspect-video rounded-[2.5rem] overflow-hidden shadow-lg bg-black border-4 border-surface-container">
              <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/60 pointer-events-none" />
              
              <div className="absolute bottom-6 left-0 right-0 flex justify-center items-center gap-6 px-4">
                <button 
                  onClick={stopCamera}
                  className="w-14 h-14 bg-white/20 hover:bg-white/30 text-white rounded-full flex items-center justify-center backdrop-blur-md transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
                <button 
                  onClick={captureLive}
                  className="w-20 h-20 bg-primary text-white rounded-full flex items-center justify-center shadow-2xl shadow-primary/40 active:scale-90 transition-transform border-4 border-white/30"
                >
                  <div className="w-14 h-14 rounded-full border-2 border-white/50 flex items-center justify-center">
                    <Camera className="w-8 h-8" />
                  </div>
                </button>
                <div className="w-14" /> {/* Spacer for symmetry */}
              </div>
              <canvas ref={canvasRef} className="hidden" />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <button 
                onClick={startCamera}
                className="flex flex-col items-center justify-center p-8 bg-primary/10 border-2 border-primary/20 rounded-[2rem] hover:bg-primary/20 transition-all group"
              >
                <div className="w-14 h-14 bg-primary text-white rounded-2xl flex items-center justify-center mb-3 shadow-lg shadow-primary/20 group-hover:scale-110 transition-transform">
                  <Video className="w-7 h-7" />
                </div>
                <span className="font-bold text-primary">Live Camera</span>
              </button>
              
              <label className="flex flex-col items-center justify-center p-8 bg-surface-container-low border-2 border-dashed border-outline-variant rounded-[2rem] hover:border-primary transition-all cursor-pointer group">
                <div className="w-14 h-14 bg-white dark:bg-surface-container text-outline group-hover:text-primary rounded-2xl flex items-center justify-center mb-3 shadow-sm group-hover:scale-110 transition-transform">
                  <PlusCircle className="w-7 h-7" />
                </div>
                <span className="font-bold text-outline group-hover:text-primary">Upload Photo</span>
                <input 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  onChange={handleCapture} 
                />
              </label>
            </div>
          )}
        </div>
      </section>

      {/* Submit Button */}
      <div className="pt-8 px-1">
        <motion.button 
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          disabled={!selectedIssue || isSubmitting}
          onClick={handleSubmit}
          className={`w-full h-18 text-white text-xl font-bold rounded-[2rem] shadow-xl flex items-center justify-center gap-3 transition-all ${
            !selectedIssue ? 'bg-outline-variant' : 'bg-gradient-to-r from-primary to-primary-container shadow-primary/20'
          } ${isSubmitting ? 'animate-pulse' : ''}`}
        >
          {isSubmitting ? (
            <div className="w-6 h-6 border-4 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              <Send className="w-6 h-6 fill-white" />
              Submit Report
            </>
          )}
        </motion.button>
      </div>
    </div>
  );
}

function Navigation({ className }: { className?: string }) {
  return (
    <svg 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <polygon points="3 11 22 2 13 21 11 13 3 11" />
    </svg>
  );
}
