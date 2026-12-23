import React, { useState } from 'react';
import { X, Image as ImageIcon, Film } from 'lucide-react';
import { Room } from '../types';
import { TAGS } from '../config';
import { sb, uploadToCloudinary } from '../lib/supabase';
import { GreatBulbIcon } from './Icons';

interface Props {
  open: boolean;
  onClose: () => void;
  defaultRoomId: string;
  myRooms: Room[];
  onPosted: () => void;
  onToast: (msg: string) => void;
}

export const ComposerModal: React.FC<Props> = ({
  open,
  onClose,
  defaultRoomId,
  myRooms,
  onPosted,
  onToast,
}) => {
  const [targetRoom, setTargetRoom] = useState(defaultRoomId || myRooms[0]?.id || 'minds');
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [posting, setPosting] = useState(false);

  if (!open) return null;

  const isMinds = targetRoom === 'minds';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() && !file) return;
    setPosting(true);
    try {
      let photoUrl: string | null = null;
      let videoUrl: string | null = null;
      if (file) {
        const url = await uploadToCloudinary(file);
        if (file.type.startsWith('video/')) videoUrl = url;
        else photoUrl = url;
      }
      let packed = text.trim();
      if (targetRoom !== 'minds') packed = `${TAGS.R_S}${targetRoom}${TAGS.R_E}${packed}`;
      if (photoUrl) packed += `${TAGS.IMG_S}${photoUrl}${TAGS.IMG_E}`;
      if (videoUrl) packed += `${TAGS.VID_S}${videoUrl}${TAGS.VID_E}`;

      const { error } = await sb.from('posts').insert([
        {
          room_id: targetRoom,
          content: packed,
          image_url: photoUrl,
          video_url: videoUrl,
          status: 'active',
        },
      ]);
      if (error) throw error;
      setText('');
      setFile(null);
      onToast(isMinds ? 'Posted anonymously in Minds!' : 'Posted to your room!');
      onPosted();
      onClose();
    } catch {
      onToast('Upload failed. Please try again.');
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="surface-card rounded-2xl w-full max-w-lg p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold">Create &amp; Upload</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Post to your room, or tap Minds next to it to share anonymously.
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-xl surface-elevated">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Room FIRST on left, Minds NEXT TO IT on right */}
        <div className="flex flex-wrap gap-2">
          {myRooms.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setTargetRoom(r.id)}
              className={`h-8 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 border ${
                targetRoom === r.id
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'surface-elevated text-[var(--text-secondary)] border-[var(--border-subtle)]'
              }`}
            >
              {r.profileImage && <img src={r.profileImage} alt="" className="w-4 h-4 rounded-full object-cover" />}
              <span>{r.name}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => setTargetRoom('minds')}
            className={`h-8 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 border ${
              isMinds
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'surface-elevated text-[var(--text-secondary)] border-[var(--border-subtle)]'
            }`}
          >
            <GreatBulbIcon active={isMinds} size={16} />
            <span>Minds (Anonymous)</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <textarea
            rows={4}
            maxLength={500}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={isMinds ? 'Share anonymously in Minds...' : 'Share something in your room...'}
            className="w-full rounded-xl surface-elevated p-3 text-sm focus:outline-none resize-none"
          />

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex gap-2">
              <label className="h-9 px-3 rounded-xl surface-elevated flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                <ImageIcon className="w-4 h-4" />
                <span>Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </label>
              <label className="h-9 px-3 rounded-xl surface-elevated flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                <Film className="w-4 h-4" />
                <span>Video</span>
                <input
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={posting || (!text.trim() && !file)}
              className="h-9 px-5 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] font-extrabold text-xs disabled:opacity-50"
            >
              {posting ? 'Uploading...' : 'Post'}
            </button>
          </div>
          {file && <p className="text-xs text-[var(--accent)]">Selected: {file.name}</p>}
        </form>
      </div>
    </div>
  );
};
