'use client';

import React, { useState } from 'react';
import { useFinance } from '@/context/FinanceContext';
import { formatCurrency } from '@/lib/constants';
import {
  Plus, Pencil, Trash2, X,
  Laptop, Shield, Plane, Smartphone, Home, Car,
  Briefcase, GraduationCap, Gem, Gamepad2, Wallet, Target
} from 'lucide-react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { SavingsGoal } from '@/types';

const ICON_REGISTRY: Record<string, React.ElementType> = {
  laptop: Laptop,
  shield: Shield,
  plane: Plane,
  smartphone: Smartphone,
  home: Home,
  car: Car,
  briefcase: Briefcase,
  'graduation-cap': GraduationCap,
  gem: Gem,
  gamepad: Gamepad2,
  wallet: Wallet,
  target: Target,
};

const AVAILABLE_ICONS = [
  'laptop', 'shield', 'plane', 'smartphone',
  'home', 'car', 'briefcase', 'graduation-cap',
  'gem', 'gamepad', 'wallet', 'target'
];

function renderGoalIcon(iconName: string) {
  const Icon = ICON_REGISTRY[iconName] || Target;
  return <Icon size={20} className="text-foreground" />;
}

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  targetAmount: z.preprocess((v) => Number(v), z.number().positive()),
  currentAmount: z.preprocess((v) => Number(v), z.number().min(0)),
  deadline: z.string().min(1, 'Deadline is required'),
  icon: z.string().min(1),
});
type FormData = z.infer<typeof schema>;

function generateId() { return Math.random().toString(36).substring(2, 11); }

function GoalForm({ goal, onClose }: { goal?: SavingsGoal | null; onClose: () => void }) {
  const { dispatch } = useFinance();
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: {
      name: goal?.name ?? '',
      targetAmount: goal?.targetAmount ?? 0,
      currentAmount: goal?.currentAmount ?? 0,
      deadline: goal?.deadline?.split('T')[0] ?? '',
      icon: goal?.icon ?? 'target',
    },
  });
  const selectedIcon = watch('icon');

  const onSubmit = (data: FormData) => {
    const g: SavingsGoal = { id: goal?.id ?? generateId(), ...data };
    dispatch({ type: goal ? 'UPDATE_GOAL' : 'ADD_GOAL', payload: g });
    onClose();
  };

  return (
    <>
      <div className="overlay" onClick={onClose} />
      <div className="modal p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold text-foreground">{goal ? 'Edit Savings Goal' : 'New Savings Goal'}</h2>
          <button onClick={onClose} className="p-1.5 rounded hover:bg-secondary text-muted-foreground"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">Category Marker</label>
            <div className="flex gap-2 flex-wrap">
              {AVAILABLE_ICONS.map((ico) => {
                const IconComponent = ICON_REGISTRY[ico];
                const isSelected = selectedIcon === ico;
                return (
                  <button
                    key={ico}
                    type="button"
                    onClick={() => setValue('icon', ico)}
                    className={`w-9 h-9 rounded flex items-center justify-center border transition-colors ${
                      isSelected
                        ? 'border-primary bg-secondary text-foreground'
                        : 'border-border text-muted-foreground hover:bg-secondary hover:text-foreground'
                    }`}
                  >
                    <IconComponent size={16} />
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">Goal Description</label>
            <input {...register('name')} className="input" placeholder="e.g. MacBook Pro, Emergency Reserve" />
            {errors.name && <p className="text-xs text-destructive mt-1">Required</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-foreground mb-1.5">Target (Rp)</label>
              <input {...register('targetAmount')} type="number" className="input tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-medium text-foreground mb-1.5">Currently Saved (Rp)</label>
              <input {...register('currentAmount')} type="number" className="input tabular-nums" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-foreground mb-1.5">Target Date</label>
            <input {...register('deadline')} type="date" className="input" />
          </div>
          <div className="flex gap-2.5 pt-2">
            <button type="button" onClick={onClose} className="btn btn-secondary flex-1">Cancel</button>
            <button type="submit" className="btn btn-primary flex-1">{goal ? 'Save Changes' : 'Create Goal'}</button>
          </div>
        </form>
      </div>
    </>
  );
}

export default function GoalsPage() {
  const { state, dispatch } = useFinance();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<SavingsGoal | null>(null);

  const handleDelete = (id: string) => {
    if (confirm('Delete this goal record?')) dispatch({ type: 'DELETE_GOAL', payload: id });
  };

  return (
    <div className="space-y-6 max-w-[1520px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-border">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">Savings Goals</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">Fund reserves and planned capital purchases</p>
        </div>
        <button onClick={() => { setEditing(null); setShowForm(true); }} className="btn btn-primary self-start sm:self-auto">
          <Plus size={15} /> Add Goal
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {state.goals.map((goal) => {
          const pct = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));
          const remaining = goal.targetAmount - goal.currentAmount;
          const daysLeft = Math.ceil((new Date(goal.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24));

          return (
            <div key={goal.id} className="card p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between mb-3">
                  <div className="w-9 h-9 rounded bg-secondary flex items-center justify-center border border-border">
                    {renderGoalIcon(goal.icon)}
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => { setEditing(goal); setShowForm(true); }}
                      className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground"
                      title="Edit"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      onClick={() => handleDelete(goal.id)}
                      className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-destructive"
                      title="Delete"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                <h2 className="text-sm font-semibold text-foreground mb-3">{goal.name}</h2>

                {/* Progress bar instead of complex rotated svg ring */}
                <div className="space-y-1.5 mb-4">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Allocation</span>
                    <span className="font-semibold text-foreground tabular-nums">{pct}%</span>
                  </div>
                  <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#1d5fbf] rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="space-y-2 text-xs border-t border-border pt-3">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Accumulated</span>
                    <span className="font-medium text-foreground tabular-nums">{formatCurrency(goal.currentAmount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Target Capital</span>
                    <span className="font-medium text-foreground tabular-nums">{formatCurrency(goal.targetAmount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Balance Required</span>
                    <span className="font-medium text-foreground tabular-nums">{formatCurrency(remaining)}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-[11px]">
                <span className="text-muted-foreground">Maturity Date</span>
                <span className={`font-medium tabular-nums ${daysLeft < 30 ? 'text-destructive' : 'text-muted-foreground'}`}>
                  {daysLeft > 0 ? `${daysLeft} days remaining` : 'Matured'}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {showForm && <GoalForm goal={editing} onClose={() => setShowForm(false)} />}
    </div>
  );
}
