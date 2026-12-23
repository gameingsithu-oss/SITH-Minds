import React, { useState } from 'react';
import { Flag, MessageCircle, Share2, Send, Image as ImageIcon } from 'lucide-react';
import { User } from '@supabase/supabase-js';
import { Post, Room } from '../types';
import { MINDS_ROOM, TAGS } from '../config';
import { getCloudinaryPoster, logShareEvent, sb, uploadToCloudinary } from '../lib/supabase';
import { GreatBulbIcon } from './Icons';

interface Props {
  post: Post;
  room: Room;
  user: User | null;
  onOpenRoom: (roomId: string) => void;
  onRequireAuth: () => void;
  onToast: (msg: string) => void;
  onReplyAdded: (postId: string, content: string, mediaUrl?: string | null) => void;
}

export const PostCard: React.FC<Props> = ({
  post,
  room,
  user,
  onOpenRoom,
  onRequireAuth,
  onToast,
  onReplyAdded,
}) => {
  const isMinds = post.roomId === 'minds';
  const [liked, setLiked] = useState(false);
  const [greatCount, setGreatCount] = useState(post.greatCount);
  const [showComments, setShowComments] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [replyFile, setReplyFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);

  const poster = getCloudinaryPoster(post.videoUrl);

  const handleGreat = async () => {
    if (!user) return onRequireAuth();
    if (liked) return;
    setLiked(true);
    setGreatCount((c) => c + 1);
    await sb.from('replies').insert([{ post_id: post.id, content: `${TAGS.RX_S}great${TAGS.RX_E}` }]);
  };

  const handleShare = async () => {
    const ref = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const url = `${window.location.origin}${window.location.pathname}?post=${encodeURIComponent(post.id)}&ref=${encodeURIComponent(ref)}`;
    logShareEvent(post, user, 'share', ref).catch(() => {});
    try {
      if (navigator.share && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) {
        await navigator.share({ title: 'Minds by SITH', url });
      } else {
        await navigator.clipboard.writeText(url);
        onToast('Link copied!');
      }
    } catch {
      try {
        await navigator.clipboard.writeText(url);
        onToast('Link copied!');
      } catch {
        onToast('Copy link: ' + url);
      }
    }
  };

  const handleReportPost = async () => {
    if (!user) return onRequireAuth();
    const meta = { type: 'post', reason: 'Reported by user', at: new Date().toISOString() };
    await sb.from('replies').insert([{ post_id: post.id, content: `${TAGS.RPT_S}${JSON.stringify(meta)}${TAGS.RPT_E}` }]);
    onToast('Report sent to Admin!');
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return onRequireAuth();
    if (!replyText.trim() && !replyFile) return;
    setSending(true);
    try {
      let mediaUrl: string | null = null;
      if (replyFile) {
        if (replyFile.type.startsWith('video/')) {
          const url = URL.createObjectURL(replyFile);
          const dur = await new Promise<number>((res) => {
            const v = document.createElement('video');
            v.preload = 'metadata';
            v.onloadedmetadata = () => { URL.revokeObjectURL(url); res(v.duration || 0); };
            v.onerror = () => { URL.revokeObjectURL(url); res(0); };
            v.src = url;
          });
          if (dur > 60) {
            onToast('Comment videos must be 60 seconds or shorter.');
            setSending(false);
            return;
          }
        }
        mediaUrl = await uploadToCloudinary(replyFile);
      }
      const packed = mediaUrl ? `${replyText.trim()}${TAGS.CM_S}${mediaUrl}${TAGS.CM_E}` : replyText.trim();
      const { error } = await sb.from('replies').insert([{ post_id: post.id, content: packed }]);
      if (!error) {
        onReplyAdded(post.id, replyText.trim(), mediaUrl);
        setReplyText('');
        setReplyFile(null);
        onToast('Comment posted!');
      }
    } catch {
      onToast('Could not upload comment media.');
    } finally {
      setSending(false);
    }
  };

  return (
    <article className="surface-card rounded-2xl p-4 sm:p-5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onOpenRoom(isMinds ? MINDS_ROOM.id : room.id)}
          className="flex items-center gap-2.5 min-w-0 text-left"
        >
          {isMinds ? (
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] flex items-center justify-center shrink-0">
              <GreatBulbIcon active size={22} />
            </div>
          ) : room.profileImage ? (
            <img
              src={room.profileImage}
              alt={room.name}
              loading="lazy"
              decoding="async"
              className="w-9 h-9 rounded-full object-cover border-2 border-[var(--accent)] shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-[var(--accent-soft)] border border-[var(--accent-border)] flex items-center justify-center font-bold text-sm text-[var(--accent)] shrink-0">
              {room.name.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <div className="font-bold text-[15px] truncate">{isMinds ? 'Minds' : room.name}</div>
            <div className="text-[11px] font-mono text-[var(--text-muted)]">
              {new Date(post.created_at).toLocaleDateString()}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={handleReportPost}
          title="Report post"
          className="p-2 rounded-xl text-[var(--text-muted)] hover:text-rose-400 transition"
        >
          <Flag className="w-4 h-4" />
        </button>
      </div>

      {post.content && (
        <p className="text-[15px] leading-relaxed whitespace-pre-wrap break-words">{post.content}</p>
      )}

      {post.photoUrl && (
        <img
          src={post.photoUrl}
          alt="Post attachment"
          loading="lazy"
          decoding="async"
          className="w-full max-h-[520px] object-contain rounded-xl bg-black/40"
        />
      )}

      {post.videoUrl && (
        <video
          src={post.videoUrl}
          poster={poster || undefined}
          controls
          playsInline
          preload="none"
          className="w-full max-h-[520px] rounded-xl bg-black"
        />
      )}

      <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] text-xs font-semibold">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleGreat}
            className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition ${
              liked ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'surface-elevated text-[var(--text-secondary)]'
            }`}
          >
            <GreatBulbIcon active={liked} size={18} />
            <span>Great {greatCount > 0 ? greatCount : ''}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowComments((s) => !s)}
            className="px-3 py-1.5 rounded-xl surface-elevated text-[var(--text-secondary)] flex items-center gap-1.5"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{post.replies.length > 0 ? post.replies.length : 'Comments'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleShare}
          className="p-2 rounded-xl surface-elevated text-[var(--text-secondary)] hover:text-[var(--accent)]"
          aria-label="Share"
        >
          <Share2 className="w-4 h-4" />
        </button>
      </div>

      {showComments && (
        <div className="pt-2 space-y-2.5 border-t border-[var(--border-subtle)]">
          {post.replies.map((r) => (
            <div key={r.id} className="surface-elevated rounded-xl p-2.5 text-sm space-y-1.5">
              {r.content && <p className="whitespace-pre-wrap break-words">{r.content}</p>}
              {r.mediaUrl &&
                (/\.(mp4|webm|mov)(\?|$)/i.test(r.mediaUrl) ? (
                  <video src={r.mediaUrl} controls playsInline preload="none" className="max-h-48 rounded-lg bg-black" />
                ) : (
                  <img src={r.mediaUrl} alt="Comment media" loading="lazy" decoding="async" className="max-h-44 rounded-lg object-contain" />
                ))}
            </div>
          ))}

          <form onSubmit={handleSendReply} className="flex items-center gap-2">
            <label className="p-2 rounded-xl surface-elevated cursor-pointer text-[var(--text-secondary)] hover:text-[var(--accent)]" title="Attach photo, GIF or <=60s video">
              <ImageIcon className="w-4 h-4" />
              <input
                type="file"
                accept="image/*,video/*"
                className="hidden"
                onChange={(e) => setReplyFile(e.target.files?.[0] || null)}
              />
            </label>
            <input
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder={replyFile ? `Attached: ${replyFile.name}` : 'Write an anonymous comment...'}
              className="flex-1 h-9 rounded-xl surface-elevated px-3 text-sm focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending}
              className="h-9 px-3 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] font-bold text-xs flex items-center gap-1 disabled:opacity-60"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </article>
  );
};
