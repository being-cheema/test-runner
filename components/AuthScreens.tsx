import React from 'react';
import { Button } from './ui/button';
import { Activity } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function AuthScreens() {
  const { login } = useAuth();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Content */}
      <div className="flex-1 flex flex-col justify-center px-8">
        <div className="text-center space-y-8">
          <div className="flex justify-center">
            <div className="p-6 rounded-2xl bg-muted">
              <Activity className="w-16 h-16" />
            </div>
          </div>
          
          <div className="space-y-4">
            <h1 className="text-3xl font-medium">
              Welcome Back
            </h1>
            
            <p className="text-lg text-muted-foreground">
              Connect with Strava to continue
            </p>
            
            <p className="text-base text-muted-foreground max-w-sm mx-auto leading-relaxed">
              Sign in securely using your Strava account to access your running data and track your progress.
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Section */}
      <div className="pb-12 px-8 space-y-4">
        <Button 
          onClick={login}
          className="w-full h-14 text-base"
        >
          <svg 
            className="w-5 h-5 mr-2" 
            viewBox="0 0 24 24" 
            fill="currentColor"
          >
            <path d="M15.387 17.944l-2.089-4.116h-3.065L15.387 24l5.15-10.172h-3.066m-7.008-5.599l2.836 5.598h4.172L10.463 0l-7 13.828h4.169" />
          </svg>
          Continue with Strava
        </Button>
        
        <p className="text-center text-sm text-muted-foreground">
          By connecting, you agree to sync your running activities from Strava
        </p>
      </div>
    </div>
  );
}