export const SUPABASE_URL = 'https://ewnlknnqnfqmswdgwadz.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_CxAVQT7Pbk0sXOuzRaJE1A_N-o_ESWm';

export const CLOUDINARY_CLOUD_NAME = 'etfwkvox';
export const CLOUDINARY_UPLOAD_PRESET = 'sith_minds';

export const TAGS = {
  R_S: '\u2063R:', R_E: ':R\u2063',
  RD_S: '\u2063ROOMDEF:', RD_E: ':ROOMDEF\u2063',
  RX_S: '\u2063RX:', RX_E: ':RX\u2063',
  CM_S: '\u2063CM:', CM_E: ':CM\u2063',
  RPT_S: '\u2063RPT:', RPT_E: ':RPT\u2063',
  SHR_S: '\u2063SHR:', SHR_E: ':SHR\u2063',
  IMG_S: '\u2063IMG:', IMG_E: ':IMG\u2063',
  VID_S: '\u2063VID:', VID_E: ':VID\u2063',
} as const;

export const MINDS_ROOM = {
  id: 'minds',
  name: 'Minds',
  desc: 'Post anonymously — no name, no room, just your thoughts.',
  moodLabel: 'ANONYMOUS',
  isCustom: false,
};

export const BUILTIN_ROOMS = [
  {
    id: 'music',
    name: 'Music & Vibes',
    desc: 'Late night playlists, tracks, singing & calm beats.',
    moodLabel: 'MUSIC',
    isCustom: false,
  },
  {
    id: 'memes',
    name: 'Memes & Chaos',
    desc: 'Light laughs, campus humor, GIFs & duels.',
    moodLabel: 'MEMES',
    isCustom: false,
  },
];
