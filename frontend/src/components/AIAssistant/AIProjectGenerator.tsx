import React, { useState, useEffect } from 'react';
import { Sparkles, Loader2, CheckCircle, AlertCircle, Zap, FileText, Calendar, Target } from 'lucide-react';
import { aiAssistantService } from '../../services/aiAssistantService';

interface AIProjectGeneratorProps {
  projectId?: number;
  onTasksGenerated?: (tasks: any[]) => void;
  onClose?: () => void;
}

const AIProjectGenerator: React.FC<AIProjectGeneratorProps> = ({ projectId, onTasksGenerated, onClose }) => {
  const [formData, setFormData] = useState({
    project_id: projectId || 0,
    project_name: '',
    project_description: '',
    start_date: new Date().toISOString().split('T')[0],
    end_date: '',
    priority: 'medium',
    estimated_hours: ''
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  // Update project_id when projectId prop changes
  useEffect(() => {
    if (projectId) {
      setFormData(prev => ({ ...prev, project_id: projectId }));
    }
  }, [projectId]);

  const handleGenerate = async () => {
    if (!formData.project_id || formData.project_id === 0) {
      setError('Project ID is required. Please make sure the project is created first.');
      return;
    }

    if (!formData.project_name) {
      setError('Please provide a project name');
      return;
    }

    if (!formData.project_description || formData.project_description.length < 20) {
      setError('Please provide a detailed project description (minimum 20 characters)');
      return;
    }

    setIsGenerating(true);
    setError(null);

    try {
      const response = await aiAssistantService.generateProjectTasksAI({
        ...formData,
        estimated_hours: formData.estimated_hours ? parseFloat(formData.estimated_hours) : 100
      });

      if (response.success) {
        setResult(response.data);
        if (onTasksGenerated) {
          onTasksGenerated(response.data.saved_tasks || []);
        }
      } else {
        setError(response.message || 'Failed to generate tasks');
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to generate tasks. Please check if AI API is configured.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 rounded-lg p-6">
        <div className="flex items-center gap-3 mb-3">
          <div className="bg-purple-600 rounded-lg p-3">
            <Sparkles className="h-6 w-6 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-purple-900">Developer Task Generator</h2>
            <p className="text-sm text-purple-700 mt-1">
              Intelligent Task Breakdown for Software Development Projects
            </p>
          </div>
        </div>
        <div className="bg-white rounded-lg p-3 text-sm space-y-1">
          <p className="text-purple-800">
            <strong>🚀 Smart Mode:</strong> Automatically generates detailed developer tasks based on project type
          </p>
          <p className="text-purple-600">
            <strong>✨ AI Mode:</strong> Configure OpenAI/Ollama for enhanced smart generation (optional)
          </p>
          <p className="text-slate-600 text-xs mt-2">
            Supports: Web Development, Mobile Apps, APIs, Desktop Software & More
          </p>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="font-semibold text-red-800">Error</h4>
            <p className="text-sm text-red-700">{error}</p>
          </div>
        </div>
      )}

      {/* Success Display */}
      {result && (
        <div className="bg-teal-50 border border-teal-200 rounded-lg p-6">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle className="h-6 w-6 text-teal-600" />
            <h3 className="text-lg font-bold text-teal-900">
              ✨ Successfully Generated {result.saved_tasks?.length || 0} Tasks!
            </h3>
          </div>
          <p className="text-sm text-teal-700 mb-4">
            Generated using: <strong>{result.generation_method || 'Smart Rules'}</strong>
            {result.generation_method === 'Smart Rules' && (
              <span className="ml-2 text-xs">(Configure OpenAI/Ollama for AI enhancement)</span>
            )}
          </p>

          {/* Timeline Summary */}
          {result.timeline && (
            <div className="bg-white rounded-lg p-4 mb-4">
              <h4 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                <Calendar className="h-5 w-5 text-indigo-600" />
                Project Timeline
              </h4>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-slate-500">Total Tasks</p>
                  <p className="text-2xl font-bold text-indigo-600">{result.timeline.total_tasks}</p>
                </div>
                <div>
                  <p className="text-slate-500">Duration</p>
                  <p className="text-2xl font-bold text-indigo-600">{result.timeline.estimated_duration_days} days</p>
                </div>
                <div>
                  <p className="text-slate-500">Milestones</p>
                  <p className="text-2xl font-bold text-indigo-600">{result.timeline.milestones?.length || 0}</p>
                </div>
              </div>
            </div>
          )}

          {/* Team Assignments */}
          {result.assignments && result.assignments.length > 0 && (
            <div className="bg-white rounded-lg p-4 mb-4">
              <h4 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                <Target className="h-5 w-5 text-purple-600" />
                Team Workload Distribution
              </h4>
              <div className="space-y-2">
                {result.assignments.map((assignment: any, idx: number) => (
                  <div key={idx} className="flex items-center justify-between p-2 bg-slate-50 rounded">
                    <div>
                      <p className="font-medium text-slate-800">{assignment.member_name}</p>
                      <p className="text-xs text-slate-500">{assignment.total_tasks} tasks • {assignment.total_hours} hours</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-24 h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full ${
                            assignment.workload_percentage > 80 ? 'bg-red-500' : 
                            assignment.workload_percentage > 60 ? 'bg-amber-500' : 'bg-teal-500'
                          }`}
                          style={{ width: `${Math.min(assignment.workload_percentage, 100)}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold text-slate-600">{assignment.workload_percentage}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* AI Recommendations */}
          {result.recommendations && result.recommendations.length > 0 && (
            <div className="bg-white rounded-lg p-4">
              <h4 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                <Zap className="h-5 w-5 text-amber-600" />
                AI Recommendations
              </h4>
              <ul className="space-y-2">
                {result.recommendations.map((rec: string, idx: number) => (
                  <li key={idx} className="flex items-start gap-2 text-sm text-slate-700">
                    <span className="text-amber-600 font-bold">•</span>
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-4 flex justify-end gap-3">
            {onClose && (
              <button
                onClick={onClose}
                className="bg-teal-600 hover:bg-teal-700 text-white px-6 py-2 rounded-lg font-medium transition"
              >
                Done
              </button>
            )}
          </div>
        </div>
      )}

      {/* Form */}
      {!result && (
        <div className="bg-white rounded-lg shadow-md border border-slate-200 p-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Project Name *
              </label>
              <input
                type="text"
                value={formData.project_name}
                onChange={(e) => setFormData({ ...formData, project_name: e.target.value })}
                placeholder="e.g., E-Commerce Web App, Mobile Fitness Tracker, REST API Backend"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Project Description * (Include Technical Details)
              </label>
              <textarea
                value={formData.project_description}
                onChange={(e) => setFormData({ ...formData, project_description: e.target.value })}
                placeholder="Example: Build a React web application with Node.js backend. Features include user authentication, product catalog with search, shopping cart, payment integration (Stripe), admin dashboard. Database: PostgreSQL. Frontend: React with TypeScript, Tailwind CSS. Backend: Express.js REST API with JWT auth. Third-party: PayPal, SendGrid email. Deployment on AWS."
                rows={6}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none"
                required
              />
              <p className="text-xs text-slate-500 mt-1">
                💡 Tip: Mention tech stack, features, integrations, and deployment. {formData.project_description.length} chars (min 20)
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Start Date *
                </label>
                <input
                  type="date"
                  value={formData.start_date}
                  onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  End Date
                </label>
                <input
                  type="date"
                  value={formData.end_date}
                  onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Priority
                </label>
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Estimated Hours
                </label>
                <input
                  type="number"
                  value={formData.estimated_hours}
                  onChange={(e) => setFormData({ ...formData, estimated_hours: e.target.value })}
                  placeholder="e.g., 200"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-4">
              <button
                onClick={handleGenerate}
                disabled={isGenerating || !formData.project_name || !formData.project_description}
                className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white px-6 py-3 rounded-lg font-medium transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Generating Tasks...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-5 w-5" />
                    Generate Tasks Automatically
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Info Box */}
      <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <FileText className="h-5 w-5 text-indigo-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-indigo-800">
            <p className="font-semibold mb-2">💻 How Developer Task Generation Works:</p>
            <ol className="space-y-1 ml-4 list-decimal">
              <li>Describe your project (mention: web app, mobile app, API, or software type)</li>
              <li>System detects project type and applies developer-specific task templates</li>
              <li>Generates detailed technical tasks (setup, backend, frontend, testing, deployment)</li>
              <li>Assigns tasks to developers based on skills and current workload</li>
              <li>Provides realistic time estimates and balanced workload distribution</li>
              <li>Saves tasks and recommendations automatically to your project</li>
            </ol>
            <div className="mt-3 p-3 bg-white rounded border border-indigo-200">
              <p className="text-xs">
                <strong>📋 Project Types Supported:</strong><br/>
                <span className="text-indigo-700">• <strong>Web Apps:</strong> 25+ tasks (setup, backend APIs, frontend UI, auth, testing, deployment)</span><br/>
                <span className="text-indigo-700">• <strong>Mobile Apps:</strong> 15+ tasks (React Native/Flutter setup, navigation, API integration, store submission)</span><br/>
                <span className="text-indigo-700">• <strong>APIs:</strong> 10+ tasks (RESTful/GraphQL design, authentication, endpoints, documentation)</span><br/>
                <span className="text-indigo-700">• <strong>Desktop Software:</strong> 8+ tasks (Electron/Tauri setup, system integration, installers)</span><br/>
                <span className="text-indigo-600 mt-1 block">• <strong>General:</strong> 10+ standard development tasks for any project type</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIProjectGenerator;
