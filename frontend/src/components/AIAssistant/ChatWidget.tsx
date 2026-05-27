import React, { useState, useEffect, useRef } from 'react';
import { MessageCircle, X, Send, AlertCircle, Loader2 } from 'lucide-react';
import { aiAssistantService, type BotConversation } from '../../services/aiAssistantService';

const AIBotWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<BotConversation[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentStatus, setCurrentStatus] = useState<'working' | 'stuck' | 'completed' | 'blocked' | 'idle'>('working');
  const [hasIssue, setHasIssue] = useState(false);
  const [showReminder, setShowReminder] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load conversation history
  useEffect(() => {
    if (isOpen) {
      loadConversations();
    }
  }, [isOpen]);

  // Auto-reminder every 2 hours
  useEffect(() => {
    // Set up 2-hour interval for progress updates
    const reminderInterval = setInterval(() => {
      // Add auto-reminder message
      const reminderMessage: BotConversation = {
        id: Date.now(),
        user_id: 0,
        session_id: '',
        message_type: 'bot_prompt',
        message_text: '⏰ Hi! It\'s been 2 hours. Please share your current progress and status update.',
        context_type: 'general_check',
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, reminderMessage]);
      setShowReminder(true);
      // Auto-open chat widget
      if (!isOpen) {
        setIsOpen(true);
      }
    }, 2 * 60 * 60 * 1000); // 2 hours in milliseconds

    // Clean up interval on unmount
    return () => clearInterval(reminderInterval);
  }, [isOpen]);

  const loadConversations = async () => {
    try {
      setIsLoading(true);
      const response = await aiAssistantService.getConversations({ limit: 50 });
      if (response.success && response.data) {
        setMessages(response.data);
      }
      
      // Add welcome message if no conversations exist
      if (!response.data || response.data.length === 0) {
        const welcomeMessage: BotConversation = {
          id: Date.now(),
          user_id: 0,
          session_id: '',
          message_type: 'bot_prompt',
          message_text: '👋 Hello! I\'m your AI Assistant. I\'ll automatically check in with you every 2 hours to track your progress. You can also message me anytime to report your status or issues.',
          context_type: 'general_check',
          created_at: new Date().toISOString(),
        };
        setMessages([welcomeMessage]);
      }
    } catch { /* load conversations failed */ } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitReport = async () => {
    if (!inputMessage.trim()) return;

    setIsLoading(true);
    try {
      const response = await aiAssistantService.submitReport({
        report_text: inputMessage,
        current_status: currentStatus,
        has_issue: hasIssue,
      });

      if (response.success) {
        // Add bot response to messages
        const botMessage: BotConversation = {
          id: Date.now(),
          user_id: 0,
          session_id: '',
          message_type: 'bot_response',
          message_text: response.data?.ai_suggestions || 'Report received successfully! Keep up the good work.',
          context_type: 'report_request',
          created_at: new Date().toISOString(),
        };

        const userMessage: BotConversation = {
          id: Date.now() - 1,
          user_id: 1,
          session_id: '',
          message_type: 'employee_response',
          message_text: inputMessage,
          context_type: 'report_request',
          created_at: new Date().toISOString(),
        };

        setMessages((prev) => [...prev, userMessage, botMessage]);
        setInputMessage('');
        setHasIssue(false);
        setShowReminder(false); // Clear reminder after user responds
      }
    } catch { /* submit report failed */ } finally {
      setIsLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'working': return 'bg-indigo-100 text-indigo-700';
      case 'completed': return 'bg-teal-100 text-teal-700';
      case 'stuck': return 'bg-amber-100 text-amber-700';
      case 'blocked': return 'bg-red-100 text-red-700';
      case 'idle': return 'bg-slate-100 text-slate-700';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  const getMessageTypeIcon = (messageType: string) => {
    switch (messageType) {
      case 'bot_prompt':
      case 'bot_response':
        return <MessageCircle className="h-4 w-4" />;
      case 'system_notification':
        return <AlertCircle className="h-4 w-4" />;
      default:
        return null;
    }
  };

  return (
    <>
      {/* Floating Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className={`fixed bottom-6 right-6 bg-slate-700 hover:bg-slate-800 text-white rounded-full p-4 shadow-lg transition-all z-50 flex items-center gap-2 ${
            showReminder ? 'animate-pulse ring-4 ring-amber-400' : ''
          }`}
        >
          <MessageCircle className="h-6 w-6" />
          <span className="text-sm font-medium">AI Assistant</span>
          {showReminder && (
            <span className="absolute -top-1 -right-1 bg-amber-500 text-white text-xs rounded-full px-2 py-0.5 font-bold">
              New
            </span>
          )}
        </button>
      )}

      {/* Chat Widget */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 w-96 h-[600px] bg-white rounded-lg shadow-2xl border border-slate-200 flex flex-col z-50">
          {/* Header */}
          <div className="bg-gradient-to-r from-slate-700 to-slate-800 text-white px-4 py-3 rounded-t-lg flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageCircle className="h-5 w-5" />
              <div>
                <h3 className="font-semibold">AI Assistant</h3>
                <p className="text-xs text-slate-300">🤖 Auto-checks every 2 hours</p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="hover:bg-slate-600 rounded p-1 transition"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
            {isLoading && messages.length === 0 ? (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="h-6 w-6 text-slate-400 animate-spin" />
              </div>
            ) : (
              <>
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.message_type === 'employee_response' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-lg px-4 py-2 ${
                        msg.message_type === 'employee_response'
                          ? 'bg-slate-700 text-white'
                          : msg.message_type === 'system_notification'
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : 'bg-white text-slate-700 border border-slate-200'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        {msg.message_type !== 'employee_response' && getMessageTypeIcon(msg.message_type)}
                        <div className="flex-1">
                          <p className="text-sm">{msg.message_text}</p>
                          <p className={`text-xs mt-1 ${
                            msg.message_type === 'employee_response' ? 'text-slate-300' : 'text-slate-400'
                          }`}>
                            {new Date(msg.created_at).toLocaleTimeString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </>
            )}
          </div>

          {/* Input Area */}
          <div className="p-4 border-t border-slate-200 bg-white rounded-b-lg">
            {/* Status */}
            <div className="mb-3 space-y-2">
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-slate-600">Status:</label>
                <select
                  value={currentStatus}
                  onChange={(e) => setCurrentStatus(e.target.value as any)}
                  className={`text-xs px-2 py-1 rounded-full border-0 ${getStatusColor(currentStatus)}`}
                >
                  <option value="working">Working</option>
                  <option value="stuck">Stuck</option>
                  <option value="completed">Completed</option>
                  <option value="blocked">Blocked</option>
                  <option value="idle">Idle</option>
                </select>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={hasIssue}
                  onChange={(e) => setHasIssue(e.target.checked)}
                  className="rounded border-slate-300 text-slate-700 focus:ring-slate-500"
                />
                I'm facing an issue
              </label>

              <div className="bg-indigo-50 border border-indigo-200 rounded p-2 text-xs text-indigo-700">
                <div className="flex items-center gap-2 mb-1">
                  <AlertCircle className="h-3 w-3" />
                  <strong>Auto-Progress Tracking</strong>
                </div>
                <p>Progress is automatically calculated by AI based on your task completion status. AI will check in with you every 2 hours.</p>
              </div>
            </div>

            {/* Message Input */}
            <div className="flex gap-2">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSubmitReport()}
                placeholder="Describe your progress..."
                className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
                disabled={isLoading}
              />
              <button
                onClick={handleSubmitReport}
                disabled={isLoading || !inputMessage.trim()}
                className="bg-slate-700 hover:bg-slate-800 text-white rounded-lg px-4 py-2 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AIBotWidget;
