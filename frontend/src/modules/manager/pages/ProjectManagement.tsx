import { useState, useEffect } from 'react';
import { 
  FolderKanban, 
  Plus, 
  Users, 
  Calendar,
  CheckCircle2,
  AlertCircle,
  Search,
  Loader2,
  Target,
  TrendingUp
} from 'lucide-react';
import { DashboardLayout } from '../../../components/layout';
import { Card, Button, Badge, Modal, EmptyState } from '../../../components/ui';
import { getProfilePhotoUrl } from '../../../services/profileService';
import { projectService } from '../../../services';
import { useAuthStore } from '../../../store';
import type { Project, ProjectStatus, ProjectPriority } from '../../../types';
import ProjectAutomation from '../../../components/AIAssistant/ProjectAutomation';
import AIProjectGenerator from '../../../components/AIAssistant/AIProjectGenerator';

const ProjectManagement = () => {
  const { user } = useAuthStore();
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    fetchProjects();
    fetchStats();
  }, [statusFilter]);

  const fetchProjects = async () => {
    try {
      setIsLoading(true);
      const params: Record<string, string> = {};
      if (statusFilter) params.status = statusFilter;
      
      const response = await projectService.getProjects(params);
      if (response.success && response.data) {
        setProjects(response.data.items || []);
      }
    } catch (error) {
      // Failed to fetch projects
    } finally {
      setIsLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await projectService.getProjectStats();
      if (response.success) {
        setStats(response.data);
      }
    } catch (error) {
      // Failed to fetch stats
    }
  };

  const getStatusColor = (status: ProjectStatus) => {
    const colors = {
      planning: 'bg-gray-100 text-gray-700',
      active: 'bg-green-100 text-green-700',
      on_hold: 'bg-yellow-100 text-yellow-700',
      completed: 'bg-blue-100 text-blue-700',
      cancelled: 'bg-red-100 text-red-700'
    };
    return colors[status] || 'bg-gray-100 text-gray-700';
  };

  const getPriorityColor = (priority: ProjectPriority) => {
    const colors = {
      low: 'bg-slate-100 text-slate-700',
      medium: 'bg-blue-100 text-blue-700',
      high: 'bg-orange-100 text-orange-700',
      critical: 'bg-red-100 text-red-700'
    };
    return colors[priority] || 'bg-gray-100 text-gray-700';
  };

  const filteredProjects = projects.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleViewProject = (project: Project) => {
    setSelectedProject(project);
    setShowDetailModal(true);
  };

  return (
    <DashboardLayout title="Project Management" role={user?.role || 'manager'}>
      <div className="flex flex-col gap-6">
        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <FolderKanban className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Total Projects</p>
                  <p className="text-2xl font-bold">{stats.projects?.total || 0}</p>
                </div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 rounded-lg">
                  <Target className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Active Projects</p>
                  <p className="text-2xl font-bold">{stats.projects?.active || 0}</p>
                </div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <CheckCircle2 className="w-5 h-5 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Completed Tasks</p>
                  <p className="text-2xl font-bold">{stats.tasks?.completed || 0}</p>
                </div>
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-red-100 rounded-lg">
                  <AlertCircle className="w-5 h-5 text-red-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Overdue Tasks</p>
                  <p className="text-2xl font-bold">{stats.tasks?.overdue || 0}</p>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* Header Actions */}
        <div className="flex flex-col sm:flex-row gap-4 justify-between">
          <div className="flex gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search projects..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Status</option>
              <option value="planning">Planning</option>
              <option value="active">Active</option>
              <option value="on_hold">On Hold</option>
              <option value="completed">Completed</option>
            </select>
          </div>
          <Button onClick={() => setShowCreateModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            New Project
          </Button>
        </div>

        {/* Projects Grid */}
        {isLoading ? (
          <div className="flex justify-center items-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
          </div>
        ) : filteredProjects.length === 0 ? (
          <EmptyState
            icon={<FolderKanban className="w-12 h-12" />}
            title="No projects found"
            description="Create your first project to start managing tasks and teams."
            action={
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Create Project
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjects.map((project) => (
              <Card key={project.id} className="p-5 hover:shadow-lg transition-shadow cursor-pointer" onClick={() => handleViewProject(project)}>
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-mono text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                        {project.code}
                      </span>
                      <Badge className={getPriorityColor(project.priority)}>
                        {project.priority}
                      </Badge>
                    </div>
                    <h3 className="font-semibold text-gray-900 text-lg">{project.name}</h3>
                  </div>
                  <Badge className={getStatusColor(project.status)}>
                    {project.status.replace('_', ' ')}
                  </Badge>
                </div>

                {project.description && (
                  <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                    {project.description}
                  </p>
                )}

                {/* Progress Bar */}
                <div className="mb-4">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-500">Progress</span>
                    <span className="font-medium">
                      {project.completedTasks || 0}/{project.totalTasks || 0} tasks
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-blue-600 rounded-full h-2 transition-all"
                      style={{ 
                        width: `${project.totalTasks ? ((project.completedTasks || 0) / project.totalTasks) * 100 : 0}%` 
                      }}
                    />
                  </div>
                </div>

                {/* Meta Info */}
                <div className="flex items-center justify-between text-sm text-gray-500">
                  <div className="flex items-center gap-1">
                    <Users className="w-4 h-4" />
                    <span>{project.teamCount || 0} members</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    <span>{project.endDate ? new Date(project.endDate).toLocaleDateString() : 'No deadline'}</span>
                  </div>
                </div>

                {project.managerName && (
                  <div className="mt-3 pt-3 border-t border-gray-100 flex items-center gap-2">
                    <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs font-medium overflow-hidden">
                      {(project as any).managerPhoto ? (
                        <img src={getProfilePhotoUrl((project as any).managerPhoto)!} className="w-full h-full object-cover" />
                      ) : (
                        project.managerName.charAt(0)
                      )}
                    </div>
                    <span className="text-sm text-gray-600">{project.managerName}</span>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}

        {/* Top Performers Section */}
        {stats?.top_performers && stats.top_performers.length > 0 && (
          <Card className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-5 h-5 text-green-600" />
              <h3 className="font-semibold text-lg">Top Performers This Month</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              {stats.top_performers.map((performer: any, index: number) => (
                <div key={performer.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold ${
                    index === 0 ? 'bg-yellow-500' : index === 1 ? 'bg-gray-400' : index === 2 ? 'bg-orange-400' : 'bg-blue-500'
                  }`}>
                    {index + 1}
                  </div>
                  <div>
                    <p className="font-medium text-sm">{performer.name}</p>
                    <p className="text-xs text-gray-500">{performer.completed_tasks} tasks completed</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Create Project Modal */}
        <CreateProjectModal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            fetchProjects();
            fetchStats();
          }}
        />

        {/* Project Detail Modal */}
        {selectedProject && (
          <ProjectDetailModal
            isOpen={showDetailModal}
            project={selectedProject}
            onClose={() => {
              setShowDetailModal(false);
              setSelectedProject(null);
            }}
            onUpdate={fetchProjects}
          />
        )}
      </div>
    </DashboardLayout>
  );
};

// Create Project Modal Component
const CreateProjectModal = ({ 
  isOpen, 
  onClose, 
  onSuccess 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  onSuccess: () => void; 
}) => {
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    priority: 'medium',
    estimatedHours: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdProjectId, setCreatedProjectId] = useState<number | null>(null);
  const [showAISetup, setShowAISetup] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const response = await projectService.createProject({
        name: formData.name,
        code: formData.code,
        description: formData.description || undefined,
        startDate: formData.startDate,
        endDate: formData.endDate || undefined,
        priority: formData.priority,
        estimatedHours: formData.estimatedHours ? parseFloat(formData.estimatedHours) : undefined
      });

      if (response.success) {
        // Show AI setup panel immediately after project creation
        const projectId = response.data?.id;
        if (projectId) {
          setCreatedProjectId(projectId);
          setShowAISetup(true);
        } else {
          onSuccess();
          setFormData({
            name: '',
            code: '',
            description: '',
            startDate: new Date().toISOString().split('T')[0],
            endDate: '',
            priority: 'medium',
            estimatedHours: ''
          });
        }
      } else {
        setError(response.message || 'Failed to create project');
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to create project');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAISetupComplete = () => {
    setShowAISetup(false);
    setCreatedProjectId(null);
    onSuccess();
    setFormData({
      name: '',
      code: '',
      description: '',
      startDate: new Date().toISOString().split('T')[0],
      endDate: '',
      priority: 'medium',
      estimatedHours: ''
    });
  };

  const handleSkipAISetup = () => {
    setShowAISetup(false);
    setCreatedProjectId(null);
    onSuccess();
    setFormData({
      name: '',
      code: '',
      description: '',
      startDate: new Date().toISOString().split('T')[0],
      endDate: '',
      priority: 'medium',
      estimatedHours: ''
    });
  };

  if (!isOpen) return null;

  // Show AI Setup Panel after project creation
  if (showAISetup && createdProjectId) {
    return (
      <Modal isOpen={isOpen} onClose={onClose} title="🤖 AI Project Setup" size="lg">
        <div className="space-y-4">
          <div className="bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 rounded-lg p-4">
            <h3 className="text-lg font-semibold text-indigo-900 mb-2">✨ Project Created Successfully!</h3>
            <p className="text-sm text-indigo-700">
              Let AI help you set up this project automatically. Our AI can:
            </p>
            <ul className="mt-3 space-y-2 text-sm text-indigo-700">
              <li className="flex items-start gap-2">
                <span className="text-indigo-600">👥</span>
                <span><strong>Auto-Assign Team:</strong> Find and assign the best team lead and team members based on skills, availability, and performance</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-indigo-600">📅</span>
                <span><strong>Auto-Schedule Tasks:</strong> Create a complete task schedule distributed across project timeline until completion</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-indigo-600">📊</span>
                <span><strong>Monitor Progress:</strong> AI will automatically track employee progress every 2 hours and provide insights</span>
              </li>
            </ul>
          </div>

          <div className="bg-white rounded-lg border border-slate-200 p-4">
            <ProjectAutomation 
              projectId={createdProjectId} 
              onSuccess={handleAISetupComplete}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button 
              type="button" 
              variant="outline" 
              onClick={handleSkipAISetup}
            >
              Skip AI Setup
            </Button>
            <Button 
              type="button" 
              onClick={handleAISetupComplete}
            >
              Done
            </Button>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create New Project" size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Project Name *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Project Code *
            </label>
            <input
              type="text"
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
              placeholder="e.g., PROJ-001"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Description
          </label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Start Date *
            </label>
            <input
              type="date"
              value={formData.startDate}
              onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              End Date
            </label>
            <input
              type="date"
              value={formData.endDate}
              onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Priority
            </label>
            <select
              value={formData.priority}
              onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Estimated Hours
            </label>
            <input
              type="number"
              value={formData.estimatedHours}
              onChange={(e) => setFormData({ ...formData, estimatedHours: e.target.value })}
              placeholder="e.g., 100"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Creating...
              </>
            ) : (
              'Create Project'
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

// Project Detail Modal Component
const ProjectDetailModal = ({
  isOpen,
  project,
  onClose,
  onUpdate: _onUpdate
}: {
  isOpen: boolean;
  project: Project;
  onClose: () => void;
  onUpdate: () => void;
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'tasks' | 'team' | 'progress' | 'automation' | 'ai-generator'>('overview');
  const [projectDetails, setProjectDetails] = useState<Project | null>(null);
  const [memberProgress, setMemberProgress] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (isOpen && project) {
      fetchProjectDetails();
    }
  }, [isOpen, project]);

  const fetchProjectDetails = async () => {
    try {
      setIsLoading(true);
      const [detailRes, progressRes] = await Promise.all([
        projectService.getProjectById(project.id),
        projectService.getProjectMemberProgress(project.id)
      ]);

      if (detailRes.success) {
        setProjectDetails(detailRes.data || null);
      }
      if (progressRes.success) {
        setMemberProgress(progressRes.data || []);
      }
    } catch (error) {
      // Failed to fetch project details
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={project.name} size="xl">
      {isLoading ? (
        <div className="flex justify-center items-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
        </div>
      ) : projectDetails ? (
        <div className="flex flex-col gap-6">
          {/* Tabs */}
          <div className="flex border-b overflow-x-auto">
            {(['overview', 'tasks', 'team', 'progress', 'automation', 'ai-generator'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 font-medium text-sm whitespace-nowrap ${
                  activeTab === tab
                    ? 'text-blue-600 border-b-2 border-blue-600'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab === 'ai-generator' ? '✨ AI Generator' : tab.replace('-', ' ').split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          {activeTab === 'overview' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-500">Status</p>
                  <Badge className={`mt-1 ${projectDetails.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
                    {projectDetails.status}
                  </Badge>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-500">Total Tasks</p>
                  <p className="text-xl font-bold">{projectDetails.taskStats?.total || 0}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-500">Completed</p>
                  <p className="text-xl font-bold text-green-600">{projectDetails.taskStats?.completed || 0}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-500">Overdue</p>
                  <p className="text-xl font-bold text-red-600">{projectDetails.taskStats?.overdue || 0}</p>
                </div>
              </div>

              {projectDetails.description && (
                <div>
                  <h4 className="font-medium text-gray-700 mb-2">Description</h4>
                  <p className="text-gray-600">{projectDetails.description}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="font-medium text-gray-700 mb-2">Timeline</h4>
                  <p className="text-sm text-gray-600">
                    {new Date(projectDetails.startDate).toLocaleDateString()} - {projectDetails.endDate ? new Date(projectDetails.endDate).toLocaleDateString() : 'Ongoing'}
                  </p>
                </div>
                <div>
                  <h4 className="font-medium text-gray-700 mb-2">Manager</h4>
                  <p className="text-sm text-gray-600">{projectDetails.managerName || 'Not assigned'}</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'team' && (
            <div className="space-y-4">
              {projectDetails.team && projectDetails.team.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {projectDetails.team.map((member) => (
                    <div key={member.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                      <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-medium overflow-hidden">
                        {(member as any).profile_photo ? (
                          <img src={getProfilePhotoUrl((member as any).profile_photo)!} className="w-full h-full object-cover" />
                        ) : (
                          member.name?.charAt(0) || '?'
                        )}
                      </div>
                      <div>
                        <p className="font-medium">{member.name}</p>
                        <p className="text-sm text-gray-500 capitalize">{member.role} • {member.designation}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-center py-4">No team members assigned</p>
              )}
            </div>
          )}

          {activeTab === 'tasks' && (
            <div className="space-y-4">
              {projectDetails.recentTasks && projectDetails.recentTasks.length > 0 ? (
                <div className="space-y-2">
                  {projectDetails.recentTasks.map((task) => (
                    <div key={task.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium">{task.title}</p>
                        <p className="text-sm text-gray-500">
                          Assigned to: {task.assignedFirstName} {task.assignedLastName}
                        </p>
                      </div>
                      <Badge className={
                        task.status === 'completed' ? 'bg-green-100 text-green-700' :
                        task.status === 'in_progress' ? 'bg-blue-100 text-blue-700' :
                        task.status === 'overdue' ? 'bg-red-100 text-red-700' :
                        'bg-gray-100 text-gray-700'
                      }>
                        {task.status.replace('_', ' ')}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-center py-4">No tasks yet</p>
              )}
            </div>
          )}

          {activeTab === 'progress' && (
            <div className="space-y-4">
              {memberProgress.length > 0 ? (
                <div className="space-y-3">
                  {memberProgress.map((member) => (
                    <div key={member.user_id} className="p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-medium overflow-hidden">
                            {(member as any).profile_photo ? (
                              <img src={getProfilePhotoUrl((member as any).profile_photo)!} className="w-full h-full object-cover" />
                            ) : (
                              member.name?.charAt(0) || '?'
                            )}
                          </div>
                          <div>
                            <p className="font-medium">{member.name}</p>
                            <p className="text-sm text-gray-500">{member.designation}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-bold text-blue-600">{member.completion_rate}%</p>
                          <p className="text-xs text-gray-500">Completion Rate</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-4 gap-2 mt-3">
                        <div className="text-center">
                          <p className="text-lg font-semibold">{member.total_tasks}</p>
                          <p className="text-xs text-gray-500">Total</p>
                        </div>
                        <div className="text-center">
                          <p className="text-lg font-semibold text-green-600">{member.completed_tasks}</p>
                          <p className="text-xs text-gray-500">Done</p>
                        </div>
                        <div className="text-center">
                          <p className="text-lg font-semibold text-blue-600">{member.in_progress_tasks}</p>
                          <p className="text-xs text-gray-500">In Progress</p>
                        </div>
                        <div className="text-center">
                          <p className="text-lg font-semibold text-red-600">{member.overdue_tasks}</p>
                          <p className="text-xs text-gray-500">Overdue</p>
                        </div>
                      </div>
                      {/* Time Progress */}
                      <div className="mt-3 pt-3 border-t">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">Time Spent</span>
                          <span className="font-medium">{Math.round(member.total_time_minutes / 60)} hrs</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-center py-4">No progress data available</p>
              )}
            </div>
          )}

          {activeTab === 'automation' && (
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                <h4 className="font-semibold text-blue-900 mb-2">🤖 AI-Powered Automation</h4>
                <p className="text-sm text-blue-700">
                  Use AI to automatically assign team members and schedule tasks for this project.
                </p>
              </div>
              <ProjectAutomation projectId={project.id} />
            </div>
          )}

          {activeTab === 'ai-generator' && (
            <div className="space-y-4">
              <AIProjectGenerator 
                projectId={project.id} 
                onTasksGenerated={(_tasks) => {
                  fetchProjectDetails();
                }}
              />
            </div>
          )}
        </div>
      ) : (
        <p className="text-gray-500 text-center py-4">Failed to load project details</p>
      )}
    </Modal>
  );
};

export default ProjectManagement;
