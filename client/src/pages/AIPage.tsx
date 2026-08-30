import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Send,
  RefreshCw,
  Terminal,
  ArrowRight,
  ShieldAlert,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Bot,
  Zap,
  HelpCircle,
} from 'lucide-react';
import { aiApi } from '../services/aiApi';
import type { AIResponsePayload } from '../types/ai';
import type { NavTab } from '../components/layout/Header';

interface AIPageProps {
  onNavigateTab: (tab: NavTab) => void;
}

const PRESET_PROMPTS = [
  'Who is overloaded and why?',
  'How can we rebalance the workload?',
  'What happens if Rahul becomes unavailable?',
  'Which tasks are at critical delivery risk?',
  'Can the team meet our upcoming deadlines?',
  'Find reassignment candidates for high-risk deliverables',
];

export const AIPage: React.FC<AIPageProps> = ({ onNavigateTab }) => {
  const [question, setQuestion] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [conversation, setConversation] = useState<AIResponsePayload[]>([]);
  const [expandedTools, setExpandedTools] = useState<Record<number, boolean>>({});

  const conversationEndRef = useRef<HTMLDivElement>(null);

  // Auto-run initial query if conversation is empty
  useEffect(() => {
    if (conversation.length === 0) {
      handleAsk('Who is overloaded and why?');
    }
  }, []);

  useEffect(() => {
    conversationEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation, loading]);

  const handleAsk = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed || loading) return;

    setLoading(true);
    setError(null);
    try {
      const response = await aiApi.askQuestion(trimmed);
      setConversation((prev) => [...prev, response]);
      setQuestion('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const toggleTools = (index: number) => {
    setExpandedTools((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const formatMarkdown = (text: string) => {
    // Clean formatted rendering for Markdown headers, tables, bold, lists
    const lines = text.split('\n');
    const elements: React.ReactNode[] = [];
    let inTable = false;
    let tableHeader: string[] = [];
    let tableRows: string[][] = [];

    const flushTable = () => {
      if (inTable && tableRows.length > 0) {
        elements.push(
          <div key={`table-${elements.length}`} className="my-3 overflow-x-auto rounded-lg border border-[#E2E8F0] shadow-xs">
            <table className="w-full text-left text-xs border-collapse">
              {tableHeader.length > 0 && (
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0]">
                    {tableHeader.map((h, i) => (
                      <th key={i} className="py-2 px-3 font-semibold text-[#475569]">
                        {h.trim().replace(/\*\*/g, '')}
                      </th>
                    ))}
                  </tr>
                </thead>
              )}
              <tbody className="divide-y divide-[#E2E8F0]">
                {tableRows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-[#F8FAFC]/50">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="py-2 px-3 text-[#334155]">
                        {cell.trim().replace(/\*\*/g, '')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        tableHeader = [];
        tableRows = [];
        inTable = false;
      }
    };

    lines.forEach((line, idx) => {
      const trimmed = line.trim();

      // Check table row
      if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
        const cells = trimmed
          .split('|')
          .slice(1, -1)
          .map((c) => c.trim());

        // Skip divider line like | :--- | :--- |
        if (cells.every((c) => c.match(/^:?-+:?$/))) {
          inTable = true;
          return;
        }

        if (!inTable) {
          tableHeader = cells;
          inTable = true;
        } else {
          tableRows.push(cells);
        }
        return;
      } else if (inTable) {
        flushTable();
      }

      if (trimmed.startsWith('### ')) {
        elements.push(
          <h3 key={idx} className="text-sm sm:text-base font-bold text-[#0F172A] mt-3 mb-1.5 flex items-center space-x-1.5">
            <span>{trimmed.replace('### ', '')}</span>
          </h3>
        );
      } else if (trimmed.startsWith('#### ')) {
        elements.push(
          <h4 key={idx} className="text-xs sm:text-sm font-semibold text-[#1E293B] mt-2.5 mb-1 text-slate-800">
            {trimmed.replace('#### ', '')}
          </h4>
        );
      } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        const cleanContent = trimmed.substring(2);
        elements.push(
          <div key={idx} className="flex items-start space-x-2 my-1 text-xs text-[#334155] leading-relaxed pl-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB] mt-1.5 flex-shrink-0"></span>
            <span>
              {cleanContent.split('**').map((part, pIdx) =>
                pIdx % 2 === 1 ? <strong key={pIdx} className="font-semibold text-[#0F172A]">{part}</strong> : part
              )}
            </span>
          </div>
        );
      } else if (trimmed.match(/^\d+\.\s/)) {
        elements.push(
          <div key={idx} className="my-1.5 text-xs text-[#334155] leading-relaxed pl-2 bg-[#F8FAFC] p-2.5 rounded-lg border border-[#E2E8F0]">
            {trimmed.split('**').map((part, pIdx) =>
              pIdx % 2 === 1 ? <strong key={pIdx} className="font-semibold text-[#0F172A]">{part}</strong> : part
            )}
          </div>
        );
      } else if (trimmed.length > 0) {
        elements.push(
          <p key={idx} className="text-xs sm:text-sm text-[#334155] my-1 leading-relaxed">
            {trimmed.split('**').map((part, pIdx) =>
              pIdx % 2 === 1 ? <strong key={pIdx} className="font-semibold text-[#0F172A]">{part}</strong> : part
            )}
          </p>
        );
      }
    });

    flushTable();
    return elements;
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-white rounded-xl p-6 sm:p-7 border border-[#E2E8F0] shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-[#2563EB] animate-pulse"></span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                Gemini Reasoning Core & Backend Engine
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight flex items-center space-x-2">
              <Sparkles className="w-6 h-6 text-[#2563EB]" />
              <span>Ask BALANCE.AI</span>
            </h2>
            <p className="text-[#64748B] text-xs sm:text-sm max-w-2xl leading-relaxed">
              Ask manager questions in natural language. The AI reasons over real calculated workload data, assesses delivery risks, and proposes feasible task reallocations.
            </p>
          </div>

          <div className="flex items-center space-x-2 self-start sm:self-auto">
            <span className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-[#EFF6FF] text-[#2563EB] border border-[#DBEAFE] text-xs font-semibold">
              <Terminal className="w-3.5 h-3.5" />
              <span>7 Agent Tools Active</span>
            </span>
          </div>
        </div>
      </div>

      {/* Preset Prompt Suggestions */}
      <div className="space-y-2">
        <div className="flex items-center space-x-1.5 text-xs font-semibold text-[#64748B]">
          <HelpCircle className="w-3.5 h-3.5 text-[#2563EB]" />
          <span>Quick Manager Inquiries:</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESET_PROMPTS.map((prompt, idx) => (
            <button
              key={idx}
              onClick={() => handleAsk(prompt)}
              disabled={loading}
              className="text-xs px-3 py-1.5 rounded-lg bg-white border border-[#E2E8F0] text-[#334155] hover:border-[#2563EB] hover:text-[#2563EB] hover:bg-[#EFF6FF]/40 transition-colors shadow-xs text-left disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Main Conversation Feed */}
      <div className="space-y-4">
        {conversation.map((entry, idx) => {
          const isToolsExpanded = expandedTools[idx] !== false; // expanded by default
          return (
            <div key={idx} className="space-y-3 animate-in fade-in slide-in-from-bottom-2 duration-300">
              {/* User Question */}
              <div className="flex items-start justify-end space-x-2.5">
                <div className="max-w-xl bg-[#0F172A] text-white px-4 py-2.5 rounded-2xl rounded-tr-sm text-xs sm:text-sm font-medium shadow-xs">
                  {entry.question}
                </div>
              </div>

              {/* AI Agent Response Container */}
              <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 sm:p-6 shadow-xs space-y-4">
                {/* Agent Header & Tools Badge */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
                  <div className="flex items-center space-x-2">
                    <div className="w-7 h-7 rounded-lg bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center text-[#2563EB]">
                      <Bot className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-[#0F172A]">BALANCE.AI Analysis</h4>
                      <span className="text-[10px] text-[#64748B]">
                        {entry.engine === 'gemini-live' ? 'Gemini 1.5 Live Tool Reasoning' : 'Deterministic Workload Engine'}
                      </span>
                    </div>
                  </div>

                  {/* Tools Executed Toggle */}
                  {entry.toolsExecuted && entry.toolsExecuted.length > 0 && (
                    <button
                      onClick={() => toggleTools(idx)}
                      className="inline-flex items-center space-x-1.5 text-[11px] font-medium px-2.5 py-1 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] text-[#475569] hover:bg-[#F1F5F9] transition-colors"
                    >
                      <Terminal className="w-3 h-3 text-[#2563EB]" />
                      <span>{entry.toolsExecuted.length} Tool(s) Executed</span>
                      {isToolsExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </button>
                  )}
                </div>

                {/* Collapsible Tool Execution Drawer */}
                {isToolsExpanded && entry.toolsExecuted && entry.toolsExecuted.length > 0 && (
                  <div className="bg-[#F8FAFC] rounded-lg border border-[#E2E8F0] p-3 space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                      Deterministic Backend Tool Invocations:
                    </p>
                    <div className="space-y-1.5">
                      {entry.toolsExecuted.map((tool, tIdx) => (
                        <div
                          key={tIdx}
                          className="bg-white p-2.5 rounded border border-[#E2E8F0] text-[11px] space-y-1 font-mono text-[#334155]"
                        >
                          <div className="flex items-center justify-between text-[#2563EB] font-semibold">
                            <span>tool: {tool.toolName}()</span>
                            <span className="text-[10px] text-[#94A3B8] font-sans">
                              {new Date(tool.timestamp).toLocaleTimeString()}
                            </span>
                          </div>
                          <p className="font-sans text-xs text-[#475569]">{tool.resultSummary}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Formatted Markdown Answer */}
                <div className="prose prose-sm max-w-none text-[#334155] space-y-2">
                  {formatMarkdown(entry.answer)}
                </div>

                {/* Contextual Action Buttons */}
                {entry.suggestedActions && entry.suggestedActions.length > 0 && (
                  <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap gap-2">
                    {entry.suggestedActions.map((action, aIdx) => (
                      <button
                        key={aIdx}
                        onClick={() => onNavigateTab(action.targetTab as NavTab)}
                        className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-[#EFF6FF] border border-[#DBEAFE] text-[#2563EB] text-xs font-semibold hover:bg-[#DBEAFE] transition-colors shadow-xs"
                      >
                        <span>{action.label}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Loading Spinner during analysis */}
        {loading && (
          <div className="bg-white rounded-xl border border-[#E2E8F0] p-6 shadow-xs flex items-center space-x-3 text-xs text-[#64748B] animate-pulse">
            <RefreshCw className="w-4 h-4 animate-spin text-[#2563EB]" />
            <span>Consulting deterministic workload engine and formulating AI response...</span>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-[#DC2626] text-xs flex items-start space-x-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Inquiry Processing Error</p>
              <p className="mt-0.5">{error}</p>
            </div>
          </div>
        )}

        <div ref={conversationEndRef} />
      </div>

      {/* Fixed / Bottom Input Bar */}
      <div className="bg-white rounded-xl border border-[#E2E8F0] p-3 sm:p-4 shadow-xs sticky bottom-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk(question);
          }}
          className="flex items-center space-x-2"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask anything (e.g. 'Who is overloaded?', 'How can we rebalance?', 'What if Rahul is unavailable?')..."
            disabled={loading}
            className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-xs sm:text-sm text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] disabled:bg-[#F1F5F9]"
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="inline-flex items-center space-x-1.5 px-4 py-2.5 rounded-lg bg-[#2563EB] text-white text-xs sm:text-sm font-semibold hover:bg-[#1D4ED8] transition-colors disabled:opacity-50 shadow-xs flex-shrink-0"
          >
            <span>Ask</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
};
