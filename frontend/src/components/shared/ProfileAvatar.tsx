import { useRef, useState, useCallback } from 'react';
import { Camera, Loader2 } from 'lucide-react';
import { getProfilePhotoUrl, uploadProfilePhoto } from '../../services/profileService';
import { useAuthStore } from '../../store';

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg';

interface ProfileAvatarProps {
  /** profile_photo filename (from DB) */
  photo?: string | null;
  /** Fallback name for initials */
  name?: string;
  /** Size preset */
  size?: AvatarSize;
  /** If true, shows camera overlay and allows click-to-upload */
  editable?: boolean;
  /** Called after successful upload with new filename */
  onUploaded?: (filename: string) => void;
  /** Extra classes on outer container */
  className?: string;
  /** Gradient for the initial fallback (Tailwind from-xx to-xx) */
  gradient?: string;
}

const sizeMap: Record<AvatarSize, { container: string; text: string; icon: string; camera: string }> = {
  xs: { container: 'w-9 h-9', text: 'text-sm', icon: 'w-4 h-4', camera: 'w-3 h-3' },
  sm: { container: 'w-12 h-12', text: 'text-base', icon: 'w-5 h-5', camera: 'w-3.5 h-3.5' },
  md: { container: 'w-20 h-20', text: 'text-2xl', icon: 'w-8 h-8', camera: 'w-4 h-4' },
  lg: { container: 'w-28 h-28', text: 'text-4xl', icon: 'w-10 h-10', camera: 'w-5 h-5' },
};

const ProfileAvatar = ({
  photo,
  name,
  size = 'md',
  editable = false,
  onUploaded,
  className = '',
  gradient = 'from-indigo-500 to-purple-600',
}: ProfileAvatarProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);
  const { user, setUser } = useAuthStore();

  const s = sizeMap[size];
  const photoUrl = previewUrl || getProfilePhotoUrl(photo);
  const initial = name?.charAt(0)?.toUpperCase() || 'U';

  // Reset error state whenever the photo source changes
  const prevPhotoUrl = useRef(photoUrl);
  if (prevPhotoUrl.current !== photoUrl) {
    prevPhotoUrl.current = photoUrl;
    setImgError(false);
  }

  const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Client-side validation
    const allowed = ['image/jpeg', 'image/png', 'image/gif'];
    if (!allowed.includes(file.type)) {
      setError('Only JPG, PNG, GIF allowed');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Max size is 2 MB');
      return;
    }

    setError(null);
    setUploading(true);

    // Instant preview
    const localUrl = URL.createObjectURL(file);
    setPreviewUrl(localUrl);

    try {
      const result = await uploadProfilePhoto(file);
      // Update auth store so Sidebar & all components reflect the new photo
      if (user) {
        setUser({ ...user, profile_photo: result.photo } as any);
      }
      onUploaded?.(result.photo);
    } catch (err: unknown) {
      setPreviewUrl(null);
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
      // Reset input so same file can be re-selected
      if (inputRef.current) inputRef.current.value = '';
    }
  }, [user, setUser, onUploaded]);

  return (
    <div className={`relative inline-block ${className}`}>
      <div
        className={`${s.container} rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center text-white font-bold ${s.text} overflow-hidden shadow-lg flex-shrink-0 ${
          editable ? 'cursor-pointer group' : ''
        }`}
        onClick={editable ? () => inputRef.current?.click() : undefined}
        title={editable ? 'Click to change photo' : undefined}
      >
        {photoUrl && !imgError ? (
          <img
            src={photoUrl}
            alt={name || 'Profile'}
            className="w-full h-full object-cover"
            onError={() => setImgError(true)}
          />
        ) : (
          initial
        )}

        {/* Upload overlay */}
        {editable && !uploading && (
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all duration-200 flex items-center justify-center rounded-2xl">
            <Camera className={`${s.camera} text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200`} />
          </div>
        )}

        {/* Loading spinner */}
        {uploading && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-2xl">
            <Loader2 className={`${s.camera} text-white animate-spin`} />
          </div>
        )}
      </div>

      {/* Hidden file input */}
      {editable && (
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/gif"
          className="hidden"
          onChange={handleFileChange}
        />
      )}

      {/* Error tooltip */}
      {error && (
        <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap bg-red-600 text-white text-xs px-2 py-1 rounded shadow-lg z-10">
          {error}
        </div>
      )}
    </div>
  );
};

export default ProfileAvatar;
