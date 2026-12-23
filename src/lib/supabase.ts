import { createClient, User } from '@supabase/supabase-js';
import { CLOUDINARY_CLOUD_NAME, CLOUDINARY_UPLOAD_PRESET, SUPABASE_ANON_KEY, SUPABASE_URL, TAGS } from '../config';
import { Post, Reply, Room } from '../types';

export const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export const hdGoogleImg = (u?: string | null): string => {
  if (!u || typeof u !== 'string') return '';
  return u.includes('googleusercontent.com') ? u.replace(/=s\d+-c\b/, '=s400-c') : u;
};

export const getUserDisplayName = (user: User | null): string => {
  if (!user) return 'Guest';
  const m = user.user_metadata || {};
  return String(m.full_name || m.name || (user.email || '').split('@')[0] || 'Member').slice(0, 32);
};

export const getUserAvatar = (user: User | null): string => {
  if (!user) return '';
  const m = user.user_metadata || {};
  return hdGoogleImg(m.avatar_url || m.picture || '');
};

export const getUserPersonalRoomId = (user: User | null): string => {
  if (!user?.id) return '';
  return 'u-' + String(user.id).replace(/[^a-zA-Z0-9]/g, '').toLowerCase().slice(0, 12);
};

export const getCloudinaryPoster = (url?: string | null): string => {
  if (!url) return '';
  if (url.includes('res.cloudinary.com') && url.includes('/video/upload/')) {
    return url
      .replace('/video/upload/', '/video/upload/so_0,f_jpg,q_auto,w_720/')
      .replace(/\.(mp4|webm|mov|m4v|ogv)(\?.*)?$/i, '.jpg$2');
  }
  return '';
};

const extractTag = (str: string, s: string, e: string): { val: string | null; rest: string } => {
  const i = str.indexOf(s);
  if (i === -1) return { val: null, rest: str };
  const j = str.indexOf(e, i + s.length);
  if (j === -1) return { val: null, rest: str };
  return { val: str.slice(i + s.length, j), rest: str.slice(0, i) + str.slice(j + e.length) };
};

export const stripAllTags = (str: string): string => {
  let out = str || '';
  const pairs: [string, string][] = [
    [TAGS.R_S, TAGS.R_E],
    [TAGS.RD_S, TAGS.RD_E],
    [TAGS.IMG_S, TAGS.IMG_E],
    [TAGS.VID_S, TAGS.VID_E],
    [TAGS.CM_S, TAGS.CM_E],
  ];
  for (const [s, e] of pairs) {
    let safety = 0;
    while (out.includes(s) && out.includes(e) && safety < 10) {
      out = extractTag(out, s, e).rest;
      safety++;
    }
  }
  return out.trim();
};

export const parsePostRow = (row: Record<string, any>, rawReplies: Record<string, any>[]): Post | null => {
  const rawContent = String(row.content || '');
  if (rawContent.startsWith(TAGS.RD_S) || rawContent.includes('ROOMDEF:')) return null;

  const rm = extractTag(rawContent, TAGS.R_S, TAGS.R_E);
  const img = extractTag(rm.rest, TAGS.IMG_S, TAGS.IMG_E);
  const vid = extractTag(img.rest, TAGS.VID_S, TAGS.VID_E);

  let greatCount = Number(row.likes_count ?? row.likes ?? 0);
  const replies: Reply[] = [];

  for (const r of rawReplies) {
    const rc = String(r.content || '');
    if (rc.startsWith(TAGS.RX_S) && rc.endsWith(TAGS.RX_E)) {
      greatCount++;
      continue;
    }
    if (rc.startsWith(TAGS.RPT_S) || rc.startsWith(TAGS.SHR_S)) continue;
    const cm = extractTag(rc, TAGS.CM_S, TAGS.CM_E);
    replies.push({
      id: String(r.id),
      post_id: String(r.post_id),
      content: cm.rest.trim(),
      mediaUrl: cm.val || null,
      created_at: r.created_at,
    });
  }

  const roomId = row.room_id && row.room_id !== 'minds' ? String(row.room_id) : rm.val || 'minds';

  return {
    id: String(row.id),
    roomId,
    content: stripAllTags(vid.rest),
    photoUrl: row.image_url || img.val || null,
    videoUrl: row.video_url || vid.val || null,
    views: Number(row.views || 0),
    greatCount,
    reports: Number(row.reports || 0),
    created_at: row.created_at,
    replies,
  };
};

export const uploadToCloudinary = async (file: File): Promise<string> => {
  const isVideo = file.type.startsWith('video/');
  const resourceType = isVideo ? 'video' : 'image';
  const fd = new FormData();
  fd.append('file', file);
  fd.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(CLOUDINARY_CLOUD_NAME)}/${resourceType}/upload`,
    { method: 'POST', body: fd }
  );
  if (!res.ok) throw new Error('Upload failed');
  const data = await res.json();
  if (!data?.secure_url) throw new Error('No URL returned');
  return String(data.secure_url);
};

export const fetchRoomsAndPosts = async (): Promise<{ rooms: Room[]; posts: Post[] }> => {
  const [rRes, pRes] = await Promise.allSettled([
    sb.from('rooms').select('*').order('created_at', { ascending: true }),
    sb.from('posts').select('*').order('created_at', { ascending: false }).limit(30),
  ]);

  const rooms: Room[] = [];
  if (rRes.status === 'fulfilled' && Array.isArray(rRes.value.data)) {
    for (const r of rRes.value.data) {
      rooms.push({
        id: String(r.id),
        name: String(r.name || r.id),
        desc: String(r.description || ''),
        moodLabel: String(r.mood_label || 'COMMUNITY'),
        profileImage: hdGoogleImg(r.icon && String(r.icon).length > 4 ? String(r.icon) : ''),
        coverImage: String(r.cover_image || ''),
        isCustom: true,
      });
    }
  }

  const posts: Post[] = [];
  if (pRes.status === 'fulfilled' && Array.isArray(pRes.value.data)) {
    for (const row of pRes.value.data) {
      const p = parsePostRow(row, []);
      if (p && (p.content || p.photoUrl || p.videoUrl)) posts.push(p);
    }
  }

  return { rooms, posts };
};

export const ensurePersonalRoom = async (user: User, existingRooms: Room[]): Promise<Room | null> => {
  const rid = getUserPersonalRoomId(user);
  if (!rid) return null;
  const gName = getUserDisplayName(user);
  const gNameLower = gName.trim().toLowerCase();

  const found = existingRooms.find(
    (r) => r.id === rid || (r.isCustom && gNameLower && r.name.trim().toLowerCase() === gNameLower)
  );
  if (found) return found;

  const newRoom: Room = {
    id: rid,
    name: gName,
    desc: `${gName}'s room on Minds by SITH`,
    moodLabel: 'CREATOR',
    profileImage: getUserAvatar(user),
    coverImage: '',
    ownerUserId: user.id,
    isCustom: true,
  };

  await sb.from('rooms').insert([
    {
      id: newRoom.id,
      name: newRoom.name,
      icon: newRoom.profileImage || '',
      cover_image: '',
      description: newRoom.desc,
      mood_label: newRoom.moodLabel,
      is_custom: true,
    },
  ]);

  return newRoom;
};

export const logShareEvent = async (
  post: Post,
  user: User | null,
  event: 'share' | 'open',
  refCode: string
) => {
  const meta = {
    event,
    ref: refCode.slice(0, 32),
    name: getUserDisplayName(user),
    email: user?.email || '',
    isVideo: Boolean(post.videoUrl),
    roomId: post.roomId || 'minds',
    at: new Date().toISOString(),
  };
  await sb.from('replies').insert([{ post_id: post.id, content: `${TAGS.SHR_S}${JSON.stringify(meta)}${TAGS.SHR_E}` }]);
};
