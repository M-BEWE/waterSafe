/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import TopBar from './components/TopBar';
import BottomNav from './components/BottomNav';
import HomeScreen from './components/HomeScreen';
import MapScreen from './components/MapScreen';
import ReportScreen from './components/ReportScreen';
import ProfileScreen from './components/ProfileScreen';
import CommunityPortal from './components/CommunityPortal';
import ChatBot from './components/ChatBot';
import { Screen, Theme } from './types';
import { AuthProvider, useAuth } from './lib/AuthContext';
import { signIn } from './lib/firebase';
import { LogIn, Waves } from 'lucide-react';

function AppContent() {
  const { user, loading } = useAuth();
  const [activeScreen, setActiveScreen] = useState<Screen>('home');
  const [signingIn, setSigningIn] = useState(false);
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('theme') as Theme;
      return saved || 'light';
    }
    return 'light';
  });

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');

  const renderScreen = () => {
    switch (activeScreen) {
      case 'home':
        return <HomeScreen onQuickReport={() => setActiveScreen('report')} />;
      case 'map':
        return <MapScreen />;
      case 'report':
        return <ReportScreen onComplete={() => setActiveScreen('home')} />;
      case 'profile':
        return <ProfileScreen theme={theme} onToggleTheme={toggleTheme} />;
      case 'community':
        return <CommunityPortal />;
      default:
        return <HomeScreen onQuickReport={() => setActiveScreen('report')} />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center">
          <Waves className="w-12 h-12 text-primary mb-4" />
          <p className="text-on-surface-variant font-bold tracking-widest uppercase text-xs">Loading Water Safe...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface selection:bg-primary/20 transition-colors duration-300">
      <TopBar 
        showSearch={activeScreen === 'home' || activeScreen === 'map'} 
        onLogoClick={() => setActiveScreen('home')}
      />
      
      <main className="container mx-auto max-w-2xl px-4 pt-24 min-h-screen">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeScreen}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
          >
            {renderScreen()}
          </motion.div>
        </AnimatePresence>
      </main>

      <ChatBot />
      <BottomNav activeScreen={activeScreen} onScreenChange={setActiveScreen} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
