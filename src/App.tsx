import React, { useEffect, useMemo, useRef, useState } from 'react';
import { User } from '@supabase/supabase-js';
import { Flame, Home, LayoutGrid, Plus, Search, Sun, Moon, User as UserIcon, Edit3 } from 'lucide-react';
import { BUILTIN_ROOMS, MINDS_ROOM } from './config';
import { NavTab, Post, Room } from './types';
import {
  ensurePersonalRoom,
  fetchRoomsAndPosts,
  getUserAvatar,
  getUserDisplayName,
  getUserPersonalRoomId,
  logShareEvent,
  sb,
} from './lib/supabase';
import { GreatBulbIcon, SithLogo } from './components/Icons';
import { PostCard } from './components/PostCard';
import { ComposerModal } from './components/ComposerModal';
import { EditRoomModal } from './components/EditRoomModal';
import { AuthModal } from './components/AuthModal';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<NavTab>('home');
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [light, setLight] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [authOpen, setAuthOpen] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const lastUidRef = useRef<string>('__init__');

  const toast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(''), 2800);
  };

  useEffect(() => {
    document.documentElement.classList.toggle('light', light);
  }, [light]);

  const loadData = async () => {
    setLoading(true);
    const data = await fetchRoomsAndPosts();
    setRooms(data.rooms);
    setPosts(data.posts);
    setLoading(false);

    // Handle ?post=<id>&ref=<code> WhatsApp/forwarded link tracking
    const params = new URLSearchParams(window.location.search);
    const pid = params.get('post');
    const refCode = (params.get('ref') || '').trim();
    if (pid && refCode) {
      const key = `mbs_ref_seen_${pid}_${refCode}`;
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, '1');
        const found = data.posts.find((p) => p.id === pid);
        if (found) logShareEvent(found, user, 'open', refCode).catch(() => {});
      }
    }
  };

  useEffect(() => {
    loadData();
    sb.auth.getSession().then(({ data }) => {
      const u = data?.session?.user || null;
      lastUidRef.current = u?.id || '';
      setUser(u);
    });
    const { data: sub } = sb.auth.onAuthStateChange((_ev, session) => {
      const u = session?.user || null;
      const uid = u?.id || '';
      if (uid === lastUidRef.current) return;
      lastUidRef.current = uid;
      setUser(u);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!user || loading) return;
    ensurePersonalRoom(user, rooms)
      .then((rm) => {
        if (rm && !rooms.some((x) => x.id === rm.id)) {
          setRooms((prev) => [...prev, rm]);
          toast(`Your room "${rm.name}" is ready!`);
        }
      })
      .catch(() => {});
  }, [user, loading]);

  const allRooms = useMemo(() => {
    const map = new Map<string, Room>();
    BUILTIN_ROOMS.forEach((r) => map.set(r.id, r));
    rooms.forEach((r) => map.set(r.id, r));
    return Array.from(map.values());
  }, [rooms]);

  const myRoomId = getUserPersonalRoomId(user);
  const myRooms = useMemo(() => {
    if (!user) return [];
    const gLower = getUserDisplayName(user).trim().toLowerCase();
    return allRooms.filter(
      (r) => r.id === myRoomId || (r.isCustom && gLower && r.name.trim().toLowerCase() === gLower)
    );
  }, [allRooms, user, myRoomId]);

  const getRoom = (id: string): Room => {
    if (id === 'minds') return MINDS_ROOM;
    return allRooms.find((r) => r.id === id) || MINDS_ROOM;
  };

  const filteredPosts = useMemo(() => {
    let list = [...posts];
    if (activeRoomId) list = list.filter((p) => p.roomId === activeRoomId);
    else if (tab === 'minds') list = list.filter((p) => p.roomId === 'minds');
    else if (tab === 'top') list.sort((a, b) => b.greatCount + b.views - (a.greatCount + a.views));
    const q = search.trim().toLowerCase();
    if (q) list = list.filter((p) => p.content.toLowerCase().includes(q));
    return list;
  }, [posts, activeRoomId, tab, search]);

  const matchingRooms = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return allRooms.filter((r) => r.name.toLowerCase().includes(q) || r.desc.toLowerCase().includes(q));
  }, [allRooms, search]);

  const openComposer = () => {
    if (!user) return setAuthOpen(true);
    setComposerOpen(true);
  };

  const activeRoom = activeRoomId ? getRoom(activeRoomId) : null;
  const isOwnerOfActive = Boolean(activeRoom && myRooms.some((r) => r.id === activeRoom.id));

  return (
    <div className="min-h-screen flex justify-center">
      <div className="w-full max-w-6xl flex gap-6 px-4 pb-24 lg:pb-8">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex flex-col w-64 shrink-0 sticky top-0 h-screen py-5 justify-between border-r border-[var(--border-subtle)] pr-4">
          <div className="space-y-4 overflow-y-auto no-scrollbar">
            <button
              type="button"
              onClick={() => { setTab('home'); setActiveRoomId(null); }}
              className="flex items-center gap-2.5 px-1"
            >
              <SithLogo className="w-8 h-8 text-[var(--text-primary)]" />
              <div className="text-left">
                <div className="font-extrabold text-sm tracking-wide">Minds <span className="text-[var(--accent)]">SITH</span></div>
                <div className="text-[11px] text-[var(--text-muted)]">Community</div>
              </div>
            </button>

            <button
              type="button"
              onClick={openComposer}
              className="w-full h-11 rounded-2xl bg-[var(--accent)] text-[var(--accent-text)] font-extrabold text-sm flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" /> New Post
            </button>

            <nav className="space-y-1 text-sm font-semibold">
              {[
                ['home', 'Home', <Home key="h" className="w-4 h-4" />],
                ['top', 'Top', <Flame key="t" className="w-4 h-4" />],
                ['rooms', 'Rooms', <LayoutGrid key="r" className="w-4 h-4" />],
                ['minds', 'Minds', <GreatBulbIcon key="m" active={tab === 'minds' && !activeRoomId} size={18} />],
                ['me', 'Me', <UserIcon key="u" className="w-4 h-4" />],
              ].map(([id, label, icon]) => (
                <button
                  key={id as string}
                  type="button"
                  onClick={() => { setTab(id as NavTab); setActiveRoomId(null); }}
                  className={`w-full h-10 px-3 rounded-xl flex items-center gap-2.5 ${
                    tab === id && !activeRoomId ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-bold' : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {icon} <span>{label as string}</span>
                </button>
              ))}
            </nav>

            <div className="space-y-1 pt-2 border-t border-[var(--border-subtle)]">
              <div className="px-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">Rooms</div>
              {allRooms.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setActiveRoomId(r.id)}
                  className={`w-full h-10 px-2.5 rounded-xl flex items-center gap-2 text-sm truncate ${
                    activeRoomId === r.id ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-bold' : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {r.profileImage ? (
                    <img src={r.profileImage} alt="" loading="lazy" decoding="async" className="w-6 h-6 rounded-md object-cover shrink-0" />
                  ) : (
                    <span className="w-6 h-6 rounded-md surface-elevated flex items-center justify-center text-[11px] font-bold shrink-0">
                      {r.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="truncate">{r.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
            <button
              type="button"
              onClick={() => setLight((l) => !l)}
              className="w-full h-9 rounded-xl surface-elevated text-xs font-bold flex items-center justify-center gap-2"
            >
              {light ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              <span>{light ? 'Dark Mode' : 'Light Mode'}</span>
            </button>
            {user ? (
              <button
                type="button"
                onClick={() => sb.auth.signOut()}
                className="w-full p-2 rounded-xl surface-elevated flex items-center gap-2 text-left"
              >
                {getUserAvatar(user) ? (
                  <img src={getUserAvatar(user)} alt="" className="w-8 h-8 rounded-full object-cover border border-[var(--accent)]" />
                ) : (
                  <span className="w-8 h-8 rounded-full bg-[var(--accent-soft)] flex items-center justify-center text-xs font-bold">
                    {getUserDisplayName(user).charAt(0)}
                  </span>
                )}
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">{getUserDisplayName(user)}</div>
                  <div className="text-[10px] text-[var(--text-muted)]">Tap to Sign out</div>
                </div>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="w-full h-10 rounded-xl bg-white text-zinc-900 font-bold text-xs shadow"
              >
                Sign in with Google
              </button>
            )}
          </div>
        </aside>

        {/* Main Feed */}
        <main className="flex-1 min-w-0 py-4 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search posts or rooms..."
              className="w-full h-11 rounded-2xl surface-card pl-10 pr-4 text-sm focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          {matchingRooms.length > 0 && (
            <div className="surface-card rounded-2xl p-3 space-y-2">
              <div className="text-[11px] font-bold uppercase text-[var(--text-muted)]">Matching Rooms</div>
              <div className="flex flex-wrap gap-2">
                {matchingRooms.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => { setActiveRoomId(r.id); setSearch(''); }}
                    className="h-8 px-3 rounded-xl surface-elevated text-xs font-bold flex items-center gap-1.5"
                  >
                    <span>{r.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeRoom && (
            <div className="surface-card rounded-2xl overflow-hidden">
              <div
                className="h-28 w-full bg-cover bg-center"
                style={
                  activeRoom.coverImage
                    ? { backgroundImage: `url(${activeRoom.coverImage})` }
                    : { background: 'linear-gradient(135deg,#181b24 0%,#262b38 50%,#11141c 100%)' }
                }
              />
              <div className="p-4 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-3">
                  {activeRoom.id === 'minds' ? (
                    <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent-border)] flex items-center justify-center">
                      <GreatBulbIcon active size={28} />
                    </div>
                  ) : activeRoom.profileImage ? (
                    <img src={activeRoom.profileImage} alt={activeRoom.name} className="w-12 h-12 rounded-2xl object-cover border-2 border-[var(--accent)]" />
                  ) : (
                    <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] flex items-center justify-center font-extrabold text-lg">
                      {activeRoom.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <h2 className="text-lg font-extrabold">{activeRoom.name}</h2>
                    <p className="text-xs text-[var(--text-secondary)]">{activeRoom.desc}</p>
                  </div>
                </div>
                {isOwnerOfActive && (
                  <button
                    type="button"
                    onClick={() => setEditingRoom(activeRoom)}
                    className="h-8 px-3 rounded-xl bg-[var(--accent)] text-[var(--accent-text)] font-bold text-xs flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit Room
                  </button>
                )}
              </div>
            </div>
          )}

          {tab === 'rooms' && !activeRoomId ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {allRooms.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setActiveRoomId(r.id)}
                  className="surface-card rounded-2xl overflow-hidden text-left group"
                >
                  <div
                    className="aspect-[16/9] w-full bg-cover bg-center"
                    style={
                      r.coverImage
                        ? { backgroundImage: `url(${r.coverImage})` }
                        : { background: 'linear-gradient(135deg,#181b24 0%,#262b38 50%,#11141c 100%)' }
                    }
                  />
                  <div className="p-4 flex items-center gap-3">
                    {r.profileImage ? (
                      <img src={r.profileImage} alt="" loading="lazy" decoding="async" className="w-9 h-9 rounded-full object-cover border border-[var(--accent)]" />
                    ) : (
                      <span className="w-9 h-9 rounded-full bg-[var(--accent-soft)] flex items-center justify-center font-bold text-sm">
                        {r.name.charAt(0).toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0">
                      <div className="font-extrabold truncate">{r.name}</div>
                      <div className="text-xs text-[var(--text-secondary)] truncate">{r.desc}</div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : loading ? (
            <div className="surface-card rounded-2xl p-10 text-center text-sm text-[var(--text-muted)]">
              Loading Minds by SITH...
            </div>
          ) : filteredPosts.length === 0 ? (
            <div className="surface-card rounded-2xl p-10 text-center text-sm text-[var(--text-muted)]">
              No posts yet. Tap <strong>+ New Post</strong> to share!
            </div>
          ) : (
            <div className="space-y-4">
              {filteredPosts.map((p) => (
                <PostCard
                  key={p.id}
                  post={p}
                  room={getRoom(p.roomId)}
                  user={user}
                  onOpenRoom={(rid) => setActiveRoomId(rid)}
                  onRequireAuth={() => setAuthOpen(true)}
                  onToast={toast}
                  onReplyAdded={(pid, content, mediaUrl) => {
                    setPosts((prev) =>
                      prev.map((item) =>
                        item.id === pid
                          ? {
                              ...item,
                              replies: [
                                ...item.replies,
                                { id: 'tmp-' + Date.now(), post_id: pid, content, mediaUrl, created_at: new Date().toISOString() },
                              ],
                            }
                          : item
                      )
                    );
                  }}
                />
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 surface-card border-x-0 border-b-0 h-16 flex items-center justify-around px-2">
        <button type="button" onClick={() => { setTab('home'); setActiveRoomId(null); }} className="flex flex-col items-center text-[11px] font-semibold">
          <Home className="w-5 h-5" /> Home
        </button>
        <button type="button" onClick={() => { setTab('rooms'); setActiveRoomId(null); }} className="flex flex-col items-center text-[11px] font-semibold">
          <LayoutGrid className="w-5 h-5" /> Rooms
        </button>
        <button type="button" onClick={openComposer} className="w-12 h-12 rounded-2xl bg-[var(--accent)] text-[var(--accent-text)] flex items-center justify-center shadow-lg">
          <Plus className="w-6 h-6" />
        </button>
        <button type="button" onClick={() => { setTab('minds'); setActiveRoomId(null); }} className="flex flex-col items-center text-[11px] font-semibold">
          <GreatBulbIcon active={tab === 'minds'} size={20} /> Minds
        </button>
        <button type="button" onClick={() => (user ? setTab('me') : setAuthOpen(true))} className="flex flex-col items-center text-[11px] font-semibold">
          <UserIcon className="w-5 h-5" /> Me
        </button>
      </nav>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} onToast={toast} />
      <ComposerModal
        open={composerOpen}
        onClose={() => setComposerOpen(false)}
        defaultRoomId={activeRoomId && isOwnerOfActive ? activeRoomId : myRooms[0]?.id || 'minds'}
        myRooms={myRooms}
        onPosted={loadData}
        onToast={toast}
      />
      <EditRoomModal
        room={editingRoom}
        onClose={() => setEditingRoom(null)}
        onSaved={(updated) => setRooms((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))}
        onToast={toast}
      />

      {toastMsg && (
        <div className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-full bg-[var(--accent)] text-[var(--accent-text)] text-xs font-extrabold shadow-xl">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
