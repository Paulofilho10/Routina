'use client';

import { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  Check, 
  Trash2,
  Clock,
  Calendar,
  Target,
  TrendingUp,
  Flame,
  X,
  AlertCircle,
  CheckCircle,
  Info,
  Link2,
  Award
} from 'lucide-react';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { Habit, DailyTask, WeeklySchedule, Goal, BehaviorInsight } from '@/lib/types';

const DAYS_OF_WEEK = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<'schedule' | 'tasks' | 'habits' | 'goals' | 'progress'>('schedule');
  
  // Estados principais
  const [habits, setHabits] = useLocalStorage<Habit[]>('routina-habits', []);
  const [dailyTasks, setDailyTasks] = useLocalStorage<DailyTask[]>('routina-daily-tasks', []);
  const [weeklySchedule, setWeeklySchedule] = useLocalStorage<WeeklySchedule>('routina-weekly-schedule', {});
  const [goals, setGoals] = useLocalStorage<Goal[]>('routina-goals', []);
  const [completedDays, setCompletedDays] = useLocalStorage<string[]>('routina-completed-days', []);
  
  // Modais
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [showHabitModal, setShowHabitModal] = useState(false);
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [showEditTaskModal, setShowEditTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState<DailyTask | null>(null);
  const [selectedDay, setSelectedDay] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  
  // Formulários
  const [taskForm, setTaskForm] = useState({ 
    title: '', 
    description: '',
    hour: '09', 
    minute: '00',
    priority: 'medium' as 'low' | 'medium' | 'high',
    linkToSchedule: false
  });
  
  const [scheduleForm, setScheduleForm] = useState({ 
    activity: '',
    hour: '09',
    minute: '00',
    createTask: false,
    selectedDays: [] as string[]
  });
  
  const [habitForm, setHabitForm] = useState({
    name: '',
    description: '',
    frequency: 'daily' as 'daily' | 'weekly',
    color: '#8B5CF6'
  });
  
  const [goalForm, setGoalForm] = useState({
    title: '',
    description: '',
    targetValue: 0,
    currentValue: 0,
    unit: '',
    deadline: '',
    color: '#10B981'
  });

  // Resolver hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  // ============ FUNÇÕES DE TAREFAS DIÁRIAS ============
  const addDailyTask = () => {
    if (!taskForm.title.trim()) return;
    
    const time = `${taskForm.hour}:${taskForm.minute}`;
    const newTask: DailyTask = {
      id: Date.now().toString(),
      title: taskForm.title,
      description: taskForm.description,
      time,
      completed: false,
      priority: taskForm.priority,
      createdAt: new Date().toISOString()
    };

    // Se vincular à agenda semanal - alocar no dia atual
    if (taskForm.linkToSchedule) {
      const today = new Date();
      const dayIndex = today.getDay(); // 0 = Domingo, 1 = Segunda, etc.
      // Ajustar para nosso array (0 = Segunda)
      const adjustedIndex = dayIndex === 0 ? 6 : dayIndex - 1;
      const currentDay = DAYS_OF_WEEK[adjustedIndex];

      newTask.linkedToSchedule = {
        day: currentDay,
        time: time
      };

      // Adicionar também na agenda semanal
      setWeeklySchedule({
        ...weeklySchedule,
        [currentDay]: {
          ...weeklySchedule[currentDay],
          [time]: {
            activity: taskForm.title,
            linkedTaskId: newTask.id
          }
        }
      });
    }
    
    setDailyTasks([...dailyTasks, newTask].sort((a, b) => a.time.localeCompare(b.time)));
    setTaskForm({ 
      title: '', 
      description: '',
      hour: '09', 
      minute: '00',
      priority: 'medium',
      linkToSchedule: false
    });
    setShowTaskModal(false);
  };

  const openEditTaskModal = (task: DailyTask) => {
    setEditingTask(task);
    const [hour, minute] = task.time.split(':');
    setTaskForm({
      title: task.title,
      description: task.description || '',
      hour,
      minute,
      priority: task.priority,
      linkToSchedule: !!task.linkedToSchedule
    });
    setShowEditTaskModal(true);
  };

  const updateTask = () => {
    if (!editingTask || !taskForm.title.trim()) return;

    const time = `${taskForm.hour}:${taskForm.minute}`;
    const updatedTask: DailyTask = {
      ...editingTask,
      title: taskForm.title,
      description: taskForm.description,
      time,
      priority: taskForm.priority
    };

    // Atualizar vinculação com agenda se necessário
    if (taskForm.linkToSchedule && !editingTask.linkedToSchedule) {
      const today = new Date();
      const dayIndex = today.getDay();
      const adjustedIndex = dayIndex === 0 ? 6 : dayIndex - 1;
      const currentDay = DAYS_OF_WEEK[adjustedIndex];

      updatedTask.linkedToSchedule = {
        day: currentDay,
        time: time
      };

      setWeeklySchedule({
        ...weeklySchedule,
        [currentDay]: {
          ...weeklySchedule[currentDay],
          [time]: {
            activity: taskForm.title,
            linkedTaskId: updatedTask.id
          }
        }
      });
    } else if (!taskForm.linkToSchedule && editingTask.linkedToSchedule) {
      // Remover vinculação
      const { day, time: oldTime } = editingTask.linkedToSchedule;
      const updatedSchedule = { ...weeklySchedule };
      if (updatedSchedule[day]?.[oldTime]?.linkedTaskId === editingTask.id) {
        delete updatedSchedule[day][oldTime];
        if (Object.keys(updatedSchedule[day]).length === 0) {
          delete updatedSchedule[day];
        }
        setWeeklySchedule(updatedSchedule);
      }
      delete updatedTask.linkedToSchedule;
    } else if (editingTask.linkedToSchedule && taskForm.linkToSchedule) {
      // Atualizar vinculação existente
      const { day, time: oldTime } = editingTask.linkedToSchedule;
      const updatedSchedule = { ...weeklySchedule };
      
      // Remover antiga
      if (updatedSchedule[day]?.[oldTime]?.linkedTaskId === editingTask.id) {
        delete updatedSchedule[day][oldTime];
      }
      
      // Adicionar nova
      if (!updatedSchedule[day]) updatedSchedule[day] = {};
      updatedSchedule[day][time] = {
        activity: taskForm.title,
        linkedTaskId: updatedTask.id
      };
      
      setWeeklySchedule(updatedSchedule);
      updatedTask.linkedToSchedule = { day, time };
    }

    setDailyTasks(dailyTasks.map(t => t.id === editingTask.id ? updatedTask : t).sort((a, b) => a.time.localeCompare(b.time)));
    setShowEditTaskModal(false);
    setEditingTask(null);
    setTaskForm({ 
      title: '', 
      description: '',
      hour: '09', 
      minute: '00',
      priority: 'medium',
      linkToSchedule: false
    });
  };

  const toggleTask = (taskId: string) => {
    const updatedTasks = dailyTasks.map(task => 
      task.id === taskId ? { ...task, completed: !task.completed } : task
    );
    setDailyTasks(updatedTasks);

    // Verificar se todas as tarefas do dia foram concluídas
    checkDayCompletion(updatedTasks);
  };

  const checkDayCompletion = (tasks: DailyTask[]) => {
    const today = new Date().toISOString().split('T')[0];
    const allCompleted = tasks.length > 0 && tasks.every(t => t.completed);
    
    if (allCompleted && !completedDays.includes(today)) {
      setCompletedDays([...completedDays, today]);
    } else if (!allCompleted && completedDays.includes(today)) {
      setCompletedDays(completedDays.filter(d => d !== today));
    }
  };

  const deleteTask = (taskId: string) => {
    const task = dailyTasks.find(t => t.id === taskId);
    
    // Se tarefa está vinculada à agenda, remover também de lá
    if (task?.linkedToSchedule) {
      const { day, time } = task.linkedToSchedule;
      const updatedSchedule = { ...weeklySchedule };
      if (updatedSchedule[day]?.[time]?.linkedTaskId === taskId) {
        delete updatedSchedule[day][time];
        if (Object.keys(updatedSchedule[day]).length === 0) {
          delete updatedSchedule[day];
        }
        setWeeklySchedule(updatedSchedule);
      }
    }
    
    setDailyTasks(dailyTasks.filter(t => t.id !== taskId));
  };

  // ============ FUNÇÕES DE AGENDA SEMANAL ============
  const addScheduleActivity = () => {
    if (!scheduleForm.activity.trim() || scheduleForm.selectedDays.length === 0) return;
    
    const time = `${scheduleForm.hour}:${scheduleForm.minute}`;
    const updatedSchedule = { ...weeklySchedule };
    const newTasks: DailyTask[] = [];

    // Adicionar atividade para cada dia selecionado
    scheduleForm.selectedDays.forEach(day => {
      let linkedTaskId: string | undefined;

      // Se criar tarefa vinculada
      if (scheduleForm.createTask) {
        const newTask: DailyTask = {
          id: `${Date.now()}-${day}`,
          title: scheduleForm.activity,
          time: time,
          completed: false,
          priority: 'medium',
          linkedToSchedule: {
            day: day,
            time: time
          },
          createdAt: new Date().toISOString()
        };
        
        linkedTaskId = newTask.id;
        newTasks.push(newTask);
      }
      
      // Adicionar na agenda
      if (!updatedSchedule[day]) {
        updatedSchedule[day] = {};
      }
      
      updatedSchedule[day][time] = {
        activity: scheduleForm.activity,
        linkedTaskId
      };
    });

    // Atualizar estados
    if (newTasks.length > 0) {
      setDailyTasks([...dailyTasks, ...newTasks].sort((a, b) => a.time.localeCompare(b.time)));
    }
    
    setWeeklySchedule(updatedSchedule);
    
    setScheduleForm({ 
      activity: '', 
      hour: '09', 
      minute: '00', 
      createTask: false,
      selectedDays: []
    });
    setShowScheduleModal(false);
    setSelectedDay('');
    setSelectedTime('');
  };

  const deleteScheduleActivity = (day: string, time: string) => {
    const scheduleItem = weeklySchedule[day]?.[time];
    
    // Se tem tarefa vinculada, remover também
    if (scheduleItem?.linkedTaskId) {
      setDailyTasks(dailyTasks.filter(t => t.id !== scheduleItem.linkedTaskId));
    }
    
    const updatedSchedule = { ...weeklySchedule };
    if (updatedSchedule[day]) {
      delete updatedSchedule[day][time];
      if (Object.keys(updatedSchedule[day]).length === 0) {
        delete updatedSchedule[day];
      }
    }
    setWeeklySchedule(updatedSchedule);
  };

  const openScheduleModal = (day?: string, hourSlot?: string) => {
    if (day) {
      setSelectedDay(day);
      setScheduleForm({ 
        ...scheduleForm, 
        selectedDays: [day] 
      });
    } else {
      setSelectedDay('');
      setScheduleForm({ 
        ...scheduleForm, 
        selectedDays: [] 
      });
    }
    
    setSelectedTime(hourSlot || '');
    
    // Se clicou em uma atividade existente
    if (hourSlot && day) {
      const existingActivity = weeklySchedule[day]?.[hourSlot];
      if (existingActivity) {
        const [hour, minute] = hourSlot.split(':');
        setScheduleForm({ 
          activity: existingActivity.activity,
          hour: hour,
          minute: minute,
          createTask: false,
          selectedDays: [day]
        });
      }
    } else {
      // Nova atividade - usar horário padrão
      setScheduleForm({ 
        activity: '', 
        hour: '09',
        minute: '00',
        createTask: false,
        selectedDays: day ? [day] : []
      });
    }
    
    setShowScheduleModal(true);
  };

  const toggleDaySelection = (day: string) => {
    setScheduleForm(prev => ({
      ...prev,
      selectedDays: prev.selectedDays.includes(day)
        ? prev.selectedDays.filter(d => d !== day)
        : [...prev.selectedDays, day]
    }));
  };

  // ============ FUNÇÕES DE HÁBITOS ============
  const addHabit = () => {
    if (!habitForm.name.trim()) return;
    
    const newHabit: Habit = {
      id: Date.now().toString(),
      name: habitForm.name,
      description: habitForm.description,
      frequency: habitForm.frequency,
      color: habitForm.color,
      completedDates: [],
      createdAt: new Date().toISOString(),
      streak: 0
    };
    
    setHabits([...habits, newHabit]);
    setHabitForm({
      name: '',
      description: '',
      frequency: 'daily',
      color: '#8B5CF6'
    });
    setShowHabitModal(false);
  };

  const toggleHabit = (habitId: string) => {
    const today = new Date().toISOString().split('T')[0];
    setHabits(habits.map(habit => {
      if (habit.id !== habitId) return habit;
      
      const isCompleted = habit.completedDates.includes(today);
      const newCompletedDates = isCompleted
        ? habit.completedDates.filter(d => d !== today)
        : [...habit.completedDates, today];
      
      // Calcular streak
      let streak = 0;
      const sortedDates = [...newCompletedDates].sort().reverse();
      let currentDate = new Date();
      
      for (const dateStr of sortedDates) {
        const date = new Date(dateStr);
        const diffDays = Math.floor((currentDate.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
        
        if (diffDays === streak) {
          streak++;
        } else {
          break;
        }
      }
      
      return {
        ...habit,
        completedDates: newCompletedDates,
        streak
      };
    }));
  };

  const deleteHabit = (habitId: string) => {
    setHabits(habits.filter(h => h.id !== habitId));
  };

  // ============ FUNÇÕES DE METAS ============
  const addGoal = () => {
    if (!goalForm.title.trim()) return;
    
    const newGoal: Goal = {
      id: Date.now().toString(),
      title: goalForm.title,
      description: goalForm.description,
      targetValue: goalForm.targetValue,
      currentValue: goalForm.currentValue,
      unit: goalForm.unit,
      deadline: goalForm.deadline,
      createdAt: new Date().toISOString(),
      color: goalForm.color
    };
    
    setGoals([...goals, newGoal]);
    setGoalForm({
      title: '',
      description: '',
      targetValue: 0,
      currentValue: 0,
      unit: '',
      deadline: '',
      color: '#10B981'
    });
    setShowGoalModal(false);
  };

  const updateGoalProgress = (goalId: string, newValue: number) => {
    setGoals(goals.map(goal => 
      goal.id === goalId ? { ...goal, currentValue: newValue } : goal
    ));
  };

  const deleteGoal = (goalId: string) => {
    setGoals(goals.filter(g => g.id !== goalId));
  };

  // ============ ANÁLISE DE COMPORTAMENTO ============
  const behaviorInsights = useMemo((): BehaviorInsight[] => {
    const insights: BehaviorInsight[] = [];
    
    // Análise de tarefas
    const completedTasks = dailyTasks.filter(t => t.completed).length;
    const totalTasks = dailyTasks.length;
    const completionRate = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;
    
    if (completionRate >= 80) {
      insights.push({
        type: 'success',
        message: `Excelente! ${completionRate.toFixed(0)}% das tarefas concluídas!`,
        suggestion: 'Continue mantendo esse ritmo incrível!'
      });
    } else if (completionRate < 50 && totalTasks > 0) {
      insights.push({
        type: 'warning',
        message: 'Taxa de conclusão abaixo de 50%',
        suggestion: 'Tente dividir tarefas grandes em menores e mais gerenciáveis.'
      });
    }
    
    // Análise de hábitos
    const activeHabits = habits.filter(h => h.streak > 0);
    if (activeHabits.length > 0) {
      const maxStreak = Math.max(...activeHabits.map(h => h.streak));
      insights.push({
        type: 'success',
        message: `Sequência de ${maxStreak} dias no seu melhor hábito!`,
        suggestion: 'Hábitos consistentes levam a grandes resultados!'
      });
    }
    
    // Análise de metas
    const goalsNearCompletion = goals.filter(g => 
      (g.currentValue / g.targetValue) >= 0.8 && g.currentValue < g.targetValue
    );
    
    if (goalsNearCompletion.length > 0) {
      insights.push({
        type: 'info',
        message: `${goalsNearCompletion.length} meta(s) perto de ser concluída!`,
        suggestion: 'Você está quase lá! Mantenha o foco!'
      });
    }
    
    // Análise de agenda
    const scheduleCount = Object.values(weeklySchedule).reduce(
      (acc, day) => acc + Object.keys(day).length, 0
    );
    
    if (scheduleCount === 0) {
      insights.push({
        type: 'info',
        message: 'Sua agenda semanal está vazia',
        suggestion: 'Organize sua semana adicionando atividades na agenda!'
      });
    }
    
    return insights;
  }, [dailyTasks, habits, goals, weeklySchedule]);

  // ============ CÁLCULOS DE PROGRESSO ============
  const progressStats = useMemo(() => {
    // Dias completos (últimos 30 dias)
    const last30Days = Array.from({ length: 30 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - i);
      return date.toISOString().split('T')[0];
    }).reverse();

    const completedLast30Days = last30Days.filter(day => completedDays.includes(day));

    // Metas atingidas
    const achievedGoals = goals.filter(g => g.currentValue >= g.targetValue);

    // Streak atual de dias completos
    let currentStreak = 0;
    const today = new Date();
    for (let i = 0; i < 365; i++) {
      const checkDate = new Date(today);
      checkDate.setDate(checkDate.getDate() - i);
      const dateStr = checkDate.toISOString().split('T')[0];
      
      if (completedDays.includes(dateStr)) {
        currentStreak++;
      } else {
        break;
      }
    }

    return {
      completedDaysCount: completedLast30Days.length,
      achievedGoalsCount: achievedGoals.length,
      currentStreak,
      last30Days,
      completedLast30Days
    };
  }, [completedDays, goals]);

  // Gerar horários fixos (apenas para estrutura da tabela)
  const generateTimeSlots = () => {
    const slots = [];
    for (let h = 6; h <= 22; h++) {
      slots.push(`${h.toString().padStart(2, '0')}:00`);
    }
    return slots;
  };

  const TIME_SLOTS = generateTimeSlots();

  // Função para obter atividades de um dia em uma hora específica
  const getActivitiesForHourSlot = (day: string, hourSlot: string) => {
    if (!weeklySchedule[day]) return [];
    
    const hour = parseInt(hourSlot.split(':')[0]);
    const activities: Array<{ time: string; activity: string; linkedTaskId?: string }> = [];
    
    // Buscar todas as atividades que caem nessa hora
    Object.entries(weeklySchedule[day]).forEach(([time, data]) => {
      const activityHour = parseInt(time.split(':')[0]);
      if (activityHour === hour) {
        activities.push({ time, ...data });
      }
    });
    
    // Ordenar por horário
    return activities.sort((a, b) => a.time.localeCompare(b.time));
  };

  // Função para calcular posição vertical baseada nos minutos
  const calculateVerticalPosition = (time: string) => {
    const [, minute] = time.split(':').map(Number);
    return (minute / 60) * 100; // Retorna porcentagem (0-100%)
  };

  if (!mounted) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 dark:from-gray-900 dark:via-purple-900/20 dark:to-indigo-900/20">
      {/* Header */}
      <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
                <Calendar className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                  Routina
                </h1>
                <p className="text-sm text-gray-600 dark:text-gray-400">Organize sua vida com inteligência</p>
              </div>
            </div>
            <div className="hidden sm:flex items-center gap-2 text-sm">
              <Clock className="w-4 h-4 text-gray-500" />
              <span className="text-gray-700 dark:text-gray-300">
                {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex gap-2 overflow-x-auto pb-2">
          <button
            onClick={() => setActiveTab('schedule')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl font-semibold transition-all whitespace-nowrap ${
              activeTab === 'schedule'
                ? 'bg-gradient-to-r from-indigo-500 to-indigo-600 text-white shadow-lg shadow-indigo-500/30'
                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
            }`}
          >
            <Calendar className="w-5 h-5" />
            Agenda Semanal
          </button>
          <button
            onClick={() => setActiveTab('tasks')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl font-semibold transition-all whitespace-nowrap ${
              activeTab === 'tasks'
                ? 'bg-gradient-to-r from-purple-500 to-purple-600 text-white shadow-lg shadow-purple-500/30'
                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
            }`}
          >
            <Clock className="w-5 h-5" />
            Tarefas Diárias
          </button>
          <button
            onClick={() => setActiveTab('habits')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl font-semibold transition-all whitespace-nowrap ${
              activeTab === 'habits'
                ? 'bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-lg shadow-orange-500/30'
                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
            }`}
          >
            <Flame className="w-5 h-5" />
            Hábitos
          </button>
          <button
            onClick={() => setActiveTab('goals')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl font-semibold transition-all whitespace-nowrap ${
              activeTab === 'goals'
                ? 'bg-gradient-to-r from-green-500 to-green-600 text-white shadow-lg shadow-green-500/30'
                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
            }`}
          >
            <Target className="w-5 h-5" />
            Metas
          </button>
          <button
            onClick={() => setActiveTab('progress')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl font-semibold transition-all whitespace-nowrap ${
              activeTab === 'progress'
                ? 'bg-gradient-to-r from-pink-500 to-rose-600 text-white shadow-lg shadow-pink-500/30'
                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
            }`}
          >
            <Award className="w-5 h-5" />
            Progresso
          </button>
        </div>
      </div>

      {/* Insights de Comportamento */}
      {behaviorInsights.length > 0 && activeTab !== 'progress' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6">
          <div className="space-y-3">
            {behaviorInsights.map((insight, index) => (
              <div
                key={index}
                className={`rounded-xl p-4 border ${
                  insight.type === 'success'
                    ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
                    : insight.type === 'warning'
                    ? 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800'
                    : 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800'
                }`}
              >
                <div className="flex items-start gap-3">
                  {insight.type === 'success' && <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />}
                  {insight.type === 'warning' && <AlertCircle className="w-5 h-5 text-orange-600 dark:text-orange-400 flex-shrink-0 mt-0.5" />}
                  {insight.type === 'info' && <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />}
                  <div className="flex-1">
                    <p className={`font-semibold text-sm ${
                      insight.type === 'success'
                        ? 'text-green-900 dark:text-green-300'
                        : insight.type === 'warning'
                        ? 'text-orange-900 dark:text-orange-300'
                        : 'text-blue-900 dark:text-blue-300'
                    }`}>
                      {insight.message}
                    </p>
                    <p className={`text-sm mt-1 ${
                      insight.type === 'success'
                        ? 'text-green-700 dark:text-green-400'
                        : insight.type === 'warning'
                        ? 'text-orange-700 dark:text-orange-400'
                        : 'text-blue-700 dark:text-blue-400'
                    }`}>
                      {insight.suggestion}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        {/* PROGRESSO */}
        {activeTab === 'progress' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Seu Progresso</h2>
            </div>

            {/* Cards de Estatísticas */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl p-6 text-white shadow-lg">
                <div className="flex items-center justify-between mb-4">
                  <Flame className="w-10 h-10" />
                  <div className="text-4xl font-bold">{progressStats.currentStreak}</div>
                </div>
                <h3 className="text-lg font-semibold mb-1">Sequência Atual</h3>
                <p className="text-orange-100 text-sm">Dias consecutivos com todas as tarefas concluídas</p>
              </div>

              <div className="bg-gradient-to-br from-pink-500 to-rose-600 rounded-2xl p-6 text-white shadow-lg">
                <div className="flex items-center justify-between mb-4">
                  <CheckCircle className="w-10 h-10" />
                  <div className="text-4xl font-bold">{progressStats.completedDaysCount}</div>
                </div>
                <h3 className="text-lg font-semibold mb-1">Dias Completos</h3>
                <p className="text-pink-100 text-sm">Últimos 30 dias com 100% de conclusão</p>
              </div>

              <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-2xl p-6 text-white shadow-lg">
                <div className="flex items-center justify-between mb-4">
                  <Target className="w-10 h-10" />
                  <div className="text-4xl font-bold">{progressStats.achievedGoalsCount}</div>
                </div>
                <h3 className="text-lg font-semibold mb-1">Metas Atingidas</h3>
                <p className="text-green-100 text-sm">Total de metas concluídas com sucesso</p>
              </div>
            </div>

            {/* Calendário de Dias Completos (Últimos 30 dias) */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <Flame className="w-6 h-6 text-orange-500" />
                Calendário de Conquistas (Últimos 30 dias)
              </h3>
              <div className="grid grid-cols-10 gap-2">
                {progressStats.last30Days.map((day, index) => {
                  const isCompleted = progressStats.completedLast30Days.includes(day);
                  const date = new Date(day);
                  const dayNumber = date.getDate();
                  
                  return (
                    <div
                      key={day}
                      className={`aspect-square rounded-lg flex flex-col items-center justify-center transition-all ${
                        isCompleted
                          ? 'bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-lg scale-110'
                          : 'bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500'
                      }`}
                      title={`${date.toLocaleDateString('pt-BR')}${isCompleted ? ' - Dia completo! 🔥' : ''}`}
                    >
                      {isCompleted ? (
                        <Flame className="w-6 h-6" />
                      ) : (
                        <span className="text-xs font-medium">{dayNumber}</span>
                      )}
                    </div>
                  );
                })}
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-4 text-center">
                🔥 = Todas as tarefas concluídas neste dia
              </p>
            </div>

            {/* Metas Atingidas com Foguinhos */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <Target className="w-6 h-6 text-green-500" />
                Metas Conquistadas
              </h3>
              
              {goals.filter(g => g.currentValue >= g.targetValue).length === 0 ? (
                <div className="text-center py-8">
                  <Target className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                  <p className="text-gray-600 dark:text-gray-400">Nenhuma meta atingida ainda</p>
                  <p className="text-sm text-gray-500 dark:text-gray-500 mt-2">Continue trabalhando em suas metas!</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {goals
                    .filter(g => g.currentValue >= g.targetValue)
                    .map(goal => (
                      <div
                        key={goal.id}
                        className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-xl p-4 border-2 border-green-200 dark:border-green-800"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1">
                            <h4 className="font-bold text-gray-900 dark:text-white">{goal.title}</h4>
                            {goal.description && (
                              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{goal.description}</p>
                            )}
                          </div>
                          <Flame className="w-8 h-8 text-orange-500 flex-shrink-0 ml-2" />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-green-700 dark:text-green-300">
                            {goal.currentValue} / {goal.targetValue} {goal.unit}
                          </span>
                          <span className="px-3 py-1 bg-green-500 text-white rounded-full text-xs font-bold">
                            100% ✓
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>

            {/* Mensagem Motivacional */}
            {(progressStats.currentStreak > 0 || progressStats.achievedGoalsCount > 0) && (
              <div className="bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl p-6 text-white shadow-lg">
                <div className="flex items-center gap-4">
                  <Award className="w-12 h-12 flex-shrink-0" />
                  <div>
                    <h3 className="text-xl font-bold mb-2">Parabéns pelo seu progresso! 🎉</h3>
                    <p className="text-purple-100">
                      {progressStats.currentStreak > 0 && `Você está em uma sequência de ${progressStats.currentStreak} dias! `}
                      {progressStats.achievedGoalsCount > 0 && `Já conquistou ${progressStats.achievedGoalsCount} meta(s)! `}
                      Continue assim e alcance resultados ainda maiores!
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* AGENDA SEMANAL */}
        {activeTab === 'schedule' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Quadro Semanal</h2>
              <button
                onClick={() => openScheduleModal()}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-500 to-indigo-600 text-white rounded-xl hover:shadow-lg hover:shadow-indigo-500/30 transition-all"
              >
                <Plus className="w-5 h-5" />
                Nova Atividade
              </button>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-gradient-to-r from-indigo-500 to-purple-600">
                      <th className="sticky left-0 z-10 bg-gradient-to-r from-indigo-500 to-purple-600 px-4 py-4 text-left text-sm font-semibold text-white border-r border-indigo-400">
                        Horário
                      </th>
                      {DAYS_OF_WEEK.map(day => (
                        <th key={day} className="px-4 py-4 text-center text-sm font-semibold text-white border-r border-indigo-400 last:border-r-0 min-w-[140px]">
                          {day}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {TIME_SLOTS.map((time, timeIndex) => (
                      <tr key={time} className={timeIndex % 2 === 0 ? 'bg-gray-50 dark:bg-gray-700/30' : 'bg-white dark:bg-gray-800'}>
                        <td className="sticky left-0 z-10 px-4 py-3 text-sm font-medium text-gray-900 dark:text-white border-r border-gray-200 dark:border-gray-700 bg-inherit">
                          {time}
                        </td>
                        {DAYS_OF_WEEK.map(day => {
                          const activities = getActivitiesForHourSlot(day, time);
                          
                          return (
                            <td 
                              key={`${day}-${time}`} 
                              className="px-2 py-2 border-r border-gray-200 dark:border-gray-700 last:border-r-0 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-colors cursor-pointer group relative h-20"
                              onClick={() => openScheduleModal(day)}
                            >
                              {activities.length > 0 ? (
                                <div className="relative h-full">
                                  {activities.map((item) => {
                                    const topPosition = calculateVerticalPosition(item.time);
                                    const hasLinkedTask = item.linkedTaskId;
                                    
                                    return (
                                      <div
                                        key={item.time}
                                        className="absolute left-0 right-0"
                                        style={{ top: `${topPosition}%` }}
                                      >
                                        <div className={`${
                                          hasLinkedTask 
                                            ? 'bg-gradient-to-r from-purple-500 to-indigo-600' 
                                            : 'bg-gradient-to-r from-indigo-500 to-purple-600'
                                        } text-white px-2 py-1 rounded-lg text-xs font-medium shadow-sm group-hover:shadow-md transition-all`}>
                                          <div className="flex items-center gap-1 justify-between">
                                            <div className="flex items-center gap-1 min-w-0 flex-1">
                                              <Clock className="w-3 h-3 flex-shrink-0" />
                                              <span className="text-[10px] flex-shrink-0">{item.time}</span>
                                              {hasLinkedTask && <Link2 className="w-3 h-3 flex-shrink-0" />}
                                              <span className="truncate">{item.activity}</span>
                                            </div>
                                            <button
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                deleteScheduleActivity(day, item.time);
                                              }}
                                              className="w-4 h-4 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg flex-shrink-0 ml-1"
                                            >
                                              <X className="w-2.5 h-2.5" />
                                            </button>
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                <div className="flex items-center justify-center h-full opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Plus className="w-5 h-5 text-gray-400" />
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-indigo-50 dark:bg-indigo-900/20 rounded-xl p-4 border border-indigo-200 dark:border-indigo-800">
              <p className="text-sm text-indigo-900 dark:text-indigo-300">
                💡 <strong>Dica:</strong> Clique em "Nova Atividade" para escolher múltiplos dias da semana. Clique em qualquer célula para adicionar atividade em um dia específico. Atividades com <Link2 className="w-3 h-3 inline" /> estão vinculadas às tarefas diárias.
              </p>
            </div>
          </div>
        )}

        {/* TAREFAS DIÁRIAS */}
        {activeTab === 'tasks' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Tarefas Diárias</h2>
              <button
                onClick={() => setShowTaskModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-xl hover:shadow-lg hover:shadow-purple-500/30 transition-all"
              >
                <Plus className="w-5 h-5" />
                Nova Tarefa
              </button>
            </div>

            {dailyTasks.length === 0 ? (
              <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 text-center shadow-lg">
                <Clock className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Nenhuma tarefa ainda</h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6">Adicione suas tarefas diárias com horários flexíveis!</p>
                <button
                  onClick={() => setShowTaskModal(true)}
                  className="px-6 py-3 bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-xl hover:shadow-lg transition-all"
                >
                  Criar Primeira Tarefa
                </button>
              </div>
            ) : (
              <>
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg overflow-hidden">
                  <div className="divide-y divide-gray-200 dark:divide-gray-700">
                    {dailyTasks.map(task => (
                      <div
                        key={task.id}
                        className={`p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-all cursor-pointer ${
                          task.completed ? 'opacity-60' : ''
                        }`}
                        onClick={() => openEditTaskModal(task)}
                      >
                        <div className="flex items-center gap-4">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleTask(task.id);
                            }}
                            className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-all ${
                              task.completed
                                ? 'bg-gradient-to-br from-purple-500 to-purple-600 shadow-lg shadow-purple-500/30'
                                : 'bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600'
                            }`}
                          >
                            {task.completed && <Check className="w-5 h-5 text-white" />}
                          </button>
                          
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <div className="flex items-center gap-2 px-3 py-1 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg flex-shrink-0">
                              <Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                              <span className="text-sm font-semibold text-indigo-700 dark:text-indigo-300">
                                {task.time}
                              </span>
                            </div>
                            
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <h3 className={`font-semibold text-gray-900 dark:text-white ${
                                  task.completed ? 'line-through' : ''
                                }`}>
                                  {task.title}
                                </h3>
                                {task.linkedToSchedule && (
                                  <Link2 className="w-4 h-4 text-purple-500" title="Vinculada à agenda semanal" />
                                )}
                              </div>
                              {task.description && (
                                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{task.description}</p>
                              )}
                            </div>

                            <span className={`px-2 py-1 rounded-lg text-xs font-medium flex-shrink-0 ${
                              task.priority === 'high' 
                                ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
                                : task.priority === 'medium'
                                ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300'
                                : 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                            }`}>
                              {task.priority === 'high' ? 'Alta' : task.priority === 'medium' ? 'Média' : 'Baixa'}
                            </span>
                          </div>
                          
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteTask(task.id);
                            }}
                            className="text-gray-400 hover:text-red-500 transition-colors flex-shrink-0"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white shadow-lg">
                    <div className="text-3xl font-bold mb-1">
                      {dailyTasks.filter(t => t.completed).length}
                    </div>
                    <p className="text-green-100">Tarefas Concluídas</p>
                  </div>
                  
                  <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-6 text-white shadow-lg">
                    <div className="text-3xl font-bold mb-1">
                      {dailyTasks.filter(t => !t.completed).length}
                    </div>
                    <p className="text-orange-100">Tarefas Pendentes</p>
                  </div>
                  
                  <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-6 text-white shadow-lg">
                    <div className="text-3xl font-bold mb-1">
                      {dailyTasks.length}
                    </div>
                    <p className="text-purple-100">Total de Tarefas</p>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* HÁBITOS */}
        {activeTab === 'habits' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Hábitos</h2>
              <button
                onClick={() => setShowHabitModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl hover:shadow-lg hover:shadow-orange-500/30 transition-all"
              >
                <Plus className="w-5 h-5" />
                Novo Hábito
              </button>
            </div>

            {habits.length === 0 ? (
              <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 text-center shadow-lg">
                <Flame className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Nenhum hábito ainda</h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6">Crie hábitos para acompanhar sua evolução!</p>
                <button
                  onClick={() => setShowHabitModal(true)}
                  className="px-6 py-3 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl hover:shadow-lg transition-all"
                >
                  Criar Primeiro Hábito
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {habits.map(habit => {
                  const today = new Date().toISOString().split('T')[0];
                  const isCompletedToday = habit.completedDates.includes(today);
                  
                  return (
                    <div
                      key={habit.id}
                      className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all"
                      style={{ borderTop: `4px solid ${habit.color}` }}
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">
                            {habit.name}
                          </h3>
                          {habit.description && (
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {habit.description}
                            </p>
                          )}
                        </div>
                        <button
                          onClick={() => deleteHabit(habit.id)}
                          className="text-gray-400 hover:text-red-500 transition-colors"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-4 mb-4">
                        <div className="flex items-center gap-2">
                          <Flame className="w-5 h-5 text-orange-500" />
                          <span className="text-2xl font-bold text-gray-900 dark:text-white">
                            {habit.streak}
                          </span>
                          <span className="text-sm text-gray-600 dark:text-gray-400">dias</span>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                          habit.frequency === 'daily'
                            ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
                            : 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300'
                        }`}>
                          {habit.frequency === 'daily' ? 'Diário' : 'Semanal'}
                        </span>
                      </div>

                      <button
                        onClick={() => toggleHabit(habit.id)}
                        className={`w-full py-3 rounded-xl font-semibold transition-all ${
                          isCompletedToday
                            ? 'bg-gradient-to-r from-green-500 to-green-600 text-white shadow-lg shadow-green-500/30'
                            : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                        }`}
                      >
                        {isCompletedToday ? (
                          <span className="flex items-center justify-center gap-2">
                            <Check className="w-5 h-5" />
                            Concluído Hoje
                          </span>
                        ) : (
                          'Marcar como Feito'
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* METAS */}
        {activeTab === 'goals' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Metas</h2>
              <button
                onClick={() => setShowGoalModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl hover:shadow-lg hover:shadow-green-500/30 transition-all"
              >
                <Plus className="w-5 h-5" />
                Nova Meta
              </button>
            </div>

            {goals.length === 0 ? (
              <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 text-center shadow-lg">
                <Target className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Nenhuma meta ainda</h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6">Defina metas para acompanhar seu progresso!</p>
                <button
                  onClick={() => setShowGoalModal(true)}
                  className="px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl hover:shadow-lg transition-all"
                >
                  Criar Primeira Meta
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {goals.map(goal => {
                  const progress = (goal.currentValue / goal.targetValue) * 100;
                  const isCompleted = goal.currentValue >= goal.targetValue;
                  
                  return (
                    <div
                      key={goal.id}
                      className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all"
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">
                            {goal.title}
                          </h3>
                          {goal.description && (
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {goal.description}
                            </p>
                          )}
                        </div>
                        <button
                          onClick={() => deleteGoal(goal.id)}
                          className="text-gray-400 hover:text-red-500 transition-colors"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>

                      <div className="mb-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            Progresso
                          </span>
                          <span className="text-sm font-bold text-gray-900 dark:text-white">
                            {progress.toFixed(0)}%
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${Math.min(progress, 100)}%`,
                              background: goal.color
                            }}
                          />
                        </div>
                        <div className="flex items-center justify-between mt-2">
                          <span className="text-sm text-gray-600 dark:text-gray-400">
                            {goal.currentValue} / {goal.targetValue} {goal.unit}
                          </span>
                          {goal.deadline && (
                            <span className="text-xs text-gray-500 dark:text-gray-500">
                              até {new Date(goal.deadline).toLocaleDateString('pt-BR')}
                            </span>
                          )}
                        </div>
                      </div>

                      {!isCompleted && (
                        <div className="flex gap-2">
                          <input
                            type="number"
                            placeholder="Novo valor"
                            className="flex-1 px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                const value = parseFloat((e.target as HTMLInputElement).value);
                                if (!isNaN(value)) {
                                  updateGoalProgress(goal.id, value);
                                  (e.target as HTMLInputElement).value = '';
                                }
                              }
                            }}
                          />
                          <button
                            onClick={(e) => {
                              const input = e.currentTarget.previousElementSibling as HTMLInputElement;
                              const value = parseFloat(input.value);
                              if (!isNaN(value)) {
                                updateGoalProgress(goal.id, value);
                                input.value = '';
                              }
                            }}
                            className="px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg hover:shadow-lg transition-all text-sm font-medium"
                          >
                            Atualizar
                          </button>
                        </div>
                      )}

                      {isCompleted && (
                        <div className="flex items-center justify-center gap-2 py-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                          <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                          <span className="font-semibold text-green-700 dark:text-green-300">
                            Meta Concluída! 🎉
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* MODAL DE TAREFA DIÁRIA */}
      {showTaskModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 max-w-md w-full shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">Nova Tarefa Diária</h3>
              <button
                onClick={() => setShowTaskModal(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Título da Tarefa *
                </label>
                <input
                  type="text"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                  placeholder="Ex: Reunião com equipe"
                  className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Descrição (opcional)
                </label>
                <textarea
                  value={taskForm.description}
                  onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                  placeholder="Detalhes adicionais..."
                  rows={2}
                  className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Hora
                  </label>
                  <select
                    value={taskForm.hour}
                    onChange={(e) => setTaskForm({ ...taskForm, hour: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  >
                    {Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0')).map(h => (
                      <option key={h} value={h}>{h}h</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Minuto
                  </label>
                  <select
                    value={taskForm.minute}
                    onChange={(e) => setTaskForm({ ...taskForm, minute: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  >
                    {[0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map(m => (
                      <option key={m} value={m.toString().padStart(2, '0')}>{m}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Prioridade
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['low', 'medium', 'high'] as const).map(priority => (
                    <button
                      key={priority}
                      onClick={() => setTaskForm({ ...taskForm, priority })}
                      className={`py-2 rounded-lg font-medium text-sm transition-all ${
                        taskForm.priority === priority
                          ? priority === 'high'
                            ? 'bg-red-500 text-white shadow-lg'
                            : priority === 'medium'
                            ? 'bg-yellow-500 text-white shadow-lg'
                            : 'bg-green-500 text-white shadow-lg'
                          : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                      }`}
                    >
                      {priority === 'high' ? 'Alta' : priority === 'medium' ? 'Média' : 'Baixa'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={taskForm.linkToSchedule}
                    onChange={(e) => setTaskForm({ ...taskForm, linkToSchedule: e.target.checked })}
                    className="w-4 h-4 text-purple-600 rounded focus:ring-purple-500"
                  />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Vincular à agenda semanal
                  </span>
                </label>

                {taskForm.linkToSchedule && (
                  <div className="mt-3 pl-6">
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      A tarefa será automaticamente alocada no <strong>dia atual</strong> às <strong>{taskForm.hour}:{taskForm.minute}</strong> na agenda semanal.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => setShowTaskModal(false)}
                  className="flex-1 px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={addDailyTask}
                  className="flex-1 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-500 to-purple-600 text-white hover:shadow-lg transition-all"
                >
                  Adicionar Tarefa
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE EDIÇÃO DE TAREFA */}
      {showEditTaskModal && editingTask && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 max-w-md w-full shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">Editar Tarefa</h3>
              <button
                onClick={() => {
                  setShowEditTaskModal(false);
                  setEditingTask(null);
                }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Título da Tarefa *
                </label>
                <input
                  type="text"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                  placeholder="Ex: Reunião com equipe"
                  className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Descrição (opcional)
                </label>
                <textarea
                  value={taskForm.description}
                  onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                  placeholder="Detalhes adicionais..."
                  rows={2}
                  className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Hora
                  </label>
                  <select
                    value={taskForm.hour}
                    onChange={(e) => setTaskForm({ ...taskForm, hour: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  >
                    {Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0')).map(h => (
                      <option key={h} value={h}>{h}h</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Minuto
                  </label>
                  <select
                    value={taskForm.minute}
                    onChange={(e) => setTaskForm({ ...taskForm, minute: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  >
                    {[0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map(m => (
                      <option key={m} value={m.toString().padStart(2, '0')}>{m}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Prioridade
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['low', 'medium', 'high'] as const).map(priority => (
                    <button
                      key={priority}
                      onClick={() => setTaskForm({ ...taskForm, priority })}
                      className={`py-2 rounded-lg font-medium text-sm transition-all ${
                        taskForm.priority === priority
                          ? priority === 'high'
                            ? 'bg-red-500 text-white shadow-lg'
                            : priority === 'medium'
                            ? 'bg-yellow-500 text-white shadow-lg'
                            : 'bg-green-500 text-white shadow-lg'
                          : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                      }`}
                    >
                      {priority === 'high' ? 'Alta' : priority === 'medium' ? 'Média' : 'Baixa'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={taskForm.linkToSchedule}
                    onChange={(e) => setTaskForm({ ...taskForm, linkToSchedule: e.target.checked })}
                    className="w-4 h-4 text-purple-600 rounded focus:ring-purple-500"
                  />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Vincular à agenda semanal
                  </span>
                </label>

                {taskForm.linkToSchedule && (
                  <div className="mt-3 pl-6">
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      A tarefa será automaticamente alocada no <strong>dia atual</strong> às <strong>{taskForm.hour}:{taskForm.minute}</strong> na agenda semanal.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => {
                    setShowEditTaskModal(false);
                    setEditingTask(null);
                  }}
                  className="flex-1 px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={updateTask}
                  className="flex-1 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-500 to-purple-600 text-white hover:shadow-lg transition-all"
                >
                  Salvar Alterações
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE ATIVIDADE SEMANAL */}
      {showScheduleModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 max-w-md w-full shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                Nova Atividade
              </h3>
              <button
                onClick={() => setShowScheduleModal(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Atividade
                </label>
                <input
                  type="text"
                  value={scheduleForm.activity}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, activity: e.target.value })}
                  placeholder="Ex: Treino na academia"
                  className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  Dias da Semana *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {DAYS_OF_WEEK.map(day => (
                    <button
                      key={day}
                      onClick={() => toggleDaySelection(day)}
                      className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                        scheduleForm.selectedDays.includes(day)
                          ? 'bg-gradient-to-r from-indigo-500 to-indigo-600 text-white shadow-lg'
                          : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                      }`}
                    >
                      {day}
                    </button>
                  ))}
                </div>
                {scheduleForm.selectedDays.length > 0 && (
                  <p className="text-xs text-indigo-600 dark:text-indigo-400 mt-2">
                    {scheduleForm.selectedDays.length} dia(s) selecionado(s)
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Hora
                  </label>
                  <select
                    value={scheduleForm.hour}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, hour: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  >
                    {Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0')).map(h => (
                      <option key={h} value={h}>{h}h</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Minuto
                  </label>
                  <select
                    value={scheduleForm.minute}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, minute: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  >
                    {[0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map(m => (
                      <option key={m} value={m.toString().padStart(2, '0')}>{m}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={scheduleForm.createTask}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, createTask: e.target.checked })}
                    className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
                  />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Criar tarefa diária vinculada
                  </span>
                </label>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 ml-6">
                  A atividade aparecerá também nas tarefas diárias
                </p>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => setShowScheduleModal(false)}
                  className="flex-1 px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={addScheduleActivity}
                  disabled={scheduleForm.selectedDays.length === 0}
                  className="flex-1 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-indigo-600 text-white hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Adicionar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE HÁBITO */}
      {showHabitModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 max-w-md w-full shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">Novo Hábito</h3>
              <button
                onClick={() => setShowHabitModal(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Nome do Hábito *
                </label>
                <input
                  type="text"
                  value={habitForm.name}
                  onChange={(e) => setHabitForm({ ...habitForm, name: e.target.value })}
                  placeholder="Ex: Meditar"
                  className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Descrição (opcional)
                </label>
                <textarea
                  value={habitForm.description}
                  onChange={(e) => setHabitForm({ ...habitForm, description: e.target.value })}
                  placeholder="Detalhes sobre o hábito..."
                  rows={2}
                  className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Frequência
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setHabitForm({ ...habitForm, frequency: 'daily' })}
                    className={`py-2 rounded-lg font-medium text-sm transition-all ${
                      habitForm.frequency === 'daily'
                        ? 'bg-blue-500 text-white shadow-lg'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                    }`}
                  >
                    Diário
                  </button>
                  <button
                    onClick={() => setHabitForm({ ...habitForm, frequency: 'weekly' })}
                    className={`py-2 rounded-lg font-medium text-sm transition-all ${
                      habitForm.frequency === 'weekly'
                        ? 'bg-purple-500 text-white shadow-lg'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                    }`}
                  >
                    Semanal
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Cor
                </label>
                <div className="grid grid-cols-6 gap-2">
                  {['#8B5CF6', '#EC4899', '#F59E0B', '#10B981', '#3B82F6', '#EF4444'].map(color => (
                    <button
                      key={color}
                      onClick={() => setHabitForm({ ...habitForm, color })}
                      className={`w-10 h-10 rounded-lg transition-all ${
                        habitForm.color === color ? 'ring-4 ring-gray-300 dark:ring-gray-600 scale-110' : 'hover:scale-105'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => setShowHabitModal(false)}
                  className="flex-1 px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={addHabit}
                  className="flex-1 px-4 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 text-white hover:shadow-lg transition-all"
                >
                  Adicionar Hábito
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE META */}
      {showGoalModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 max-w-md w-full shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">Nova Meta</h3>
              <button
                onClick={() => setShowGoalModal(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Título da Meta *
                </label>
                <input
                  type="text"
                  value={goalForm.title}
                  onChange={(e) => setGoalForm({ ...goalForm, title: e.target.value })}
                  placeholder="Ex: Ler 12 livros"
                  className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Descrição (opcional)
                </label>
                <textarea
                  value={goalForm.description}
                  onChange={(e) => setGoalForm({ ...goalForm, description: e.target.value })}
                  placeholder="Detalhes sobre a meta..."
                  rows={2}
                  className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Valor Atual
                  </label>
                  <input
                    type="number"
                    value={goalForm.currentValue}
                    onChange={(e) => setGoalForm({ ...goalForm, currentValue: parseFloat(e.target.value) || 0 })}
                    className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Valor Alvo *
                  </label>
                  <input
                    type="number"
                    value={goalForm.targetValue}
                    onChange={(e) => setGoalForm({ ...goalForm, targetValue: parseFloat(e.target.value) || 0 })}
                    className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Unidade *
                </label>
                <input
                  type="text"
                  value={goalForm.unit}
                  onChange={(e) => setGoalForm({ ...goalForm, unit: e.target.value })}
                  placeholder="Ex: livros, kg, km"
                  className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Prazo (opcional)
                </label>
                <input
                  type="date"
                  value={goalForm.deadline}
                  onChange={(e) => setGoalForm({ ...goalForm, deadline: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Cor
                </label>
                <div className="grid grid-cols-6 gap-2">
                  {['#10B981', '#3B82F6', '#8B5CF6', '#F59E0B', '#EC4899', '#EF4444'].map(color => (
                    <button
                      key={color}
                      onClick={() => setGoalForm({ ...goalForm, color })}
                      className={`w-10 h-10 rounded-lg transition-all ${
                        goalForm.color === color ? 'ring-4 ring-gray-300 dark:ring-gray-600 scale-110' : 'hover:scale-105'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => setShowGoalModal(false)}
                  className="flex-1 px-4 py-2 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={addGoal}
                  className="flex-1 px-4 py-2 rounded-xl bg-gradient-to-r from-green-500 to-green-600 text-white hover:shadow-lg transition-all"
                >
                  Adicionar Meta
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
