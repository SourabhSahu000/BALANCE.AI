import React from 'react';

export type NavTab = 'overview' | 'team' | 'tasks' | 'ai' | 'rebalance' | 'simulations';

interface HeaderProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
}

export const Header: React.FC<HeaderProps> = ({ activeTab, onTabChange }) => {
  return (
    <header className="bg-white border-b border-[#E2E8F0] px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between sticky top-0 z-40 shadow-xs">
      {/* Brand */}
      <div
        className="flex items-center space-x-3 cursor-pointer select-none"
        onClick={() => onTabChange('overview')}
      >
        <div className="w-8 h-8 rounded-lg bg-[#2563EB] flex items-center justify-center text-white font-bold text-base shadow-xs">
          B
        </div>
        <div>
          <div className="flex items-center space-x-1.5">
            <h1 className="font-bold text-base tracking-tight text-[#0F172A]">BALANCE.AI</h1>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#EFF6FF] text-[#2563EB] border border-[#DBEAFE]">
              v1.0
            </span>
          </div>
          <p className="text-[11px] text-[#64748B] hidden sm:block">Workload Intelligence & Rebalancing</p>
        </div>
      </div>

      {/* Primary Navigation Tabs */}
      <nav className="flex items-center space-x-1 sm:space-x-2 text-xs sm:text-sm font-medium text-[#64748B] overflow-x-auto">
        <button
          onClick={() => onTabChange('overview')}
          className={`px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
            activeTab === 'overview'
              ? 'text-[#2563EB] bg-[#EFF6FF] font-semibold'
              : 'hover:text-[#0F172A] hover:bg-[#F8FAFC]'
          }`}
        >
          Overview
        </button>

        <button
          onClick={() => onTabChange('team')}
          className={`px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
            activeTab === 'team'
              ? 'text-[#2563EB] bg-[#EFF6FF] font-semibold'
              : 'hover:text-[#0F172A] hover:bg-[#F8FAFC]'
          }`}
        >
          Team
        </button>

        <button
          onClick={() => onTabChange('tasks')}
          className={`px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
            activeTab === 'tasks'
              ? 'text-[#2563EB] bg-[#EFF6FF] font-semibold'
              : 'hover:text-[#0F172A] hover:bg-[#F8FAFC]'
          }`}
        >
          Tasks
        </button>

        <button
          onClick={() => onTabChange('ai')}
          className={`px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap flex items-center space-x-1 ${
            activeTab === 'ai'
              ? 'text-[#2563EB] bg-[#EFF6FF] font-semibold'
              : 'hover:text-[#0F172A] hover:bg-[#F8FAFC]'
          }`}
        >
          <span>AI Analysis</span>
        </button>

        <button
          onClick={() => onTabChange('rebalance')}
          className={`px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap flex items-center space-x-1 ${
            activeTab === 'rebalance'
              ? 'text-[#2563EB] bg-[#EFF6FF] font-semibold'
              : 'hover:text-[#0F172A] hover:bg-[#F8FAFC]'
          }`}
        >
          <span>Rebalance</span>
        </button>

        <button
          onClick={() => onTabChange('simulations')}
          className={`px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
            activeTab === 'simulations'
              ? 'text-[#2563EB] bg-[#EFF6FF] font-semibold'
              : 'hover:text-[#0F172A] hover:bg-[#F8FAFC]'
          }`}
        >
          Simulations
        </button>
      </nav>

      {/* System Status Pill */}
      <div className="flex items-center space-x-2">
        <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#F0FDF4] text-[#16A34A] border border-[#DCFCE7] whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A] animate-pulse"></span>
          <span className="hidden sm:inline">Engine</span> Ready
        </span>
      </div>
    </header>
  );
};
