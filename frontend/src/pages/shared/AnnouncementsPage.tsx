import React, { useState, useEffect, useRef } from 'react';
import {
  Megaphone, Heart, MessageCircle, Clock, AlertTriangle,
  User, Send, RefreshCw, X, Plus, Upload, Image as ImageIcon,
  Bell, Sparkles, TrendingUp, Zap, MoreHorizontal, ChevronDown,
  Edit, Trash2
} from 'lucide-react';
import { DashboardLayout } from '../../components/layout';
import { useAuthStore } from '../../store';
import { announcementService, getAnnouncementImageUrl } from '../../services/announcementService';
import type { Announcement, AnnouncementComment } from '../../services/announcementService';
import type { UserRole } from '../../types';

// ─── Priority Configuration ──────────────────────────────────────────────────
const PRIORITY = {
  low:    { label: 'General',       color: 'bg-slate-100 text-slate-600 border-slate-200', banner: 'from-slate-500 to-slate-600',   badge: 'bg-slate-500',  Icon: Bell       },
  medium: { label: 'Important',     color: 'bg-blue-100 text-blue-600 border-blue-200',    banner: 'from-blue-500 to-indigo-600',   badge: 'bg-blue-500',   Icon: Sparkles  },
  high:   { label: 'High Priority', color: 'bg-amber-100 text-amber-700 border-amber-200', banner: 'from-amber-500 to-orange-500',  badge: 'bg-amber-500',  Icon: TrendingUp },
  urgent: { label: 'Urgent',        color: 'bg-red-100 text-red-600 border-red-200',       banner: 'from-red-500 to-rose-600',      badge: 'bg-red-500',    Icon: Zap       },
} as const;

const ROLE_COLORS: Record<string, string> = {
  super_admin: 'text-purple-600', hr_admin: 'text-blue-600', vp: 'text-indigo-600',
  manager: 'text-emerald-600', team_lead: 'text-teal-600', employee: 'text-slate-500',
};

const ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super Admin', hr_admin: 'HR Admin', vp: 'Vice President',
  manager: 'Manager', team_lead: 'Team Lead', employee: 'Employee', intern: 'Intern',
};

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

// ─── Helpers ──────────────────────────────────────────────────────────────────
function timeAgo(dateString: string) {
  const diff = Date.now() - new Date(dateString).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function profileSrc(photo?: string | null) {
  if (!photo) return null;
  const base = (import.meta.env.VITE_API_URL || '').replace('/api', '');
  return `${base}/uploads/profiles/${photo}`;
}

function Avatar({ name, photo, size = 'md' }: { name?: string; photo?: string | null; size?: 'sm' | 'md' }) {
  const sz = size === 'sm' ? 'w-8 h-8' : 'w-11 h-11';
  const icon = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';
  const src = profileSrc(photo);
  return (
    <div className={`${sz} bg-gradient-to-br from-slate-200 to-slate-300 rounded-full flex items-center justify-center overflow-hidden ring-2 ring-white shadow flex-shrink-0`}>
      {src ? <img src={src} alt={name} className="w-full h-full object-cover" /> : <User className={`${icon} text-slate-500`} />}
    </div>
  );
}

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
    if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)) { alert('Unsupported image format'); return; }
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
              <p className="text-xs text-slate-500">Will be visible to all employees</p>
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
            <input
              type="text"
              value={form.title}
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all text-slate-900"
              placeholder="What's this announcement about?"
              required
            />
          </div>

          {/* Priority */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Priority</label>
            <div className="grid grid-cols-4 gap-2">
              {(Object.keys(PRIORITY) as Array<keyof typeof PRIORITY>).map(p => {
                const cfg = PRIORITY[p];
                return (
                  <button key={p} type="button"
                    onClick={() => setForm(f => ({ ...f, priority: p }))}
                    className={`p-2.5 rounded-xl border-2 transition-all text-center ${form.priority === p ? 'border-blue-500 bg-blue-50' : 'border-slate-200 hover:border-slate-300'}`}
                  >
                    <div className={`w-7 h-7 rounded-lg bg-gradient-to-br ${cfg.banner} flex items-center justify-center mx-auto mb-1`}>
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
            <textarea
              value={form.content}
              onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
              rows={5}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all resize-none text-slate-900"
              placeholder="Write your message here..."
              required
            />
          </div>

          {/* Image Upload */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Image (optional)</label>
            {preview ? (
              <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-50 flex items-center justify-center" style={{ minHeight: '11rem', maxHeight: '60vh' }}>
                <img src={preview} alt="Preview" className="max-w-full max-h-[60vh] object-contain" style={{ display: 'block', margin: '0 auto' }} />
                <button type="button" onClick={removeImage}
                  className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors shadow">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div onClick={() => fileRef.current?.click()}
                className="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center cursor-pointer hover:border-blue-400 hover:bg-blue-50/40 transition-all">
                <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center mx-auto mb-2">
                  <Upload className="w-5 h-5 text-slate-400" />
                </div>
                <p className="text-sm font-medium text-slate-600">Click to upload image</p>
                <p className="text-xs text-slate-400 mt-0.5">JPG, PNG, GIF or WEBP · Max 5 MB</p>
              </div>
            )}
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/gif,image/webp" onChange={pickImage} className="hidden" />
          </div>

          {/* Caption */}
          {preview && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Image Caption (optional)</label>
              <input
                type="text"
                value={form.image_caption}
                onChange={e => setForm(f => ({ ...f, image_caption: e.target.value }))}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
                placeholder="Describe the image..."
              />
            </div>
          )}
        </form>

        {/* Footer */}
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

// ─── Comment Row ──────────────────────────────────────────────────────────────
function CommentRow({
  comment, announcementId, onLike, onReply, depth = 0,
}: {
  comment: AnnouncementComment & { replies?: AnnouncementComment[] };
  announcementId: number;
  onLike: (aId: number, cId: number) => void;
  onReply: (cId: number) => void;
  depth?: number;
}) {
  return (
    <div className={depth > 0 ? 'ml-10' : ''}>
      <div className="flex gap-2.5">
        <Avatar name={comment.user_name} photo={comment.user_photo} size="sm" />
        <div className="flex-1">
          <div className="bg-white rounded-2xl px-3.5 py-2.5 shadow-sm border border-slate-100 inline-block w-full">
            <div className="flex items-baseline gap-1.5 mb-0.5">
              <span className="text-sm font-semibold text-slate-900">{comment.user_name}</span>
              <span className={`text-xs ${ROLE_COLORS[comment.user_role] || 'text-slate-500'}`}>{ROLE_LABELS[comment.user_role]}</span>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">{comment.comment}</p>
          </div>
          <div className="flex items-center gap-3 mt-1 ml-1 text-xs">
            <button onClick={() => onLike(announcementId, comment.id)}
              className={`font-medium transition-colors ${comment.user_liked ? 'text-rose-600' : 'text-slate-400 hover:text-rose-500'}`}>
              {comment.user_liked ? 'Liked' : 'Like'}{comment.likes_count > 0 ? ` · ${comment.likes_count}` : ''}
            </button>
            {depth === 0 && (
              <button onClick={() => onReply(comment.id)} className="text-slate-400 hover:text-blue-600 font-medium transition-colors">Reply</button>
            )}
            <span className="text-slate-300">{timeAgo(comment.created_at)}</span>
          </div>
        </div>
      </div>
      {comment.replies?.map(r => (
        <div key={r.id} className="mt-2.5">
          <CommentRow comment={r} announcementId={announcementId} onLike={onLike} onReply={onReply} depth={1} />
        </div>
      ))}
    </div>
  );
}

// ─── Announcement Card ────────────────────────────────────────────────────────
function AnnouncementCard({
  post, isHR, onLike, onCommentLike, onRefreshOne, onEdit, onDelete,
}: {
  post: Announcement;
  isHR: boolean;
  onLike: (id: number) => void;
  onCommentLike: (aId: number, cId: number) => void;
  onRefreshOne: (id: number) => void;
  onEdit: (post: Announcement) => void;
  onDelete: (id: number) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState<number | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const imageUrl = getAnnouncementImageUrl(post.image_url);
  const cfg = PRIORITY[post.priority];

  const toggleComments = async () => {
    if (!expanded && !post.comments) await onRefreshOne(post.id);
    setExpanded(v => !v);
  };

  const sendComment = async () => {
    const text = commentText.trim();
    if (!text) return;
    try {
      await announcementService.addComment(post.id, { comment: text, parent_comment_id: replyTo || undefined });
      setCommentText('');
      setReplyTo(null);
      await onRefreshOne(post.id);
    } catch { /* silent */ }
  };

  const organised = (() => {
    const comments = post.comments || [];
    const top = comments.filter(c => !c.parent_comment_id);
    const replies = comments.filter(c => c.parent_comment_id);
    return top.map(c => ({ ...c, replies: replies.filter(r => r.parent_comment_id === c.id) }));
  })();

  return (
    <article className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden hover:shadow-md transition-shadow">
      {/* Urgent / High banner */}
      {(post.priority === 'urgent' || post.priority === 'high') && (
        <div className={`h-1 bg-gradient-to-r ${cfg.banner}`} />
      )}

      {/* Author row */}
      <div className="px-5 pt-4 pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Avatar name={post.author_name} photo={post.author_photo} />
              <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-green-400 rounded-full border-2 border-white" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-slate-900 text-sm">{post.author_name}</span>
                <span className={`text-xs font-medium ${ROLE_COLORS[post.author_role] || ''}`}>
                  · {ROLE_LABELS[post.author_role] || post.author_role}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-0.5">
                <Clock className="w-3 h-3" />
                {timeAgo(post.created_at)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Priority badge */}
            {post.priority !== 'urgent' && post.priority !== 'high' && (
              <span className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-full border ${cfg.color}`}>
                <cfg.Icon className="w-3 h-3" />
                {cfg.label}
              </span>
            )}
            {/* HR menu */}
            {isHR && (
              <div className="relative">
                <button onClick={() => setMenuOpen(v => !v)} className="p-1.5 hover:bg-slate-100 rounded-full transition-colors">
                  <MoreHorizontal className="w-5 h-5 text-slate-400" />
                </button>
                {menuOpen && (
                  <div className="absolute right-0 top-8 bg-white rounded-xl shadow-lg border border-slate-100 z-20 min-w-[140px] py-1">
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
            )}
          </div>
        </div>

        {/* Title & content */}
        <h2 className="mt-3 text-lg font-bold text-slate-900 leading-snug">{post.title}</h2>
        <p className="mt-1.5 text-slate-700 text-sm leading-relaxed whitespace-pre-wrap">{post.content}</p>

        {/* Image */}
        {imageUrl && (
          <div className="mt-3 rounded-xl overflow-hidden border border-slate-100 bg-slate-50 flex items-center justify-center" style={{ minHeight: '11rem', maxHeight: '60vh' }}>
            <img src={imageUrl} alt={post.image_caption || post.title} className="max-w-full max-h-[60vh] object-contain" style={{ display: 'block', margin: '0 auto' }} />
            {post.image_caption && (
              <div className="px-3 py-1.5 bg-slate-50 flex items-center gap-1.5 text-xs text-slate-500 italic w-full justify-center">
                <ImageIcon className="w-3.5 h-3.5 flex-shrink-0" />
                {post.image_caption}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Engagement count row */}
      {(post.likes_count > 0 || post.comments_count > 0) && (
        <div className="px-5 py-2 border-t border-slate-50 flex items-center justify-between text-xs text-slate-400">
          {post.likes_count > 0 ? (
            <span className="flex items-center gap-1">
              <span className="w-4 h-4 bg-rose-500 rounded-full inline-flex items-center justify-center">
                <Heart className="w-2.5 h-2.5 text-white fill-white" />
              </span>
              {post.likes_count} {post.likes_count === 1 ? 'like' : 'likes'}
            </span>
          ) : <span />}
          {post.comments_count > 0 && (
            <button onClick={toggleComments} className="hover:text-blue-500 transition-colors">
              {post.comments_count} {post.comments_count === 1 ? 'comment' : 'comments'}
            </button>
          )}
        </div>
      )}

      {/* Action buttons */}
      <div className="border-t border-slate-100 grid grid-cols-3 divide-x divide-slate-100">
        {[
          { label: post.user_liked ? 'Liked' : 'Like', Icon: Heart, active: post.user_liked, onClick: () => onLike(post.id) },
          { label: 'Comment', Icon: MessageCircle, active: false, onClick: toggleComments },
        ].map(btn => (
          <button key={btn.label} onClick={btn.onClick}
            className={`flex items-center justify-center gap-1.5 py-2.5 text-sm font-medium transition-colors ${btn.active ? 'text-rose-600 bg-rose-50 hover:bg-rose-100' : 'text-slate-500 hover:bg-slate-50'}`}>
            <btn.Icon className={`w-4.5 h-4.5 ${btn.active ? 'fill-current' : ''}`} />
            {btn.label}
          </button>
        ))}
        <button onClick={toggleComments}
          className="flex items-center justify-center gap-1.5 py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-50 transition-colors col-span-1">
          <ChevronDown className={`w-4 h-4 transition-transform ${expanded ? 'rotate-180' : ''}`} />
          {expanded ? 'Hide' : 'View'}
        </button>
      </div>

      {/* Comments panel */}
      {expanded && (
        <div className="border-t border-slate-100 bg-slate-50/60">
          {/* Input */}
          <div className="px-5 py-3 bg-white border-b border-slate-100">
            {replyTo && (
              <div className="mb-2 px-3 py-1.5 bg-blue-50 rounded-lg text-xs text-blue-700 flex items-center justify-between">
                <span>Replying to comment</span>
                <button onClick={() => setReplyTo(null)} className="font-semibold hover:text-blue-900">Cancel</button>
              </div>
            )}
            <div className="flex gap-2.5">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center flex-shrink-0">
                <User className="w-4 h-4 text-white" />
              </div>
              <div className="flex-1 relative">
                <input
                  value={commentText}
                  onChange={e => setCommentText(e.target.value)}
                  onKeyPress={e => e.key === 'Enter' && sendComment()}
                  placeholder="Write a comment…"
                  className="w-full pl-4 pr-10 py-2 bg-slate-100 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 focus:bg-white transition-all"
                />
                <button onClick={sendComment} disabled={!commentText.trim()}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-blue-500 disabled:opacity-30 transition-opacity">
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Thread */}
          {organised.length > 0 && (
            <div className="px-5 py-4 space-y-4">
              {organised.map(c => (
                <CommentRow key={c.id} comment={c} announcementId={post.id} onLike={onCommentLike} onReply={setReplyTo} />
              ))}
            </div>
          )}
        </div>
      )}
    </article>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
const AnnouncementsPage: React.FC = () => {
  const { user } = useAuthStore();
  const role = (user?.role || 'employee') as UserRole;
  const isHR = role === 'hr_admin' || role === 'super_admin';

  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showCompose, setShowCompose] = useState(false);
  const [editTarget, setEditTarget] = useState<Announcement | null>(null);

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    try {
      setError(null);
      const res = await announcementService.getAll();
      if (!res.success && !res.data) {
        setError(res.message || 'Failed to load announcements');
        setAnnouncements([]);
      } else {
        setAnnouncements(Array.isArray(res.data) ? res.data : []);
      }
    } catch (e: unknown) {
      const err = e as { response?: { data?: { message?: string } }; message?: string };
      const msg = err?.response?.data?.message || err?.message || 'Failed to load announcements';
      setError(msg);
      setAnnouncements([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const refreshOne = async (id: number) => {
    try {
      const res = await announcementService.getOne(id);
      if (res.data) setAnnouncements(prev => prev.map(a => a.id === id ? res.data as Announcement : a));
    } catch { /* silent */ }
  };

  const handleLike = async (id: number) => {
    // Optimistic
    setAnnouncements(prev => prev.map(a => a.id === id ? { ...a, user_liked: !a.user_liked, likes_count: a.user_liked ? a.likes_count - 1 : a.likes_count + 1 } : a));
    try {
      const res = await announcementService.toggleLike(id);
      const d = res.data;
      if (d) setAnnouncements(prev => prev.map(a => a.id === id ? { ...a, user_liked: d.liked, likes_count: d.likes_count } : a));
    } catch { loadAll(); }
  };

  const handleCommentLike = async (aId: number, cId: number) => {
    try {
      const res = await announcementService.toggleCommentLike(aId, cId);
      const d = res.data;
      if (d) {
        setAnnouncements(prev => prev.map(a => a.id === aId ? {
          ...a,
          comments: a.comments?.map(c => c.id === cId ? { ...c, user_liked: d.liked, likes_count: d.likes_count } : c),
        } : a));
      }
    } catch { /* silent */ }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this announcement?')) return;
    try {
      await announcementService.delete(id);
      setAnnouncements(prev => prev.filter(a => a.id !== id));
    } catch { alert('Failed to delete.'); }
  };

  const handleRefresh = () => { setRefreshing(true); loadAll(); };

  // ── Content ──
  const pageContent = (
    <div className="max-w-2xl mx-auto py-6 px-4">

      {/* Page header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Company Announcements</h1>
          <p className="text-sm text-slate-500 mt-0.5">Stay updated with the latest news</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleRefresh} disabled={refreshing}
            className="p-2 bg-white rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors shadow-sm disabled:opacity-50">
            <RefreshCw className={`w-4.5 h-4.5 text-slate-500 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
          {isHR && (
            <button onClick={() => { setEditTarget(null); setShowCompose(true); }}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-sm font-medium rounded-xl hover:from-blue-600 hover:to-indigo-700 transition-all shadow-sm">
              <Plus className="w-4 h-4" />
              Post Announcement
            </button>
          )}
        </div>
      </div>

      {/* Stats strip — only when there are posts */}
      {announcements.length > 0 && (
        <div className="grid grid-cols-4 gap-3 mb-6">
          {(Object.keys(PRIORITY) as Array<keyof typeof PRIORITY>).reverse().map(p => {
            const count = announcements.filter(a => a.priority === p).length;
            const cfg = PRIORITY[p];
            return (
              <div key={p} className="bg-white rounded-xl border border-slate-100 shadow-sm p-3">
                <div className={`w-7 h-7 rounded-lg bg-gradient-to-br ${cfg.banner} flex items-center justify-center mb-1.5`}>
                  <cfg.Icon className="w-3.5 h-3.5 text-white" />
                </div>
                <p className="text-xl font-bold text-slate-900">{count}</p>
                <p className="text-xs text-slate-400">{cfg.label}</p>
              </div>
            );
          })}
        </div>
      )}

      {/* States */}
      {loading && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-16 text-center">
          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto animate-pulse">
            <Megaphone className="w-6 h-6 text-white" />
          </div>
          <p className="mt-4 text-slate-500 text-sm">Loading announcements…</p>
        </div>
      )}

      {!loading && error && (
        <div className="bg-white rounded-2xl border border-red-100 shadow-sm p-10 text-center">
          <AlertTriangle className="w-10 h-10 text-red-400 mx-auto mb-3" />
          <p className="text-slate-700 font-medium mb-1">Failed to load</p>
          <p className="text-sm text-slate-500 mb-4">{error}</p>
          <button onClick={() => { setError(null); setLoading(true); loadAll(); }}
            className="px-4 py-2 bg-blue-500 text-white text-sm rounded-xl hover:bg-blue-600 transition-colors">
            Retry
          </button>
        </div>
      )}

      {!loading && !error && announcements.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-16 text-center">
          <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Megaphone className="w-8 h-8 text-slate-300" />
          </div>
          <p className="text-slate-700 font-semibold">No announcements yet</p>
          <p className="text-sm text-slate-400 mt-1">Check back later for company updates.</p>
          {isHR && (
            <button onClick={() => setShowCompose(true)}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-blue-500 text-white text-sm rounded-xl hover:bg-blue-600 transition-colors">
              <Plus className="w-4 h-4" /> Create First Announcement
            </button>
          )}
        </div>
      )}

      {!loading && !error && announcements.length > 0 && (
        <div className="space-y-5">
          {announcements.map(a => (
            <AnnouncementCard
              key={a.id}
              post={a}
              isHR={isHR}
              onLike={handleLike}
              onCommentLike={handleCommentLike}
              onRefreshOne={refreshOne}
              onEdit={post => { setEditTarget(post); setShowCompose(true); }}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </div>
  );

  return (
    <>
      <DashboardLayout role={role} title="">
        {pageContent}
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

export default AnnouncementsPage;