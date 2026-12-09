'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle, ArrowLeft, BadgeCheck, Camera, CheckCheck, ChevronDown, FileUp, Info,
  Megaphone, MessageCircle, Mic, MoreVertical, Paperclip, Phone, Plus, Search, Send, Settings2,
  ShieldCheck, Smile, UserPlus, Users, Video, X,
} from 'lucide-react';
import * as api from './api';
import type { BootstrapPayload, MessagingConversation, MessagingMessage, MessagingUser } from './types';
import './messaging.css';

type Props = { portal: 'eyewitness' | 'subscriber' };
type ActiveCall = {
  kind: 'voice' | 'video';
  callId: string;
  status: 'connecting' | 'connected';
  remoteUsers: Array<string | number>;
};

function initials(user?: Partial<MessagingUser>, title = '') {
  return user?.initials || title.split(/\s+/).map(x => x[0]).join('').slice(0, 2).toUpperCase() || '?';
}
function Avatar({ user, title, size = 'md' }: { user?: MessagingUser; title: string; size?: 'sm' | 'md' | 'lg' }) {
  return <div aria-hidden className={`avatar avatar-${size} ${user?.online ? 'avatar-online' : ''}`}>{initials(user, title)}</div>;
}
function formatTime(value?: string) {
  if (!value) return '';
  return new Date(value).toLocaleTimeString('en-NG', { hour: 'numeric', minute: '2-digit' });
}

export default function MessagingPage({ portal }: Props) {
  const [boot, setBoot] = useState<BootstrapPayload | null>(null);
  const [selected, setSelected] = useState<MessagingConversation | null>(null);
  const [messages, setMessages] = useState<MessagingMessage[]>([]);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'unread' | 'groups'>('all');
  const [input, setInput] = useState('');
  const [reply, setReply] = useState<MessagingMessage | null>(null);
  const [drawer, setDrawer] = useState<'info' | 'new' | null>(null);
  const [call, setCall] = useState<ActiveCall | null>(null);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error' | 'reconnecting'>('loading');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [groupTitle, setGroupTitle] = useState('');
  const [selectedUsers, setSelectedUsers] = useState<(string | number)[]>([]);
  const [actionError, setActionError] = useState('');
  const [attachment, setAttachment] = useState<File | null>(null);
  const [typing, setTyping] = useState(false);
  const [incomingCall, setIncomingCall] = useState<any>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<any>(null);
  const bridgeAttemptedRef = useRef(false);
  const selectedRef = useRef<MessagingConversation | null>(null);
  const agoraRef = useRef<{ client?: any; tracks: any[]; timer?: ReturnType<typeof setTimeout> }>({ tracks: [] });
  selectedRef.current = selected;

  const load = useCallback(async () => {
    setStatus('loading'); setError('');
    try {
      let value: BootstrapPayload;
      try {
        value = await api.getBootstrap();
      } catch (bootstrapError) {
        if (
          bootstrapError instanceof api.MessagingApiError
          && bootstrapError.status === 401
          && !bridgeAttemptedRef.current
        ) {
          bridgeAttemptedRef.current = true;
          try {
            await api.bridgeAccountSession();
            value = await api.getBootstrap();
          } catch (bridgeError) {
            if (
              bridgeError instanceof api.MessagingApiError
              && bridgeError.status === 401
            ) {
              window.location.assign(`/login?role=${portal}`);
              return;
            }
            throw bridgeError;
          }
        } else {
          throw bootstrapError;
        }
      }
      setBoot(value); setStatus('ready');
      if (!selected && value.conversations?.[0]) setSelected(value.conversations[0]);
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to load messages.'); setStatus('error'); }
  }, [portal]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => () => {
    const active = agoraRef.current;
    if (active.timer) clearTimeout(active.timer);
    active.tracks.forEach(track => { track.stop?.(); track.close?.(); });
    active.client?.leave?.();
  }, []);
  useEffect(() => {
    if (!selected) return;
    let alive = true;
    api.getConversation(selected.id).then(raw => { if (alive) setMessages(api.normalizeMessages(raw)); })
      .catch(e => setActionError(e instanceof Error ? e.message : 'Unable to load this conversation.'));
    api.postRead(selected.id).catch(() => undefined);
    return () => { alive = false; };
  }, [selected]);
  useEffect(() => {
    let active = true;
    if (!boot?.realtimeUrl && !boot?.socketUrl) return;
    (async () => {
      try {
        const ticket = await api.socketTicket();
        const mod = await import('socket.io-client');
        if (!active) return;
        const socket = mod.io(boot.socketUrl || boot.realtimeUrl, {
          auth: { ticket: ticket.ticket || ticket.data?.ticket },
          autoConnect: false,
        });
        socketRef.current = socket;
        let refreshingTicket = false;
        socket.on('connect_error', async () => {
          setStatus('reconnecting');
          if (refreshingTicket || !active) return;
          refreshingTicket = true;
          try {
            const fresh = await api.socketTicket();
            if (!active) return;
            socket.auth = { ticket: fresh.ticket || fresh.data?.ticket };
            window.setTimeout(() => { if (active) socket.connect(); }, 750);
          } catch {
            window.setTimeout(() => { if (active) socket.connect(); }, 2_000);
          } finally {
            refreshingTicket = false;
          }
        });
        socket.on('connect', () => {
          setStatus('ready');
          for (const conversation of boot.conversations) {
            socket.emit('conversation:join', { conversationId: conversation.id });
          }
          const activeConversation = selectedRef.current;
          if (activeConversation) {
            api.getConversation(activeConversation.id)
              .then(raw => setMessages(api.normalizeMessages(raw)))
              .catch(() => undefined);
          }
        });
        socket.on('message:new', (message: MessagingMessage) => {
          if (String(message.conversationId) !== String(selectedRef.current?.id)) return;
          setMessages(prev => prev.some(item => String(item.id) === String(message.id) || (item as any).clientId === (message as any).clientId) ? prev : [...prev, message]);
        });
        socket.on('typing:update', (event: any) => { if (String(event.conversationId) === String(selectedRef.current?.id)) setTyping(Boolean(event.isTyping)); });
        socket.on('receipt:update', (event: any) => setMessages(prev => prev.map(item => String(item.id) === String(event.messageId) ? { ...item, status: 'read' } : item)));
        socket.on('presence:update', (event: any) => setBoot(prev => prev ? { ...prev, conversations: prev.conversations.map(c => String(c.id) === String(event.conversationId) ? { ...c, members: c.members.map(m => String(m.id) === String(event.userId) ? { ...m, online: event.online } : m) } : c) } : prev));
        socket.on('call:invite', (event: any) => {
          const conversation = boot.conversations.find(item => String(item.id) === String(event.conversationId));
          if (conversation) {
            setSelected(conversation);
            setIncomingCall(event);
          }
        });
        socket.on('call:update', (event: any) => {
          if (event.status === 'ended') {
            void leaveCall(false);
          }
        });
        socket.on('broadcast:new', (broadcast: any) => {
          setBoot(current => current
            ? { ...current, broadcasts: [broadcast, ...(current.broadcasts || []).filter(item => item.id !== broadcast.id)] }
            : current);
        });
        socket.connect();
      } catch { setStatus('reconnecting'); }
    })();
    return () => { active = false; socketRef.current?.disconnect(); socketRef.current = null; };
  }, [boot?.realtimeUrl, boot?.socketUrl]);
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !selected) return;
    socket.emit('conversation:join', { conversationId: selected.id });
  }, [selected?.id]);
  useEffect(() => { const node = scrollRef.current; if (node?.scrollTo) node.scrollTo({ top: node.scrollHeight }); }, [messages]);

  const visible = useMemo(() => (boot?.conversations || []).filter(c => {
    const needle = query.toLowerCase();
    return (!needle || c.title.toLowerCase().includes(needle) || c.lastMessage?.body?.toLowerCase().includes(needle))
      && (filter === 'all' || (filter === 'unread' ? c.unreadCount > 0 : c.kind === 'group'));
  }), [boot?.conversations, filter, query]);
  const send = async () => {
    if (!selected || (!input.trim() && !attachment) || sending) return;
    setSending(true); setActionError('');
    try {
      const payload = { body: input.trim() || 'Attachment', clientId: crypto.randomUUID(), replyToId: reply?.id, replyTo: reply?.id, attachment: undefined };
      const raw = socketRef.current?.connected
        ? await new Promise<any>((resolve, reject) => {
          socketRef.current.emit('message:send', {
            conversationId: selected.id,
            body: payload.body,
            clientId: payload.clientId,
            replyToId: payload.replyToId,
          }, (result: any) => result?.ok
            ? resolve(result.message)
            : reject(new Error(result?.error?.message || 'Message could not be sent.')));
        })
        : await api.sendMessage(selected.id, payload as any);
      const message = (raw?.data || raw)?.message || (raw?.data || raw);
      if (attachment) {
        const uploaded = await api.uploadAttachment(selected.id, attachment, message.id);
        message.attachment = uploaded?.attachment || uploaded?.data || uploaded;
      }
      setMessages(prev => prev.some(item => String(item.id) === String(message.id))
        ? prev.map(item => String(item.id) === String(message.id) ? { ...item, ...message } : item)
        : [...prev, message]);
      setInput(''); setReply(null); setAttachment(null);
    } catch (e) { setActionError(e instanceof Error ? e.message : 'Message could not be sent.'); }
    finally { setSending(false); }
  };
  const doAction = async (action: string, payload?: unknown) => {
    if (!selected) return;
    try { await api.conversationAction(selected.id, action, payload); await load(); setDrawer(null); }
    catch (e) { setActionError(e instanceof Error ? e.message : 'That action could not be completed.'); }
  };
  const leaveCall = useCallback(async (signal = true) => {
    const active = agoraRef.current;
    if (active.timer) clearTimeout(active.timer);
    active.tracks.forEach(track => { track.stop?.(); track.close?.(); });
    await active.client?.leave?.().catch?.(() => undefined);
    agoraRef.current = { tracks: [] };
    if (signal && call?.callId && selected) {
      socketRef.current?.emit('call:update', {
        conversationId: selected.id,
        callId: call.callId,
        status: 'ended',
      });
    }
    setCall(null);
    setMuted(false);
    setCameraOff(false);
  }, [call?.callId, selected?.id]);

  const startCall = async (kind: 'voice' | 'video', existingCallId?: string) => {
    if (!selected) return;
    try {
      let callId = existingCallId;
      if (!callId && socketRef.current) {
        const signal = await new Promise<any>((resolve, reject) => {
          socketRef.current.emit(
            'call:invite',
            { conversationId: selected.id, callType: kind === 'video' ? 'video' : 'audio' },
            (result: any) => result?.ok
              ? resolve(result.call)
              : reject(new Error(result?.error?.message || 'Call could not start')),
          );
        });
        callId = signal.callId || signal.id;
      }
      const tokenResponse: any = await api.agoraToken(selected.id, kind, callId);
      const credentials = tokenResponse?.data || tokenResponse;
      if (typeof credentials.callId !== 'string') {
        throw new Error('The call server returned an invalid call identifier.');
      }
      const issuedCallId = credentials.callId;
      callId = issuedCallId;
      setCall({ kind, callId: issuedCallId, status: 'connecting', remoteUsers: [] });
      const importer = new Function('m', 'return import(m)') as (m: string) => Promise<any>;
      const agora = await importer('agora-rtc-sdk-ng');
      const client = agora.createClient({ mode: 'rtc', codec: 'vp8' });
      agoraRef.current.client = client;
      client.on('user-published', async (user: any, mediaType: string) => {
        await client.subscribe(user, mediaType);
        if (mediaType === 'audio') user.audioTrack?.play();
        if (mediaType === 'video') {
          setCall(current => current
            ? { ...current, remoteUsers: [...new Set([...current.remoteUsers, user.uid])] }
            : current);
          requestAnimationFrame(() => user.videoTrack?.play(`agora-remote-${user.uid}`));
        }
      });
      client.on('user-unpublished', (user: any, mediaType: string) => {
        if (mediaType === 'video') {
          setCall(current => current
            ? { ...current, remoteUsers: current.remoteUsers.filter(uid => uid !== user.uid) }
            : current);
        }
      });
      await client.join(credentials.appId, credentials.channel, credentials.token, credentials.uid);
      const microphone = await agora.createMicrophoneAudioTrack();
      agoraRef.current.tracks = [microphone];
      if (kind === 'video') {
        const camera = await agora.createCameraVideoTrack();
        agoraRef.current.tracks.push(camera);
        requestAnimationFrame(() => camera.play('agora-local-video'));
      }
      await client.publish(agoraRef.current.tracks);
      setCall(current => current ? { ...current, status: 'connected' } : current);
      const delay = Math.max(1000, ((credentials.expiresAt || 0) * 1000) - Date.now() - 30_000);
      agoraRef.current.timer = setTimeout(async () => {
        try {
          const fresh: any = await api.agoraToken(selected.id, kind, callId);
          await client.renewToken((fresh.data || fresh).token);
        } catch {
          setActionError('Call token renewal failed.');
        }
      }, delay);
    } catch (e) {
      await leaveCall(false);
      setActionError(e instanceof Error ? e.message : 'Call permission is unavailable. Check microphone and camera permissions.');
    }
  };

  if (status === 'loading') return <div className="messaging-shell messaging-state"><div className="message-skeleton" /><div className="message-skeleton wide" /><p>Loading secure conversations…</p></div>;
  if (status === 'error') return <div className="messaging-shell messaging-state"><AlertCircle size={30} /><h1>Messages are unavailable</h1><p>{error}</p><button className="message-primary" onClick={load}>Try again</button></div>;
  if (!boot) return null;
  const other = selected?.members.find(m => String(m.id) !== String(boot.currentUser?.id));

  return <div className={`messaging-shell portal-${portal}`}>
    <aside className={`conversation-pane ${selected ? 'mobile-hidden' : ''}`}>
      <header className="messages-heading"><div><p className="eyebrow">SECURE OPERATIONS</p><h1>Messages <span>{boot.conversations.reduce((n, c) => n + c.unreadCount, 0) || ''}</span></h1></div><button aria-label="Start new conversation" className="message-icon" onClick={() => setDrawer('new')}><MessageCircle size={20} /></button></header>
      <div className="message-search"><Search size={16} /><input aria-label="Search conversations" placeholder="Search conversations" value={query} onChange={e => setQuery(e.target.value)} /></div>
      <div className="message-filters">{(['all', 'unread', 'groups'] as const).map(item => <button key={item} className={filter === item ? 'active' : ''} onClick={() => setFilter(item)}>{item === 'all' ? 'All' : item === 'unread' ? 'Unread' : 'Groups'}</button>)}</div>
      {status === 'reconnecting' && <div className="connection-note">Reconnecting to live updates…</div>}
      {boot.broadcasts?.map(broadcast => <button key={broadcast.id} className="broadcast-note" onClick={async () => { await api.readBroadcast(broadcast.id); setBoot(current => current ? { ...current, broadcasts: current.broadcasts?.filter(item => item.id !== broadcast.id) } : current); }}><Megaphone size={16} /><span><strong>{broadcast.title}</strong><small>{broadcast.body}</small></span><X size={14} /></button>)}
      <div className="conversation-list">{visible.map(c => <button className={`conversation-row ${selected?.id === c.id ? 'selected' : ''}`} key={c.id} onClick={() => setSelected(c)}>
        <Avatar user={c.members[0]} title={c.title} /><div className="conversation-copy"><div><strong>{c.title}</strong><time>{formatTime(c.updatedAt || c.lastMessage?.createdAt)}</time></div><small>{c.kind === 'group' ? `${c.members.length} members · ` : ''}{c.lastMessage?.body || 'No messages yet'}</small></div>{c.unreadCount > 0 && <b className="unread-count">{c.unreadCount}</b>}
      </button>)}</div>
      {!visible.length && <div className="message-empty"><Search size={24} /><p>No conversations match this view.</p><small>Start a new secure thread when you need to coordinate.</small></div>}
    </aside>
    <main className={`thread-pane ${selected ? '' : 'mobile-hidden'}`}>
      {selected ? <><header className="thread-header"><button className="message-icon mobile-only" onClick={() => setSelected(null)} aria-label="Back to conversations"><ArrowLeft /></button><Avatar user={other} title={selected.title} /><div className="thread-title"><strong>{selected.title}</strong><small>{selected.kind === 'group' ? `${selected.members.length} members` : other?.online ? 'Active now' : 'Available for updates'}</small></div><button aria-label="Start voice call" className="message-icon" onClick={() => startCall('voice')}><Phone /></button><button aria-label="Start video call" className="message-icon" onClick={() => startCall('video')}><Video /></button><button aria-label="Open conversation information" className="message-icon" onClick={() => setDrawer('info')}><Info /></button></header>
        <div className="monitoring-note"><ShieldCheck size={15} /> Messages may be reviewed by authorised election operations staff for safety and accountability.</div>
        <div className="message-stream" ref={scrollRef}>{messages.length ? messages.map((m, i) => <div key={m.id}>{(i === 0 || new Date(messages[i - 1].createdAt).toDateString() !== new Date(m.createdAt).toDateString()) && <div className="day-separator">{new Date(m.createdAt).toLocaleDateString('en-NG', { weekday: 'long', month: 'short', day: 'numeric' })}</div>}<article className={`bubble ${String(m.senderId) === String(boot.currentUser?.id) ? 'mine' : ''}`} onDoubleClick={() => setReply(m)}><p>{m.replyTo && <span className="reply-quote">{m.replyTo.senderName}: {m.replyTo.body}</span>}{m.body}</p>{m.attachment && <a href={m.attachment.url} target="_blank" rel="noreferrer"><FileUp size={14} /> {m.attachment.name}</a>}<footer><time>{formatTime(m.createdAt)}</time>{m.status && String(m.senderId) === String(boot.currentUser?.id) && <CheckCheck size={14} aria-label={`Message ${m.status}`} className={m.status === 'read' ? 'receipt-read' : ''} />}<button aria-label="React to message" className="reaction-button" onClick={() => api.postReaction(selected.id, m.id, 'acknowledged').catch(e => setActionError(e instanceof Error ? e.message : 'Reaction failed.'))}>+ reaction</button></footer></article></div>) : <div className="message-empty stream-empty"><MessageCircle size={28} /><p>This is a secure channel.</p><small>Send the first update to begin coordination.</small></div>}</div>
        {actionError && <div className="message-error"><AlertCircle size={15} />{actionError}<button onClick={() => setActionError('')} aria-label="Dismiss error"><X size={14} /></button></div>}
        {reply && <div className="reply-bar">Replying to {reply.senderName || 'message'}<button onClick={() => setReply(null)} aria-label="Cancel reply"><X size={16} /></button></div>}
        <form className="composer" onSubmit={e => { e.preventDefault(); send(); }}><label className="message-icon" aria-label="Attach file"><Paperclip /><input hidden type="file" accept="image/*,video/*,audio/*,.pdf,.doc,.docx" onChange={e => { const file = e.target.files?.[0]; if (file && file.size <= 10 * 1024 * 1024) setAttachment(file); else if (file) setActionError('Attachments must be 10MB or smaller.'); }} /></label><input aria-label="Message" placeholder={attachment ? attachment.name : typing ? 'Typing…' : 'Write a clear field update…'} value={input} onChange={e => { setInput(e.target.value); socketRef.current?.emit('typing:update', { conversationId: selected.id, isTyping: e.target.value.length > 0 }); }} /><button type="button" className="message-icon" aria-label="Add reaction"><Smile /></button><button className="send-button" disabled={(!input.trim() && !attachment) || sending} aria-label="Send message"><Send size={18} /></button></form>
      </> : <div className="message-empty select-empty"><MessageCircle size={34} /><h2>Select a conversation</h2><p>Coordinate with trusted reporters, desks and support.</p></div>}
    </main>
    {drawer === 'info' && selected && <div className="drawer-backdrop" onClick={() => setDrawer(null)}><aside className="message-drawer" onClick={e => e.stopPropagation()}><header><h2>Conversation details</h2><button className="message-icon" onClick={() => setDrawer(null)}><X /></button></header><div className="drawer-identity"><Avatar title={selected.title} size="lg" /><h3>{selected.title}</h3><p>{selected.geography || 'Verified election operations channel'}</p></div><p className="drawer-label">Members</p>{selected.members.map(m => <div className="member-row" key={m.id}><Avatar user={m} title={m.name} size="sm" /><span>{m.name}<small>{m.role || 'Member'}</small></span>{selected.kind === 'group' && <span className="member-actions"><button onClick={() => doAction('promote', { userId: m.id })}>Promote</button><button onClick={() => doAction('remove_member', { userId: m.id })}>Remove</button></span>}</div>)}<div className="drawer-actions">{selected.kind === 'group' && <button onClick={() => doAction('demote', { userId: boot.currentUser?.id })}>Demote an admin</button>}<button onClick={() => doAction('leave')}>Leave conversation</button>{selected.kind === 'group' && <button onClick={() => doAction('rename', { title: selected.title })}>Rename group</button>}</div></aside></div>}
    {drawer === 'new' && <div className="drawer-backdrop" onClick={() => setDrawer(null)}><aside className="message-drawer" onClick={e => e.stopPropagation()}><header><h2>New conversation</h2><button className="message-icon" onClick={() => setDrawer(null)}><X /></button></header><p className="drawer-hint">Only eligible users in your assigned geography are shown.</p>{boot.eligibleUsers?.map(u => <label className="picker-row" key={u.id}><input type="checkbox" checked={selectedUsers.includes(u.id)} onChange={() => setSelectedUsers(x => x.includes(u.id) ? x.filter(id => id !== u.id) : [...x, u.id])} /><Avatar user={u} title={u.name} size="sm" /><span>{u.name}<small>{u.role || u.geography || 'Eligible contact'}</small></span></label>)}<input className="group-title-input" placeholder="Group name (optional)" value={groupTitle} onChange={e => setGroupTitle(e.target.value)} /><button className="message-primary" disabled={!selectedUsers.length} onClick={async () => { await api.createConversation({ memberIds: selectedUsers, title: groupTitle || undefined, kind: selectedUsers.length > 1 ? 'group' : 'direct' }); setSelectedUsers([]); setGroupTitle(''); setDrawer(null); await load(); }}>Create conversation</button></aside></div>}
    {incomingCall && <div className="call-overlay"><div className="call-card"><p className="eyebrow">INCOMING CALL</p><h2>{selected?.title}</h2><p>{incomingCall.callType === 'video' ? 'Video' : 'Voice'} call request</p><div><button className="hangup" onClick={() => setIncomingCall(null)}>Decline</button><button className="message-primary" onClick={() => { const invite = incomingCall; setIncomingCall(null); void startCall(invite.callType === 'video' ? 'video' : 'voice', invite.callId || invite.id); }}>Answer</button></div></div></div>}
    {call && <div className="call-overlay"><div className="call-card">
      <div className={`call-stage ${call.kind === 'voice' ? 'voice-only' : ''}`}>
        {call.kind === 'video' && <div id="agora-local-video" className="call-video local" aria-label="Your camera" />}
        {call.remoteUsers.map(uid => <div key={uid} id={`agora-remote-${uid}`} className="call-video remote" aria-label="Remote participant" />)}
        {!call.remoteUsers.length && <div className="call-orb"><Camera size={30} /></div>}
      </div>
      <p className="eyebrow">{call.kind === 'video' ? 'VIDEO CALL' : 'VOICE CALL'}</p><h2>{selected?.title}</h2><p>{call.status === 'connected' ? 'Call connected' : 'Connecting securely…'}</p><div>
        <button aria-label={muted ? 'Unmute microphone' : 'Mute microphone'} className={`call-control ${muted ? 'control-active' : ''}`} onClick={() => { const next = !muted; agoraRef.current.tracks[0]?.setEnabled?.(!next); setMuted(next); }}><Mic /></button>
        <button className="hangup" onClick={() => void leaveCall()}>End call</button>
        {call.kind === 'video' && <button aria-label={cameraOff ? 'Turn camera on' : 'Turn camera off'} className={`call-control ${cameraOff ? 'control-active' : ''}`} onClick={() => { const next = !cameraOff; agoraRef.current.tracks[1]?.setEnabled?.(!next); setCameraOff(next); }}><Video /></button>}
      </div>
    </div></div>}
  </div>;
}