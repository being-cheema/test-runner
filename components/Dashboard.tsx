import React, { useEffect, useState } from 'react';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Calendar, Activity, Trophy, BookOpen, Settings, ArrowRight } from 'lucide-react';
import type { Screen } from '../App';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

interface DashboardProps {
  onNavigate: (screen: Screen) => void;
}

interface DashboardData {
  nextEvent: {
    id: string;
    name: string;
    date: string;
    type: string;
    daysUntil: number;
  } | null;
  monthlyProgress: {
    currentDistance: number;
    targetDistance: number;
    progressPercentage: number;
    unit: string;
    daysInMonth: number;
    daysRemaining: number;
  };
  userStats: {
    currentRank: number;
    monthlyDistance: number;
    totalRuns: number;
    consistency: number;
  };
  recentActivity: Array<{
    id: string;
    name: string;
    distance: number;
    duration: number;
    date: string;
  }>;
  latestBlog: {
    id: string;
    title: string;
    readTime: number;
    category: string;
  } | null;
}

export function Dashboard({ onNavigate }: DashboardProps) {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const currentDate = new Date().toLocaleDateString('en-US', { 
    month: 'long', 
    day: 'numeric'
  });

  const userName = user?.first_name || 'Runner';

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.getDashboard();
      
      if (response.success && response.data.dashboardData) {
        setDashboardData(response.data.dashboardData);
      }
    } catch (err) {
      console.error('Failed to load dashboard:', err);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error || !dashboardData) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-6">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">{error || 'No data available'}</p>
          <Button onClick={loadDashboardData}>Retry</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="px-3 pt-12 pb-6 border-b border-border">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-medium">
                Good morning, {userName}
              </h1>
              <span className="text-lg">🏃</span>
            </div>
            <p className="text-muted-foreground text-sm mt-1">{currentDate}</p>
          </div>
          <Button 
            variant="ghost" 
            size="sm"
            onClick={() => onNavigate('settings')}
            className="p-2 flex-shrink-0"
          >
            <Settings className="w-5 h-5" />
          </Button>
        </div>
      </div>

      <div className="px-6 py-8 space-y-8">
        
        {/* Next Race */}
        {dashboardData.nextEvent && (
          <Card className="border border-border">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-medium mb-1">{dashboardData.nextEvent.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    Next race • {new Date(dashboardData.nextEvent.date).toLocaleDateString()}
                  </p>
                </div>
                <Calendar className="w-5 h-5 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4">
          <Card className="border border-border">
            <CardContent className="p-6">
              <div className="text-2xl font-medium mb-1">
                {dashboardData.monthlyProgress.currentDistance}
              </div>
              <div className="text-sm text-muted-foreground">km this month</div>
              <div className="text-xs text-muted-foreground mt-1">
                {(dashboardData.monthlyProgress.targetDistance - dashboardData.monthlyProgress.currentDistance).toFixed(1)} km to goal
              </div>
            </CardContent>
          </Card>

          <Card className="border border-border">
            <CardContent className="p-6">
              <div className="text-2xl font-medium mb-1">
                #{dashboardData.userStats.currentRank}
              </div>
              <div className="text-sm text-muted-foreground">club ranking</div>
              <div className="text-xs text-muted-foreground mt-1">
                this month
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Latest Activity */}
        <div className="space-y-4">
          <h2 className="font-medium">Recent Activity</h2>
          
          {dashboardData.recentActivity && dashboardData.recentActivity.length > 0 ? (
            dashboardData.recentActivity.slice(0, 2).map((activity) => (
              <Card key={activity.id} className="border border-border">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium mb-1">{activity.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {activity.distance} km • {Math.floor(activity.duration / 60)}:{(activity.duration % 60).toString().padStart(2, '0')} • {new Date(activity.date).toLocaleDateString()}
                      </p>
                    </div>
                    <Activity className="w-5 h-5 text-muted-foreground" />
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card className="border border-border">
              <CardContent className="p-6">
                <p className="text-sm text-muted-foreground text-center">No recent activities</p>
              </CardContent>
            </Card>
          )}

          {dashboardData.latestBlog && (
            <Card className="border border-border">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium mb-1">{dashboardData.latestBlog.title}</h3>
                    <p className="text-sm text-muted-foreground">New blog post</p>
                  </div>
                  <BookOpen className="w-5 h-5 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Quick Actions */}
        <div className="space-y-3">
          <Button 
            variant="outline" 
            className="w-full justify-between h-12"
            onClick={() => onNavigate('races')}
          >
            <span>View All Races</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
          
          <Button 
            variant="outline"
            className="w-full justify-between h-12"
            onClick={() => onNavigate('leaderboard')}
          >
            <span>Leaderboard</span>
            <ArrowRight className="w-4 h-4" />
          </Button>

          <Button 
            variant="outline"
            className="w-full justify-between h-12"
            onClick={() => onNavigate('training')}
          >
            <span>Training Plans</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}