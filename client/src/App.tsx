import { useState } from 'react';
import { Header } from './components/layout/Header';
import type { NavTab } from './components/layout/Header';
import { OverviewPage } from './pages/OverviewPage';
import { TeamPage } from './pages/TeamPage';
import { TasksPage } from './pages/TasksPage';
import { AIPage } from './pages/AIPage';
import { RebalancePage } from './pages/RebalancePage';
import { SimulationsPage } from './pages/SimulationsPage';

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col font-sans">
      {/* Navigation Header */}
      <Header activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'overview' && (
          <OverviewPage
            onNavigateTab={setActiveTab}
            onNavigateToTeam={() => setActiveTab('team')}
            onNavigateToTasks={() => setActiveTab('tasks')}
          />
        )}
        {activeTab === 'team' && <TeamPage />}
        {activeTab === 'tasks' && <TasksPage />}
        {activeTab === 'ai' && <AIPage onNavigateTab={setActiveTab} />}
        {activeTab === 'rebalance' && <RebalancePage onNavigateTab={setActiveTab} />}
        {activeTab === 'simulations' && <SimulationsPage onNavigateTab={setActiveTab} />}
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-[#E2E8F0] bg-white py-4 px-6 lg:px-8 text-center text-xs text-[#64748B]">
        BALANCE.AI &copy; {new Date().getFullYear()} — AI-Powered Workload Intelligence & Rebalancing Application
      </footer>
    </div>
  );
}

export default App;
