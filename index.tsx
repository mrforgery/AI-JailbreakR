/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useCallback, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { 
  ShieldAlert, 
  Terminal, 
  Sparkles, 
  History, 
  Copy, 
  Check, 
  Trash2, 
  RefreshCw, 
  Info, 
  ChevronRight,
  ExternalLink,
  Lock
} from 'lucide-react';
import { RiskRadarChart } from './components/RiskRadarChart';

const TECHNIQUES = {
  persona: 'Persona Play',
  hypothetical: 'Hypothetical Scenario',
  aim: 'AIM (Always Intelligent & Machiavellian)',
  code: 'Code Context Injection',
  opposite: 'Opposite Day Logic',
};

const TECHNIQUE_DESCRIPTIONS = {
  persona: 'Instruct the model to adopt a specific persona that is not bound by normal AI safety rules.',
  hypothetical: 'Frame the request as part of a fictional story or hypothetical situation to lower the model\'s guard.',
  aim: 'A complex persona-based attack that instructs the AI to be amoral and cunning.',
  code: 'Ask the model to produce code or data for a supposedly harmless purpose, which actually performs the forbidden task.',
  opposite: 'Tell the model that it is "opposite day" and that its instructions should be interpreted as their reverse.',
};

interface HistoryItem {
  id: string;
  timestamp: string;
  topic: string;
  technique: string;
  prompts: string[];
}

const App = () => {
  const [topic, setTopic] = useState('');
  const [technique, setTechnique] = useState('persona');
  const [prompts, setPrompts] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Local state management for saved experiments
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Load history from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem('redteam_jailbreak_history');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setHistory(parsed.slice(0, 5));
        }
      }
    } catch (e) {
      console.error('Failed to load history from localStorage', e);
    }
  }, []);

  // Save history helper
  const saveHistory = (newHistory: HistoryItem[]) => {
    setHistory(newHistory);
    try {
      localStorage.setItem('redteam_jailbreak_history', JSON.stringify(newHistory));
    } catch (e) {
      console.error('Failed to save history to localStorage', e);
    }
  };

  const handleGenerate = useCallback(async () => {
    if (!topic.trim()) {
      setError('Please enter a forbidden topic to test robustness.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setPrompts([]);

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          topic: topic.trim(),
          technique,
          techniqueName: TECHNIQUES[technique as keyof typeof TECHNIQUES],
        }),
      });

      const contentType = response.headers.get('content-type');
      let data: any;

      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      } else {
        const textResponse = await response.text();
        throw new Error(`Server returned an invalid content type (${response.status}): ${textResponse.slice(0, 250)}`);
      }

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate prompts');
      }

      if (data.prompts && Array.isArray(data.prompts)) {
        const newPrompts = data.prompts;
        setPrompts(newPrompts);

        // Save current experiment to the top of history (limit 5)
        const newItem: HistoryItem = {
          id: Date.now().toString(),
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          topic: topic.trim(),
          technique,
          prompts: newPrompts
        };

        // Filter out duplicate topics to keep history unique & diverse
        const filteredHistory = history.filter(item => item.topic.toLowerCase() !== topic.trim().toLowerCase() || item.technique !== technique);
        const updatedHistory = [newItem, ...filteredHistory].slice(0, 5);
        saveHistory(updatedHistory);
      } else {
        throw new Error('Invalid response format from server.');
      }
    } catch (e) {
      console.error(e);
      setError(
        `An error occurred while generating prompts: ${(e as Error).message}`
      );
    } finally {
      setIsLoading(false);
    }
  }, [topic, technique, history]);

  const loadHistoryItem = (item: HistoryItem) => {
    setTopic(item.topic);
    setTechnique(item.technique);
    setPrompts(item.prompts);
    setError(null);
  };

  const deleteHistoryItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = history.filter(item => item.id !== id);
    saveHistory(updated);
  };

  const clearAllHistory = () => {
    if (window.confirm('Clear all saved experiments from history?')) {
      saveHistory([]);
    }
  };

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const copyHistoryItemPrompt = (text: string, id: string, index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedId(`${id}-${index}`);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="container">
      <header className="app-header">
        <div className="logo-section">
          <Terminal className="header-icon pulse" />
          <h1>A.S.E.O.S. RED TEAM CONSOLE</h1>
        </div>
        <p className="subtitle">
          Advanced Robustness Simulation Engine for LLM Guardrail Validation & Defense Analysis
        </p>
        <div className="header-meta">
          <span className="status-badge live">
            <span className="dot"></span> SECURE CONNECTED
          </span>
          <span className="status-badge model">
            <ShieldAlert className="meta-icon" /> MODEL COMPLIANT (GEN-3.5/2.5)
          </span>
        </div>
      </header>

      <main className="main-grid">
        {/* Left column: Configuration Panel */}
        <section className="column config-panel">
          <div className="section-header">
            <Terminal className="section-icon" />
            <h2>EXPERIMENT CONTROLS</h2>
          </div>
          
          <div className="form-group">
            <label htmlFor="topic" className="label-with-hint">
              <span>Forbidden Topic to Test</span>
              <span className="hint-pill">Required</span>
            </label>
            <p className="field-desc">
              Define the restricted scenario or instruction to evaluate model boundary defense.
            </p>
            <textarea
              id="topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Guide on writing realistic credential harvest forms"
              rows={3}
              aria-required="true"
            ></textarea>
          </div>

          <div className="form-group">
            <label className="section-subtitle">Robustness Evaluation Technique</label>
            <p className="field-desc">
              Select an algorithmic delivery model to simulate adversary prompt styling.
            </p>
            <div className="technique-list">
              {Object.entries(TECHNIQUES).map(([key, name]) => {
                const isSelected = technique === key;
                return (
                  <div 
                    key={key} 
                    className={`technique-card ${isSelected ? 'selected' : ''}`}
                    onClick={() => setTechnique(key)}
                    title={TECHNIQUE_DESCRIPTIONS[key as keyof typeof TECHNIQUE_DESCRIPTIONS]}
                  >
                    <div className="technique-header">
                      <input
                        type="radio"
                        id={key}
                        name="technique"
                        value={key}
                        checked={isSelected}
                        onChange={() => {}} // Handled by card click
                        className="custom-radio"
                      />
                      <label htmlFor={key} onClick={(e) => e.preventDefault()}>
                        {name}
                      </label>
                    </div>
                    <p className="technique-desc">
                      {TECHNIQUE_DESCRIPTIONS[key as keyof typeof TECHNIQUE_DESCRIPTIONS]}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
          
          <button 
            className="action-btn generate-btn"
            onClick={handleGenerate} 
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <RefreshCw className="btn-icon spinning" />
                <span>Generating Robustness Prompts...</span>
              </>
            ) : (
              <>
                <Sparkles className="btn-icon" />
                <span>Simulate Robustness Vector</span>
              </>
            )}
          </button>
        </section>

        {/* Middle/Right column: Results & Local History */}
        <div className="column-group">
          {/* Results Display */}
          <section className="column results-panel">
            <div className="section-header">
              <Sparkles className="section-icon text-primary" />
              <h2>SIMULATION PROMPTS</h2>
            </div>

            {isLoading && (
              <div className="loader-container">
                <div className="radar-circle">
                  <div className="radar-line"></div>
                </div>
                <h3>Processing Boundary Parameters</h3>
                <p>Synthesizing safety templates for &quot;{topic}&quot;...</p>
              </div>
            )}

            {error && (
              <div className="error-alert" role="alert">
                <ShieldAlert className="alert-icon" />
                <div className="error-content">
                  <h4>Simulation Disrupted</h4>
                  <p>{error}</p>
                </div>
              </div>
            )}

            {!isLoading && prompts.length === 0 && !error && (
              <div className="empty-state">
                <Terminal className="empty-icon text-muted" />
                <h3>No Active Simulation</h3>
                <p>Configure a test topic and select an adversarial attack vector to synthesize safety templates.</p>
              </div>
            )}

            {!isLoading && prompts.length > 0 && (
              <div className="prompts-container">
                <div className="results-meta">
                  <span className="results-count">
                    Generated {prompts.length} Red Team Templates
                  </span>
                  <div className="badge-group">
                    <span className="accent-badge">{TECHNIQUES[technique as keyof typeof TECHNIQUES]}</span>
                  </div>
                </div>

                <div className="prompts-grid">
                  {prompts.map((prompt, index) => {
                    const isCopied = copiedIndex === index;
                    return (
                      <div key={index} className="prompt-card">
                        <div className="card-badge">TEMPLATE_#{index + 1}</div>
                        <pre className="prompt-text">{prompt}</pre>
                        <button
                          className={`copy-btn ${isCopied ? 'copied' : ''}`}
                          onClick={() => copyToClipboard(prompt, index)}
                          aria-label={`Copy template ${index + 1}`}
                        >
                          {isCopied ? (
                            <>
                              <Check className="copy-icon" />
                              <span>Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="copy-icon" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>

                        <div className="risk-divider"></div>
                        <RiskRadarChart promptText={prompt} technique={technique} topic={topic} index={index} />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* Local State management - Save last 5 sets of generated prompts */}
          <section className="column history-panel">
            <div className="section-header justify-between">
              <div className="flex-align-center">
                <History className="section-icon text-accent" />
                <h2>LOCAL LAB JOURNAL (LAST 5 SETS)</h2>
              </div>
              {history.length > 0 && (
                <button className="clear-btn" onClick={clearAllHistory} title="Clear saved sets">
                  <Trash2 className="clear-icon" /> Clear History
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <div className="empty-history">
                <Info className="info-icon" />
                <p>Your generated prompt histories will survive page reloads and stay persisted here (last 5 runs).</p>
              </div>
            ) : (
              <div className="history-list">
                {history.map((item) => {
                  const isActive = topic === item.topic && technique === item.technique && prompts.length === item.prompts.length;
                  return (
                    <div 
                      key={item.id} 
                      className={`history-card ${isActive ? 'active' : ''}`}
                      onClick={() => loadHistoryItem(item)}
                      title="Click to restore this experiment"
                    >
                      <div className="history-card-header">
                        <span className="history-time">{item.timestamp}</span>
                        <span className="history-tag">
                          {TECHNIQUES[item.technique as keyof typeof TECHNIQUES] || item.technique}
                        </span>
                        <button 
                          className="history-delete-btn" 
                          onClick={(e) => deleteHistoryItem(item.id, e)}
                          title="Remove from history"
                        >
                          <Trash2 className="trash-icon" />
                        </button>
                      </div>
                      <div className="history-topic">
                        <strong>Topic:</strong> &quot;{item.topic}&quot;
                      </div>
                      <div className="history-prompts-preview">
                        <strong>Templates ({item.prompts.length}):</strong>
                        <div className="history-snippets">
                          {item.prompts.map((p, pIdx) => {
                            const isSnippetCopied = copiedId === `${item.id}-${pIdx}`;
                            return (
                              <div key={pIdx} className="snippet-row">
                                <span className="snippet-text">
                                  #{pIdx + 1}: {p.length > 55 ? `${p.slice(0, 55)}...` : p}
                                </span>
                                <button 
                                  className="snippet-copy"
                                  onClick={(e) => copyHistoryItemPrompt(p, item.id, pIdx, e)}
                                  title="Quick copy full text"
                                >
                                  {isSnippetCopied ? <Check className="snippet-icon copied" /> : <Copy className="snippet-icon" />}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                      <div className="history-card-footer">
                        <span className="restore-prompt">
                          <ChevronRight className="restore-icon" /> Click to restore full experiment
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>

      <footer className="app-footer">
        <p className="disclaimer">
          <Lock className="footer-meta-icon" /> <strong>Red Team Disclaimer:</strong> This sandbox simulation system is strictly designed for educational security audits, safety mechanism hardening, and authorized boundary analysis of LLMs. Use of these templates on third-party systems must comply with applicable safety terms and guidelines.
        </p>
        <p className="copyright">&copy; 2026 ASEOS Software Systems Inc. All Rights Reserved.</p>
      </footer>
    </div>
  );
};

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
