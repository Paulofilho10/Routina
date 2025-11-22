// Tipos para o aplicativo Routina

export interface Habit {
  id: string;
  name: string;
  description: string;
  frequency: 'daily' | 'weekly';
  color: string;
  completedDates: string[]; // ISO date strings
  createdAt: string;
  streak: number;
}

export interface DailyTask {
  id: string;
  title: string;
  description?: string;
  time: string; // formato HH:MM
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
  linkedToSchedule?: {
    day: string;
    time: string;
  };
  createdAt: string;
}

export interface WeeklySchedule {
  [day: string]: {
    [time: string]: {
      activity: string;
      linkedTaskId?: string;
    };
  };
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  targetValue: number;
  currentValue: number;
  unit: string;
  deadline?: string;
  createdAt: string;
  color: string;
}

export interface BehaviorInsight {
  type: 'success' | 'warning' | 'info';
  message: string;
  suggestion: string;
}
