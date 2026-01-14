import React, { useState, useEffect } from 'react';
import { OnboardingFlow } from './components/OnboardingFlow';
import { AuthScreens } from './components/AuthScreens';
import { Dashboard } from './components/Dashboard';
import { RaceCalendar } from './components/RaceCalendar';
import { Statistics } from './components/Statistics';
import { Leaderboard } from './components/Leaderboard';
import { BlogsSection } from './components/BlogsSection';
import { TrainingPlans } from './components/TrainingPlans';
import { Profile } from './components/Profile';
import { Settings } from './components/Settings';
import { ApiLogs } from './components/ApiLogs';
import { BottomNavigation } from './components/BottomNavigation';
import { ThemeProvider } from './components/ThemeProvider';
import { PWAProvider } from './components/PWAProvider';
import { PageTransition } from './components/AnimationProvider';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { otaUpdateService } from './services/ota';

export type Screen = 
  | 'onboarding' 
  | 'auth'
  | 'dashboard' 
  | 'races' 
  | 'stats' 
  | 'leaderboard' 
  | 'blogs'
  | 'training'
  | 'profile'
  | 'settings'
  | 'apilogs';

function AppContent() {
  const { isAuthenticated, isLoading } = useAuth();
  const [currentScreen, setCurrentScreen] = useState<Screen>('onboarding');
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);

  useEffect(() => {
    // Initialize OTA updates
    initializeApp();
    
    // Check if onboarding was completed before
    const completed = localStorage.getItem('onboarding_completed');
    if (completed) {
      setHasCompletedOnboarding(true);
    }
  }, []);

  const initializeApp = async () => {
    await otaUpdateService.initialize({
      autoUpdate: true,
      checkInterval: 3600000, // Check every hour
    });
  };

  useEffect(() => {
    // Update screen based on auth state
    if (!isLoading) {
      if (isAuthenticated) {
        if (currentScreen === 'onboarding' || currentScreen === 'auth') {
          setCurrentScreen('dashboard');
        }
      } else {
        if (hasCompletedOnboarding) {
          setCurrentScreen('auth');
        } else {
          setCurrentScreen('onboarding');
        }
      }
    }
  }, [isAuthenticated, isLoading, hasCompletedOnboarding]);

  const handleCompleteOnboarding = () => {
    localStorage.setItem('onboarding_completed', 'true');
    setHasCompletedOnboarding(true);
    setCurrentScreen('auth');
  };

  const renderScreen = () => {
    if (isLoading) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading...</p>
          </div>
        </div>
      );
    }

    switch (currentScreen) {
      case 'onboarding':
        return <OnboardingFlow onComplete={handleCompleteOnboarding} />;
      case 'auth':
        return <AuthScreens />;
      case 'dashboard':
        return <Dashboard onNavigate={setCurrentScreen} />;
      case 'races':
        return <RaceCalendar />;
      case 'stats':
        return <Statistics />;
      case 'leaderboard':
        return <Leaderboard />;
      case 'blogs':
        return <BlogsSection />;
      case 'training':
        return <TrainingPlans />;
      case 'profile':
        return <Profile onNavigate={setCurrentScreen} />;
      case 'settings':
        return <Settings onNavigate={setCurrentScreen} />;
      case 'apilogs':
        return <ApiLogs onNavigate={setCurrentScreen} />;
      default:
        return <Dashboard onNavigate={setCurrentScreen} />;
    }
  };

  const showBottomNav = isAuthenticated && !['onboarding', 'auth', 'settings', 'apilogs'].includes(currentScreen);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-md mx-auto bg-card min-h-screen relative">
        <main className={`${showBottomNav ? 'pb-20' : ''}`}>
          <PageTransition key={currentScreen}>
            {renderScreen()}
          </PageTransition>
        </main>
        {showBottomNav && (
          <BottomNavigation currentScreen={currentScreen} onNavigate={setCurrentScreen} />
        )}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <PWAProvider>
          <AppContent />
        </PWAProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}