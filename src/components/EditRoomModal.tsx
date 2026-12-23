import React, { useState } from 'react';
import { X } from 'lucide-react';
import { Room } from '../types';
import { sb, uploadToCloudinary } from '../lib/supabase';

interface Props {
  room: Room | null;
  onClose: () => void;
  onSaved: (updated: Room) => void;
  onToast: (msg: string) => void;
}

export const EditRoomModal: React.FC<Props> = ({ room, onClose, onSaved, onToast }) => {
  const [name, setName] = useState(room?.name || '');
  const [desc, setDesc] = useState(room?.desc || '');
  const [mood, setMood] = useState(room?.moodLabel || 'CREATOR');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  if (!room) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const profileImage = avatarFile ? await uploadToCloudinary(avatarFile) : room.profileImage || '';
      const coverImage = coverFile ? await uploadToCloudinary(coverFile) : room.coverImage || '';
      const { error } = await sb
        .from('rooms')
        .update({
          name: name.trim(),
          description: desc.trim(),
          mood_label: mood.trim() || 'CREATOR',
          icon: profileImage,
          cover_image: coverImage,
        })
        .eq('id', room.id);
      if (error) throw error;
      onSaved({ ...room, name: name.trim(), desc: desc.trim(), moodLabel: mood.trim(), profileImage, coverImage });
      onToast('Room updated!');
      onClose();
    } catch {
      onToast('Could not update room.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <form onSubmit={handleSave} className="surface-card rounded-2xl w-full max-w-md p-5 space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold">Edit Room</h2>
          <button type="button" onClick={onClose} className="p-2 rounded-xl surface-elevated">
            <X className="w-4 h-4" />
          </button>
        </div>

        <input
          required
          maxLength={32}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Room name"
          className="w-full h-10 rounded-xl surface-elevated px-3 text-sm"
        />
        <textarea
          rows={2}
          maxLength={120}
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          placeholder="Room description"
          className="w-full rounded-xl surface-elevated p-3 text-sm"
        />
        <input
          maxLength={20}
          value={mood}
          onChange={(e) => setMood(e.target.value)}
          placeholder="Label (e.g. CREATOR, MUSIC)"
          className="w-full h-10 rounded-xl surface-elevated px-3 text-sm"
        />

        <div className="grid grid-cols-2 gap-2 text-xs">
          <label className="surface-elevated rounded-xl p-3 text-center cursor-pointer font-bold">
            {avatarFile ? avatarFile.name : 'Upload Profile Photo'}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => setAvatarFile(e.target.files?.[0] || null)} />
          </label>
          <label className="surface-elevated rounded-xl p-3 text-center cursor-pointer font-bold">
            {coverFile ? coverFile.name : 'Upload Cover Photo'}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => setCoverFile(e.target.files?.[0] || null)} />
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full h-10 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] font-extrabold text-sm disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
};
