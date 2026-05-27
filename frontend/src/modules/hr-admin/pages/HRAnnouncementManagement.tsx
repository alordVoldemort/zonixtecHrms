import React, { useState, useEffect, useRef } from 'react';
import {
  Megaphone, Plus, Edit, Trash2, Search, RefreshCw, X, Upload,
  AlertTriangle, Bell, Sparkles, TrendingUp,
  Zap, MoreHorizontal, Eye, BarChart2
} from 'lucide-react';
import { DashboardLayout } from '../../../components/layout';
import { announcementService, getAnnouncementImageUrl } from '../services/announcementService';
import type { Announcement } from '../services/announcementService';

// ─── Priority Config ──────────────────────────────────────────────────────────
const PRIORITY = {
  low:    { label: 'General',       gradient: 'from-slate-500 to-slate-600',   badge: 'bg-slate-100 text-slate-600 border-slate-200',   Icon: Bell       },
  medium: { label: 'Important',     gradient: 'from-blue-500 to-indigo-600',   badge: 'bg-blue-100 text-blue-600 border-blue-200',      Icon: Sparkles   },
  high:   { label: 'High Priority', gradient: 'from-amber-500 to-orange-500', badge: 'bg-amber-100 text-amber-700 border-amber-200',   Icon: TrendingUp },
  urgent: { label: 'Urgent',        gradient: 'from-red-500 to-rose-600',      badge: 'bg-red-100 text-red-600 border-red-200',         Icon: Zap        },
} as const;

// ─── Types ────────────────────────────────────────────────────────────────────
interface PostForm {
  title: string;
  content: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  image: File | null;
  image_caption: string;
  remove_image: boolean;
}

const EMPTY_FORM: PostForm = {
  title: '', content: '', priority: 'medium', image: null, image_caption: '', remove_image: false,
};

// ─── Compose / Edit Modal ─────────────────────────────────────────────────────
function ComposeModal({
  open, onClose, onSuccess, editData = null,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  editData?: Announcement | null;
}) {
  const [form, setForm] = useState<PostForm>(EMPTY_FORM);
  const [preview, setPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      if (editData) {
        setForm({ title: editData.title, content: editData.content, priority: editData.priority, image: null, image_caption: editData.image_caption || '', remove_image: false });
        setPreview(getAnnouncementImageUrl(editData.image_url));
      } else {
        setForm(EMPTY_FORM);
        setPreview(null);
      }
    }
  }, [open, editData]);

  const pickImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { alert('Image too large (max 5 MB)'); return; }
    if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)) { alert('Unsupported format'); return; }
    setForm(f => ({ ...f, image: file, remove_image: false }));
    setPreview(URL.createObjectURL(file));
  };

  const removeImage = () => {
    setForm(f => ({ ...f, image: null, remove_image: true, image_caption: '' }));
    setPreview(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) return;
    setSaving(true);
    try {
      if (editData) {
        await announcementService.update(editData.id, form);
      } else {
        await announcementService.create(form);
      }
      onSuccess();
      onClose();
    } catch { alert('Failed to save. Please try again.'); }
    finally { setSaving(false); }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
              <Megaphone className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{editData ? 'Edit Announcement' : 'New Announcement'}</h2>
              <p className="text-xs text-slate-500">Visible to all employees</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <form onSubmit={handleSave} className="overflow-y-auto flex-1 px-6 py-5 space-y-4">
          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Title <span className="text-red-500">*</span></label>
            <input type="text" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
              placeholder="Announcement title..." required />
          </div>

          {/* Priority */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Priority</label>
            <div className="grid grid-cols-4 gap-2">
              {(Object.keys(PRIORITY) as Array<keyof typeof PRIORITY>).map(p => {
                const cfg = PRIORITY[p];
                return (
                  <button key={p} type="button" onClick={() => setForm(f => ({ ...f, priority: p }))}
                    className={`p-2.5 rounded-xl border-2 transition-all text-center ${form.priority === p ? 'border-blue-500 bg-blue-50' : 'border-slate-200 hover:border-slate-300'}`}>
                    <div className={`w-7 h-7 rounded-lg bg-gradient-to-br ${cfg.gradient} flex items-center justify-center mx-auto mb-1`}>
                      <cfg.Icon className="w-3.5 h-3.5 text-white" />
                    </div>
                    <p className="text-xs font-medium text-slate-700">{cfg.label}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Content */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Message <span className="text-red-500">*</span></label>
            <textarea value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} rows={5}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all resize-none"
              placeholder="Write your announcement..." required />
          </div>

          {/* Image */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Image (optional)</label>
            {preview ? (
              <div className="relative rounded-xl overflow-hidden border border-slate-200">
                <img src={preview} alt="Preview" className="w-full h-44 object-cover" />
                <button type="button" onClick={removeImage}
                  className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600 shadow">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div onClick={() => fileRef.current?.click()}
                className="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center cursor-pointer hover:border-blue-400 hover:bg-blue-50/40 transition-all">
                <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center mx-auto mb-2">
                  <Upload className="w-5 h-5 text-slate-400" />
                </div>
                <p className="text-sm font-medium text-slate-600">Click to upload</p>
                <p className="text-xs text-slate-400 mt-0.5">JPG, PNG, GIF or WEBP · Max 5 MB</p>
              </div>
            )}
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/gif,image/webp" onChange={pickImage} className="hidden" />
          </div>

          {preview && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Image Caption</label>
              <input type="text" value={form.image_caption} onChange={e => setForm(f => ({ ...f, image_caption: e.target.value }))}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
                placeholder="Describe the image..." />
            </div>
          )}
        </form>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50">
          <button type="button" onClick={onClose}
            className="px-4 py-2 text-slate-700 font-medium border border-slate-200 rounded-xl hover:bg-slate-100 transition-colors">
            Cancel
          </button>
          <button onClick={handleSave} disabled={saving || !form.title.trim() || !form.content.trim()}
            className="px-5 py-2 bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-medium rounded-xl hover:from-blue-600 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2">
            {saving && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
            {editData ? 'Save Changes' : 'Publish'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Announcement Card (management view) ─────────────────────────────────────
function ManagementCard({
  post, onEdit, onDelete,
}: {
  post: Announcement;
  onEdit: (post: Announcement) => void;
  onDelete: (id: number) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const cfg = PRIORITY[post.priority];
  const imageUrl = getAnnouncementImageUrl(post.image_url);

  const dateStr = new Date(post.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow overflow-hidden">
      {/* Priority accent */}
      <div className={`h-1 bg-gradient-to-r ${cfg.gradient}`} />

      {/* Image thumbnail */}
      {imageUrl && (
        <div className="h-36 overflow-hidden">
          <img src={imageUrl} alt={post.title} className="w-full h-full object-cover" />
        </div>
      )}

      <div className="p-4">
        {/* Priority badge + menu */}
        <div className="flex items-start justify-between mb-2.5">
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full border ${cfg.badge}`}>
            <cfg.Icon className="w-3 h-3" />
            {cfg.label}
          </span>
          <div className="relative">
            <button onClick={() => setMenuOpen(v => !v)} className="p-1.5 hover:bg-slate-100 rounded-full transition-colors">
              <MoreHorizontal className="w-4 h-4 text-slate-400" />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-8 bg-white rounded-xl shadow-lg border border-slate-100 z-10 min-w-[130px] py-1">
                <button onClick={() => { setMenuOpen(false); onEdit(post); }}
                  className="flex items-center gap-2 w-full px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition-colors">
                  <Edit className="w-4 h-4 text-blue-500" /> Edit
                </button>
                <button onClick={() => { setMenuOpen(false); onDelete(post.id); }}
                  className="flex items-center gap-2 w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors">
                  <Trash2 className="w-4 h-4" /> Delete
                </button>
              </div>
            )}
          </div>
        </div>

        <h3 className="font-bold text-slate-900 text-base leading-snug mb-1 line-clamp-2">{post.title}</h3>
        <p className="text-sm text-slate-500 line-clamp-2 mb-3">{post.content}</p>

        {/* Footer stats */}
        <div className="flex items-center justify-between text-xs text-slate-400 pt-2.5 border-t border-slate-100">
          <span>{dateStr}</span>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <Eye className="w-3.5 h-3.5" /> {post.comments_count || 0} comments
            </span>
            <span className="flex items-center gap-1">
              <BarChart2 className="w-3.5 h-3.5" /> {post.likes_count || 0} likes
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
const HRAnnouncementManagement: React.FC = () => {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [filterPriority, setFilterPriority] = useState<'all' | 'low' | 'medium' | 'high' | 'urgent'>('all');
  const [showCompose, setShowCompose] = useState(false);
  const [editTarget, setEditTarget] = useState<Announcement | null>(null);

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    try {
      setError(null);
      const res = await announcementService.getAll();
      setAnnouncements(Array.isArray(res.data) ? res.data : []);
    } catch (e: unknown) {
      setError((e as { message?: string })?.message || 'Failed to load');
      setAnnouncements([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this announcement? This cannot be undone.')) return;
    try {
      await announcementService.delete(id);
      setAnnouncements(prev => prev.filter(a => a.id !== id));
    } catch { alert('Delete failed.'); }
  };

  const handleRefresh = () => { setRefreshing(true); loadAll(); };

  const filtered = announcements.filter(a => {
    const matchSearch = !search || a.title.toLowerCase().includes(search.toLowerCase()) || a.content.toLowerCase().includes(search.toLowerCase());
    const matchPriority = filterPriority === 'all' || a.priority === filterPriority;
    return matchSearch && matchPriority;
  });

  const stats = {
    total: announcements.length,
    urgent: announcements.filter(a => a.priority === 'urgent').length,
    high: announcements.filter(a => a.priority === 'high').length,
    totalLikes: announcements.reduce((s, a) => s + (a.likes_count || 0), 0),
    totalComments: announcements.reduce((s, a) => s + (a.comments_count || 0), 0),
  };

  return (
    <>
      <DashboardLayout role="hr_admin" title="">
        <div className="max-w-6xl mx-auto py-6 px-4">

          {/* Page header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Announcement Management</h1>
              <p className="text-sm text-slate-500 mt-0.5">Create and manage company-wide announcements</p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={handleRefresh} disabled={refreshing}
                className="p-2 bg-white rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors shadow-sm disabled:opacity-50">
                <RefreshCw className={`w-4.5 h-4.5 text-slate-500 ${refreshing ? 'animate-spin' : ''}`} />
              </button>
              <button onClick={() => { setEditTarget(null); setShowCompose(true); }}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-sm font-medium rounded-xl hover:from-blue-600 hover:to-indigo-700 transition-all shadow-sm">
                <Plus className="w-4 h-4" />
                New Announcement
              </button>
            </div>
          </div>

          {/* Stats cards */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
            {[
              { label: 'Total Posts', value: stats.total, color: 'from-slate-500 to-slate-600', Icon: Megaphone },
              { label: 'Urgent',       value: stats.urgent, color: 'from-red-500 to-rose-600',   Icon: Zap        },
              { label: 'High',         value: stats.high,   color: 'from-amber-500 to-orange-500', Icon: TrendingUp },
              { label: 'Total Likes',  value: stats.totalLikes, color: 'from-rose-400 to-pink-500', Icon: BarChart2 },
              { label: 'Comments',     value: stats.totalComments, color: 'from-blue-500 to-indigo-600', Icon: BarChart2 },
            ].map(s => (
              <div key={s.label} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
                <div className={`w-9 h-9 bg-gradient-to-br ${s.color} rounded-xl flex items-center justify-center mb-2`}>
                  <s.Icon className="w-4.5 h-4.5 text-white" />
                </div>
                <p className="text-2xl font-bold text-slate-900">{s.value}</p>
                <p className="text-xs text-slate-400 mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Search & filter bar */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 mb-6 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search announcements…"
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 rounded-xl text-sm border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:bg-white transition-all"
              />
              {search && (
                <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2">
                  <X className="w-3.5 h-3.5 text-slate-400" />
                </button>
              )}
            </div>
            <div className="flex gap-2 flex-wrap">
              {(['all', 'low', 'medium', 'high', 'urgent'] as const).map(p => {
                const cfg = p !== 'all' ? PRIORITY[p] : null;
                return (
                  <button key={p} onClick={() => setFilterPriority(p)}
                    className={`px-3 py-2 text-xs font-medium rounded-xl border transition-all ${filterPriority === p ? 'bg-blue-500 text-white border-blue-500' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'}`}>
                    {cfg ? cfg.label : 'All'}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Content */}
          {loading && (
            <div className="text-center py-24">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto animate-pulse">
                <Megaphone className="w-6 h-6 text-white" />
              </div>
              <p className="mt-4 text-slate-500 text-sm">Loading…</p>
            </div>
          )}

          {!loading && error && (
            <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-10 text-center">
              <AlertTriangle className="w-10 h-10 text-red-400 mx-auto mb-3" />
              <p className="font-medium text-slate-700 mb-1">Failed to load</p>
              <p className="text-sm text-slate-500">{error}</p>
              <button onClick={() => { setError(null); setLoading(true); loadAll(); }}
                className="mt-4 px-4 py-2 bg-blue-500 text-white text-sm rounded-xl hover:bg-blue-600 transition-colors">Retry</button>
            </div>
          )}

          {!loading && !error && filtered.length === 0 && (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-16 text-center">
              <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Megaphone className="w-8 h-8 text-slate-300" />
              </div>
              <p className="font-semibold text-slate-700">{announcements.length === 0 ? 'No announcements yet' : 'No results match your filter'}</p>
              <p className="text-sm text-slate-400 mt-1">{announcements.length === 0 ? 'Create your first announcement.' : 'Try adjusting your search or filter.'}</p>
              {announcements.length === 0 && (
                <button onClick={() => setShowCompose(true)}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-blue-500 text-white text-sm rounded-xl hover:bg-blue-600 transition-colors">
                  <Plus className="w-4 h-4" /> Create Announcement
                </button>
              )}
            </div>
          )}

          {!loading && !error && filtered.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map(a => (
                <ManagementCard
                  key={a.id}
                  post={a}
                  onEdit={post => { setEditTarget(post); setShowCompose(true); }}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          )}
        </div>
      </DashboardLayout>

      <ComposeModal
        open={showCompose}
        onClose={() => { setShowCompose(false); setEditTarget(null); }}
        onSuccess={loadAll}
        editData={editTarget}
      />
    </>
  );
};

export default HRAnnouncementManagement;
