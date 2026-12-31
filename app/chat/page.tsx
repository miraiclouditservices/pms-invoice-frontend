'use client';

import React, { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  Search,
  Send,
  Info,
  Bell,
  BellOff,
  X,
  ArrowLeft,
  MessageSquare,
  Headphones,
  Users,
  User as UserIcon,
  Building2,
  Paperclip,
  Wifi,
  WifiOff,
  Loader2,
} from 'lucide-react';
import { apiClient } from '../../lib/apiClient';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

type ConvFilter = 'ALL' | 'SUPPORT' | 'DIRECT' | 'GROUP';
type ConnectionState = 'connected' | 'connecting' | 'disconnected';

const getInitials = (name?: string): string => {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CH';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
};

const formatTimeShort = (value?: string | Date): string => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const formatDayLabel = (value?: string | Date): string => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const todayKey = now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === todayKey) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
};

const getConvTypeIcon = (type?: string) => {
  switch ((type || '').toUpperCase()) {
    case 'SUPPORT':
      return Headphones;
    case 'GROUP':
      return Users;
    default:
      return UserIcon;
  }
};

const formatRoleLabel = (role?: string): string =>
  (role || 'USER')
    .split('_')
    .map((w) => w.charAt(0) + w.slice(1).toLowerCase())
    .join(' ');

export default function ChatPage() {
  const { user, activeProperty } = useAuth();
  const { socket } = useSocket();

  const [conversations, setConversations] = useState<any[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);

  // Real connection status derived strictly from socket lifecycle
  const [connState, setConnState] = useState<ConnectionState>('connecting');

  // Navigation, search & contextual UI states
  const [convSearch, setConvSearch] = useState('');
  const [convFilter, setConvFilter] = useState<ConvFilter>('ALL');
  const [msgSearchOpen, setMsgSearchOpen] = useState(false);
  const [msgSearch, setMsgSearch] = useState('');
  const [showDetails, setShowDetails] = useState(false);
  const [mobileView, setMobileView] = useState<'list' | 'chat'>('list');
  const [unreadMap, setUnreadMap] = useState<Record<string, number>>({});
  const [mutedIds, setMutedIds] = useState<Record<string, boolean>>({});

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const activeConvIdRef = useRef<string | null>(null);
  activeConvIdRef.current = activeConvId;

  const activeConv = useMemo(
    () => conversations.find((c) => c._id === activeConvId) || null,
    [conversations, activeConvId]
  );

  // Track real Socket.IO connection state accurately
  useEffect(() => {
    if (!socket) {
      setConnState('disconnected');
      return;
    }

    setConnState(socket.connected ? 'connected' : 'connecting');

    const onConnect = () => setConnState('connected');
    const onDisconnect = () => setConnState('disconnected');
    const onConnectError = () => setConnState('disconnected');
    const onReconnectAttempt = () => setConnState('connecting');

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.io?.on?.('reconnect_attempt', onReconnectAttempt);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.io?.off?.('reconnect_attempt', onReconnectAttempt);
    };
  }, [socket]);

  const selectConversation = useCallback(async (conv: any, switchMobile = false) => {
    setActiveConvId(conv._id);
    setUnreadMap((prev) => {
      if (!prev[conv._id]) return prev;
      const next = { ...prev };
      delete next[conv._id];
      return next;
    });
    setMsgSearch('');
    setMsgSearchOpen(false);
    if (switchMobile) setMobileView('chat');

    setLoadingMessages(true);
    try {
      const res = await apiClient.get(`/chat/conversations/${conv._id}/messages`, {
        headers: { 'x-bypass-cache': '1' },
      });
      if (res.data?.success && activeConvIdRef.current === conv._id) {
        setMessages(res.data.data || []);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load messages');
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  const loadConversations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/chat/conversations', {
        headers: { 'x-bypass-cache': '1' },
      });
      if (res.data?.success) {
        const list = res.data.data || [];
        setConversations(list);
        if (list.length > 0) {
          const stillExists = list.find((c: any) => c._id === activeConvIdRef.current);
          if (!stillExists) {
            selectConversation(list[0], false);
          }
        } else {
          setActiveConvId(null);
          setMessages([]);
        }
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load conversations');
    } finally {
      setLoading(false);
    }
  }, [selectConversation]);

  useEffect(() => {
    loadConversations();
  }, [activeProperty?._id, loadConversations]);

  // Real-time incoming message listener (deduplicated by _id)
  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (msg: any) => {
      if (!msg?.conversationId) return;
      const isCurrent = activeConvIdRef.current === msg.conversationId;

      if (isCurrent) {
        setMessages((prev) => {
          if (msg._id && prev.some((m) => m._id === msg._id)) return prev;
          return [...prev, msg];
        });
      } else {
        setUnreadMap((prev) => ({
          ...prev,
          [msg.conversationId]: (prev[msg.conversationId] || 0) + 1,
        }));
      }

      setConversations((prev) =>
        prev.map((c) =>
          c._id === msg.conversationId
            ? {
                ...c,
                lastMessage: {
                  text: msg.text || (msg.attachmentUrl ? '[Attachment]' : ''),
                  senderName: msg.senderName,
                  timestamp: msg.createdAt || new Date().toISOString(),
                },
                updatedAt: msg.createdAt || new Date().toISOString(),
              }
            : c
        )
      );
    };

    socket.on('chat.message', handleNewMessage);
    socket.on('message.sent', handleNewMessage);

    return () => {
      socket.off('chat.message', handleNewMessage);
      socket.off('message.sent', handleNewMessage);
    };
  }, [socket]);

  useEffect(() => {
    if (!msgSearch.trim()) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, msgSearch]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showDetails) setShowDetails(false);
        else if (msgSearchOpen) {
          setMsgSearchOpen(false);
          setMsgSearch('');
        }
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [showDetails, msgSearchOpen]);

  const sendCurrentMessage = async () => {
    const textToSend = newMessage.trim();
    if (!textToSend || !activeConv || sending) return;

    setNewMessage('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    setSending(true);

    try {
      const res = await apiClient.post(`/chat/conversations/${activeConv._id}/messages`, {
        text: textToSend,
      });
      if (res.data?.success) {
        const saved = res.data.data;
        setMessages((prev) => {
          if (saved?._id && prev.some((m) => m._id === saved._id)) return prev;
          return [...prev, saved];
        });
        setConversations((prev) =>
          prev.map((c) =>
            c._id === activeConv._id
              ? {
                  ...c,
                  lastMessage: {
                    text: saved.text,
                    senderName: saved.senderName,
                    timestamp: saved.createdAt || new Date().toISOString(),
                  },
                }
              : c
          )
        );
      }
    } catch (err: any) {
      setNewMessage(textToSend);
      toast.error(err?.response?.data?.message || 'Error sending message');
    } finally {
      setSending(false);
      textareaRef.current?.focus();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendCurrentMessage();
  };

  const handleComposerKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendCurrentMessage();
    }
  };

  const handleComposerChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setNewMessage(e.target.value);
    const el = e.target;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  };

  const toggleMute = () => {
    if (!activeConv) return;
    const nextMuted = !mutedIds[activeConv._id];
    setMutedIds((prev) => ({ ...prev, [activeConv._id]: nextMuted }));
    toast.success(nextMuted ? 'Notifications muted for this conversation.' : 'Notifications unmuted.');
  };

  const filteredConversations = useMemo(() => {
    const q = convSearch.trim().toLowerCase();
    return conversations.filter((c) => {
      const type = (c.conversationType || 'DIRECT').toUpperCase();
      if (convFilter !== 'ALL' && type !== convFilter) return false;
      if (!q) return true;
      return (
        (c.title || '').toLowerCase().includes(q) ||
        (c.lastMessage?.text || '').toLowerCase().includes(q)
      );
    });
  }, [conversations, convSearch, convFilter]);

  const displayedMessages = useMemo(() => {
    const q = msgSearch.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter(
      (m) =>
        (m.text || '').toLowerCase().includes(q) ||
        (m.senderName || '').toLowerCase().includes(q)
    );
  }, [messages, msgSearch]);

  const sharedAttachments = useMemo(
    () => messages.filter((m) => Boolean(m.attachmentUrl)),
    [messages]
  );

  const isActiveMuted = activeConv ? Boolean(mutedIds[activeConv._id]) : false;
  const ActiveTypeIcon = getConvTypeIcon(activeConv?.conversationType);

  const connLabel =
    connState === 'connected'
      ? 'Connected'
      : connState === 'connecting'
        ? 'Connecting...'
        : 'Disconnected';

  return (
    <section className="cht-canvas" aria-label="Live Communications">
      <div className="cht-inner">
        {/* Compact Page Header */}
        <header className="cht-page-header">
          <div>
            <h1 className="cht-page-title">Live Communications</h1>
            <p className="cht-page-sub">
              Connect with residents, property teams and management.
            </p>
          </div>
          <span className={`cht-conn-pill is-${connState}`} role="status" aria-live="polite">
            {connState === 'connected' && <Wifi size={13} strokeWidth={2.2} aria-hidden="true" />}
            {connState === 'connecting' && <Loader2 size={13} strokeWidth={2.2} className="cht-spin" aria-hidden="true" />}
            {connState === 'disconnected' && <WifiOff size={13} strokeWidth={2.2} aria-hidden="true" />}
            <span>{connLabel}</span>
          </span>
        </header>

        {/* Main 3-Section Workspace Shell */}
        <div className={`cht-shell ${mobileView === 'chat' ? 'is-mobile-chat' : ''}`}>
          {/* SECTION A: Conversation Sidebar */}
          <aside className="cht-sidebar" aria-label="Conversations">
            <div className="cht-sidebar-top">
              <div className="cht-search-wrap">
                <Search size={14} strokeWidth={2} className="cht-search-icon" aria-hidden="true" />
                <input
                  type="text"
                  className="cht-search-input"
                  placeholder="Search conversations..."
                  value={convSearch}
                  onChange={(e) => setConvSearch(e.target.value)}
                  aria-label="Search conversations"
                />
                {convSearch && (
                  <button
                    type="button"
                    className="cht-search-clear"
                    onClick={() => setConvSearch('')}
                    aria-label="Clear search"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              <div className="cht-filter-pills" role="tablist" aria-label="Filter conversations">
                {(['ALL', 'SUPPORT', 'DIRECT', 'GROUP'] as ConvFilter[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={convFilter === key}
                    className={`cht-filter-pill ${convFilter === key ? 'is-active' : ''}`}
                    onClick={() => setConvFilter(key)}
                  >
                    {key === 'ALL' ? 'All' : key === 'SUPPORT' ? 'Support' : key === 'DIRECT' ? 'Direct' : 'Groups'}
                  </button>
                ))}
              </div>
            </div>

            <div className="cht-conv-list">
              {loading ? (
                <div className="cht-conv-loading">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="cht-skel-item" />
                  ))}
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="cht-conv-empty">
                  <MessageSquare size={22} strokeWidth={1.6} aria-hidden="true" />
                  <span>No matching conversations</span>
                </div>
              ) : (
                filteredConversations.map((c) => {
                  const selected = activeConvId === c._id;
                  const unread = unreadMap[c._id] || 0;
                  const TypeIcon = getConvTypeIcon(c.conversationType);
                  const convTime = formatTimeShort(c.lastMessage?.timestamp || c.updatedAt);

                  return (
                    <button
                      key={c._id}
                      type="button"
                      className={`cht-conv-item ${selected ? 'is-active' : ''}`}
                      onClick={() => selectConversation(c, true)}
                    >
                      <span className={`cht-conv-avatar is-${(c.conversationType || 'DIRECT').toLowerCase()}`} aria-hidden="true">
                        <TypeIcon size={16} strokeWidth={1.9} />
                      </span>
                      <span className="cht-conv-body">
                        <span className="cht-conv-top">
                          <span className="cht-conv-name">{c.title || 'Support Channel'}</span>
                          <span className="cht-conv-time">{convTime}</span>
                        </span>
                        <span className="cht-conv-bottom">
                          <span className="cht-conv-preview">
                            {c.lastMessage?.text || 'No messages yet'}
                          </span>
                          {unread > 0 && <span className="cht-unread-badge">{unread}</span>}
                        </span>
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* SECTION B: Main Conversation Area */}
          <div className="cht-main">
            {activeConv ? (
              <>
                <div className="cht-main-header">
                  <div className="cht-main-head-left">
                    <button
                      type="button"
                      className="cht-back-btn"
                      onClick={() => setMobileView('list')}
                      aria-label="Back to conversations"
                    >
                      <ArrowLeft size={16} strokeWidth={2} />
                    </button>
                    <span className={`cht-conv-avatar cht-conv-avatar--sm is-${(activeConv.conversationType || 'DIRECT').toLowerCase()}`} aria-hidden="true">
                      <ActiveTypeIcon size={15} strokeWidth={1.9} />
                    </span>
                    <div className="cht-main-head-text">
                      <div className="cht-main-title">{activeConv.title || 'Conversation'}</div>
                      <div className="cht-main-meta">
                        <span>{formatRoleLabel(activeConv.conversationType || 'DIRECT')} Channel</span>
                        {activeConv.propertyId?.name && (
                          <>
                            <span className="cht-dot-sep" aria-hidden="true">•</span>
                            <span>{activeConv.propertyId.name}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="cht-main-actions">
                    <button
                      type="button"
                      className={`cht-icon-btn ${msgSearchOpen ? 'is-active' : ''}`}
                      onClick={() => {
                        setMsgSearchOpen((prev) => !prev);
                        if (msgSearchOpen) setMsgSearch('');
                      }}
                      title="Search messages"
                      aria-label="Search messages"
                    >
                      <Search size={15} strokeWidth={1.9} />
                    </button>
                    <button
                      type="button"
                      className={`cht-icon-btn ${isActiveMuted ? 'is-active' : ''}`}
                      onClick={toggleMute}
                      title={isActiveMuted ? 'Unmute notifications' : 'Mute notifications'}
                      aria-label={isActiveMuted ? 'Unmute notifications' : 'Mute notifications'}
                    >
                      {isActiveMuted ? <BellOff size={15} strokeWidth={1.9} /> : <Bell size={15} strokeWidth={1.9} />}
                    </button>
                    <button
                      type="button"
                      className={`cht-icon-btn ${showDetails ? 'is-active' : ''}`}
                      onClick={() => setShowDetails((prev) => !prev)}
                      title="Conversation details"
                      aria-label="Conversation details"
                    >
                      <Info size={15} strokeWidth={1.9} />
                    </button>
                  </div>
                </div>

                {msgSearchOpen && (
                  <div className="cht-msg-search-bar">
                    <Search size={13} strokeWidth={2} className="cht-msg-search-icon" aria-hidden="true" />
                    <input
                      type="text"
                      className="cht-msg-search-input"
                      placeholder="Filter messages in this conversation..."
                      value={msgSearch}
                      onChange={(e) => setMsgSearch(e.target.value)}
                      autoFocus
                    />
                    {msgSearch && (
                      <span className="cht-msg-search-count">{displayedMessages.length} found</span>
                    )}
                    <button
                      type="button"
                      className="cht-search-clear-inline"
                      onClick={() => {
                        setMsgSearch('');
                        setMsgSearchOpen(false);
                      }}
                      aria-label="Close message search"
                    >
                      <X size={14} />
                    </button>
                  </div>
                )}

                {/* Messages History */}
                <div className="cht-messages">
                  {loadingMessages ? (
                    <div className="cht-center-state">
                      <Loader2 size={20} className="cht-spin" aria-hidden="true" />
                      <span>Loading conversation...</span>
                    </div>
                  ) : displayedMessages.length === 0 ? (
                    <div className="cht-center-state">
                      <MessageSquare size={22} strokeWidth={1.6} aria-hidden="true" />
                      <span>{msgSearch ? 'No messages match your search.' : 'No messages yet. Start the conversation below.'}</span>
                    </div>
                  ) : (
                    displayedMessages.map((m, idx) => {
                      const senderId = typeof m.senderId === 'object' ? m.senderId?._id : m.senderId;
                      const isMe = String(senderId) === String(user?._id);
                      const prevMsg = idx > 0 ? displayedMessages[idx - 1] : null;
                      const prevSenderId = prevMsg
                        ? (typeof prevMsg.senderId === 'object' ? prevMsg.senderId?._id : prevMsg.senderId)
                        : null;

                      const dayLabel = formatDayLabel(m.createdAt);
                      const prevDayLabel = prevMsg ? formatDayLabel(prevMsg.createdAt) : '';
                      const showDaySeparator = dayLabel && dayLabel !== prevDayLabel;
                      const isGrouped = !showDaySeparator && prevSenderId && String(prevSenderId) === String(senderId);

                      return (
                        <React.Fragment key={m._id || idx}>
                          {showDaySeparator && (
                            <div className="cht-day-sep">
                              <span>{dayLabel}</span>
                            </div>
                          )}

                          <div className={`cht-msg-row ${isMe ? 'is-me' : 'is-them'} ${isGrouped ? 'is-grouped' : ''}`}>
                            {!isMe && (
                              <span className={`cht-msg-avatar ${isGrouped ? 'is-hidden' : ''}`} aria-hidden="true">
                                {getInitials(m.senderName)}
                              </span>
                            )}

                            <div className="cht-msg-stack">
                              {!isMe && !isGrouped && (
                                <span className="cht-msg-sender">{m.senderName || 'Participant'}</span>
                              )}

                              <div className={`cht-bubble ${isMe ? 'is-me' : 'is-them'}`}>
                                {m.text && <div className="cht-bubble-text">{m.text}</div>}
                                {m.attachmentUrl && (
                                  <a
                                    href={m.attachmentUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`cht-attachment ${isMe ? 'is-me' : ''}`}
                                  >
                                    <Paperclip size={13} strokeWidth={2} aria-hidden="true" />
                                    <span>View Attachment</span>
                                  </a>
                                )}
                                <span className="cht-bubble-time">{formatTimeShort(m.createdAt)}</span>
                              </div>
                            </div>
                          </div>
                        </React.Fragment>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Floating-Style Modern Composer */}
                <div className="cht-composer-wrap">
                  <form onSubmit={handleSubmit} className="cht-composer">
                    <textarea
                      ref={textareaRef}
                      rows={1}
                      className="cht-composer-input"
                      placeholder="Write a message... (Enter to send, Shift+Enter for new line)"
                      value={newMessage}
                      onChange={handleComposerChange}
                      onKeyDown={handleComposerKeyDown}
                      aria-label="Message text"
                    />
                    <button
                      type="submit"
                      className="cht-send-btn"
                      disabled={sending || !newMessage.trim()}
                      aria-label="Send message"
                      title="Send message"
                    >
                      {sending ? (
                        <Loader2 size={15} className="cht-spin" aria-hidden="true" />
                      ) : (
                        <>
                          <Send size={14} strokeWidth={2.1} aria-hidden="true" />
                          <span>Send</span>
                        </>
                      )}
                    </button>
                  </form>
                </div>
              </>
            ) : (
              <div className="cht-empty-conv">
                <span className="cht-empty-icon" aria-hidden="true">
                  <MessageSquare size={26} strokeWidth={1.6} />
                </span>
                <h2 className="cht-empty-title">Select a conversation</h2>
                <p className="cht-empty-sub">
                  Choose a support channel or direct message from the list to begin communicating.
                </p>
              </div>
            )}
          </div>

          {/* SECTION C: Optional Slide-In Details Panel */}
          {showDetails && activeConv && (
            <aside className="cht-details" aria-label="Conversation details">
              <div className="cht-details-head">
                <span className="cht-details-title">Conversation Details</span>
                <button
                  type="button"
                  className="cht-icon-btn"
                  onClick={() => setShowDetails(false)}
                  aria-label="Close details"
                >
                  <X size={15} strokeWidth={2} />
                </button>
              </div>

              <div className="cht-details-body">
                <div className="cht-details-section">
                  <div className="cht-details-hero">
                    <span className={`cht-conv-avatar cht-conv-avatar--lg is-${(activeConv.conversationType || 'DIRECT').toLowerCase()}`} aria-hidden="true">
                      <ActiveTypeIcon size={20} strokeWidth={1.9} />
                    </span>
                    <div className="cht-details-name">{activeConv.title || 'Conversation'}</div>
                    <span className="cht-details-type">
                      {formatRoleLabel(activeConv.conversationType || 'DIRECT')} Channel
                    </span>
                  </div>
                </div>

                {(activeConv.propertyId?.name || activeProperty?.name) && (
                  <div className="cht-details-section">
                    <div className="cht-details-label">Property Context</div>
                    <div className="cht-prop-box">
                      <Building2 size={14} strokeWidth={1.9} aria-hidden="true" />
                      <span>{activeConv.propertyId?.name || activeProperty?.name}</span>
                    </div>
                  </div>
                )}

                <div className="cht-details-section">
                  <div className="cht-details-label">
                    Participants ({Array.isArray(activeConv.participants) ? activeConv.participants.length : 0})
                  </div>
                  <div className="cht-participants">
                    {(activeConv.participants || []).map((p: any, idx: number) => {
                      const pName =
                        typeof p === 'object'
                          ? `${p.firstName || ''} ${p.lastName || ''}`.trim() || p.email
                          : 'Participant';
                      return (
                        <div key={p?._id || idx} className="cht-participant-row">
                          <span className="cht-msg-avatar" aria-hidden="true">
                            {getInitials(pName)}
                          </span>
                          <div className="cht-participant-meta">
                            <span className="cht-participant-name">{pName}</span>
                            {typeof p === 'object' && p.primaryRole && (
                              <span className="cht-participant-role">{formatRoleLabel(p.primaryRole)}</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="cht-details-section">
                  <div className="cht-details-label">
                    Shared Attachments ({sharedAttachments.length})
                  </div>
                  {sharedAttachments.length === 0 ? (
                    <div className="cht-details-muted">No files shared yet.</div>
                  ) : (
                    <div className="cht-att-list">
                      {sharedAttachments.map((att, idx) => (
                        <a
                          key={att._id || idx}
                          href={att.attachmentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="cht-att-item"
                        >
                          <Paperclip size={13} strokeWidth={2} aria-hidden="true" />
                          <span>{att.attachmentType || `Attachment ${idx + 1}`}</span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                <div className="cht-details-section">
                  <div className="cht-details-label">Notifications</div>
                  <button
                    type="button"
                    className="cht-details-mute-btn"
                    onClick={toggleMute}
                  >
                    {isActiveMuted ? <BellOff size={14} /> : <Bell size={14} />}
                    <span>{isActiveMuted ? 'Unmute conversation' : 'Mute conversation'}</span>
                  </button>
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>

      <style jsx global>{`
        /* Layered canvas strictly inside main content — Sidebar & Topbar untouched */
        .cht-canvas {
          margin: -1.5rem -2rem -3rem;
          padding: 1.25rem 1.75rem 1.75rem;
          min-height: calc(100vh - 60px);
          background-color: color-mix(in srgb, var(--pms-border) 28%, var(--pms-bg));
          display: flex;
          flex-direction: column;
        }

        .cht-inner {
          width: 100%;
          max-width: 1480px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: 12px;
          flex: 1 1 auto;
          min-height: 0;
        }

        /* Compact Header */
        .cht-page-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
        }

        .cht-page-title {
          margin: 0;
          font-family: 'Poppins', sans-serif;
          font-size: clamp(1.375rem, 1.8vw, 1.5625rem);
          font-weight: 600;
          line-height: 1.2;
          letter-spacing: -0.02em;
          color: var(--pms-text-main);
        }

        .cht-page-sub {
          margin: 2px 0 0;
          font-size: 0.8rem;
          color: var(--pms-text-muted);
        }

        .cht-conn-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 11px;
          border-radius: 999px;
          font-size: 0.72rem;
          font-weight: 600;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          white-space: nowrap;
        }

        .cht-conn-pill.is-connected {
          color: var(--pms-success);
          border-color: color-mix(in srgb, var(--pms-success) 28%, var(--pms-border));
          background-color: color-mix(in srgb, var(--pms-success) 10%, var(--pms-card-bg));
        }

        .cht-conn-pill.is-connecting {
          color: var(--pms-text-main);
          border-color: color-mix(in srgb, var(--pms-warning) 35%, var(--pms-border));
          background-color: color-mix(in srgb, var(--pms-warning) 14%, var(--pms-card-bg));
        }

        .cht-conn-pill.is-disconnected {
          color: var(--pms-danger);
          border-color: color-mix(in srgb, var(--pms-danger) 28%, var(--pms-border));
          background-color: color-mix(in srgb, var(--pms-danger) 10%, var(--pms-card-bg));
        }

        /* 3-Section Chat Shell */
        .cht-shell {
          display: flex;
          flex: 1 1 auto;
          height: calc(100vh - 168px);
          min-height: 480px;
          max-height: 760px;
          background-color: var(--pms-card-bg);
          border: 1px solid var(--pms-border);
          border-radius: 14px;
          overflow: hidden;
          box-shadow: 0 2px 8px color-mix(in srgb, var(--pms-text-main) 5%, transparent);
        }

        /* Section A: Conversation Sidebar */
        .cht-sidebar {
          width: 296px;
          flex-shrink: 0;
          border-right: 1px solid var(--pms-border);
          display: flex;
          flex-direction: column;
          background-color: var(--pms-card-bg);
          min-height: 0;
        }

        .cht-sidebar-top {
          padding: 12px;
          border-bottom: 1px solid var(--pms-border);
          display: flex;
          flex-direction: column;
          gap: 9px;
          flex-shrink: 0;
        }

        .cht-search-wrap {
          position: relative;
          display: flex;
          align-items: center;
        }

        .cht-search-icon {
          position: absolute;
          left: 10px;
          color: var(--pms-text-muted);
          pointer-events: none;
        }

        .cht-search-input {
          width: 100%;
          height: 34px;
          padding: 0 28px 0 32px;
          border-radius: 8px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-bg);
          color: var(--pms-text-main);
          font-size: 0.78rem;
          outline: none;
          transition: border-color 0.14s ease, background-color 0.14s ease;
        }

        .cht-search-input:focus {
          background-color: var(--pms-card-bg);
          border-color: var(--pms-primary);
        }

        .cht-search-clear {
          position: absolute;
          right: 6px;
          width: 22px;
          height: 22px;
          border: none;
          border-radius: 5px;
          background: transparent;
          color: var(--pms-text-muted);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }

        .cht-filter-pills {
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .cht-filter-pill {
          flex: 1 1 0;
          height: 26px;
          padding: 0 6px;
          border-radius: 6px;
          border: 1px solid transparent;
          background: transparent;
          color: var(--pms-secondary);
          font-size: 0.7rem;
          font-weight: 600;
          cursor: pointer;
          white-space: nowrap;
          transition: background-color 0.12s ease, color 0.12s ease;
        }

        .cht-filter-pill:hover {
          background-color: var(--pms-bg);
          color: var(--pms-text-main);
        }

        .cht-filter-pill.is-active {
          background-color: color-mix(in srgb, var(--pms-primary) 11%, var(--pms-card-bg));
          color: var(--pms-primary);
        }

        .cht-conv-list {
          flex: 1 1 auto;
          overflow-y: auto;
          padding: 6px;
          display: flex;
          flex-direction: column;
          gap: 3px;
          scrollbar-width: thin;
        }

        .cht-conv-loading {
          display: flex;
          flex-direction: column;
          gap: 8px;
          padding: 6px;
        }

        .cht-skel-item {
          height: 58px;
          border-radius: 9px;
          background-color: var(--pms-bg);
        }

        .cht-conv-empty {
          flex: 1 1 auto;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 24px 12px;
          color: var(--pms-text-muted);
          font-size: 0.78rem;
          text-align: center;
        }

        .cht-conv-item {
          width: 100%;
          padding: 9px 10px;
          border: none;
          border-left: 3px solid transparent;
          border-radius: 9px;
          background: transparent;
          display: flex;
          align-items: center;
          gap: 10px;
          text-align: left;
          cursor: pointer;
          transition: background-color 0.12s ease, border-color 0.12s ease;
        }

        .cht-conv-item:hover {
          background-color: var(--pms-bg);
        }

        .cht-conv-item.is-active {
          background-color: color-mix(in srgb, var(--pms-primary) 9%, var(--pms-card-bg));
          border-left-color: var(--pms-primary);
        }

        .cht-conv-avatar {
          width: 36px;
          height: 36px;
          border-radius: 10px;
          background-color: color-mix(in srgb, var(--pms-primary) 12%, var(--pms-card-bg));
          color: var(--pms-primary);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .cht-conv-avatar.is-support {
          background-color: color-mix(in srgb, var(--pms-primary) 12%, var(--pms-card-bg));
          color: var(--pms-primary);
        }

        .cht-conv-avatar.is-group {
          background-color: color-mix(in srgb, var(--pms-success) 12%, var(--pms-card-bg));
          color: var(--pms-success);
        }

        .cht-conv-avatar--sm {
          width: 34px;
          height: 34px;
          border-radius: 9px;
        }

        .cht-conv-avatar--lg {
          width: 48px;
          height: 48px;
          border-radius: 12px;
        }

        .cht-conv-body {
          flex: 1 1 auto;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .cht-conv-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
        }

        .cht-conv-name {
          font-size: 0.81rem;
          font-weight: 600;
          color: var(--pms-text-main);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .cht-conv-time {
          font-size: 0.65rem;
          color: var(--pms-text-muted);
          flex-shrink: 0;
        }

        .cht-conv-bottom {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
        }

        .cht-conv-preview {
          font-size: 0.72rem;
          color: var(--pms-text-muted);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .cht-unread-badge {
          min-width: 18px;
          height: 18px;
          padding: 0 5px;
          border-radius: 999px;
          background-color: var(--pms-primary);
          color: var(--pms-card-bg);
          font-size: 0.62rem;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        /* Section B: Main Chat Area */
        .cht-main {
          flex: 1 1 auto;
          min-width: 0;
          min-height: 0;
          display: flex;
          flex-direction: column;
          background-color: var(--pms-bg);
        }

        .cht-main-header {
          height: 58px;
          min-height: 58px;
          padding: 0 16px;
          background-color: var(--pms-card-bg);
          border-bottom: 1px solid var(--pms-border);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-shrink: 0;
        }

        .cht-main-head-left {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 0;
        }

        .cht-back-btn {
          display: none;
          width: 32px;
          height: 32px;
          border: 1px solid var(--pms-border);
          border-radius: 8px;
          background-color: var(--pms-card-bg);
          color: var(--pms-text-main);
          align-items: center;
          justify-content: center;
          cursor: pointer;
          flex-shrink: 0;
        }

        .cht-main-head-text {
          min-width: 0;
        }

        .cht-main-title {
          font-family: 'Poppins', sans-serif;
          font-size: 0.92rem;
          font-weight: 600;
          line-height: 1.25;
          color: var(--pms-text-main);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .cht-main-meta {
          display: flex;
          align-items: center;
          gap: 5px;
          font-size: 0.72rem;
          color: var(--pms-text-muted);
          white-space: nowrap;
        }

        .cht-dot-sep { opacity: 0.55; }

        .cht-main-actions {
          display: flex;
          align-items: center;
          gap: 5px;
          flex-shrink: 0;
        }

        .cht-icon-btn {
          width: 32px;
          height: 32px;
          border-radius: 8px;
          border: 1px solid transparent;
          background: transparent;
          color: var(--pms-secondary);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background-color 0.12s ease, color 0.12s ease, border-color 0.12s ease;
        }

        .cht-icon-btn:hover {
          background-color: var(--pms-bg);
          color: var(--pms-text-main);
        }

        .cht-icon-btn.is-active {
          background-color: color-mix(in srgb, var(--pms-primary) 11%, var(--pms-card-bg));
          color: var(--pms-primary);
          border-color: color-mix(in srgb, var(--pms-primary) 24%, var(--pms-border));
        }

        .cht-msg-search-bar {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 16px;
          background-color: var(--pms-card-bg);
          border-bottom: 1px solid var(--pms-border);
          flex-shrink: 0;
        }

        .cht-msg-search-icon {
          color: var(--pms-text-muted);
          flex-shrink: 0;
        }

        .cht-msg-search-input {
          flex: 1 1 auto;
          border: none;
          outline: none;
          background: transparent;
          font-size: 0.8rem;
          color: var(--pms-text-main);
        }

        .cht-msg-search-count {
          font-size: 0.7rem;
          font-weight: 600;
          color: var(--pms-primary);
          white-space: nowrap;
        }

        .cht-search-clear-inline {
          border: none;
          background: transparent;
          color: var(--pms-text-muted);
          display: inline-flex;
          align-items: center;
          cursor: pointer;
        }

        /* Messages Stream */
        .cht-messages {
          flex: 1 1 auto;
          min-height: 0;
          overflow-y: auto;
          padding: 16px 20px;
          display: flex;
          flex-direction: column;
          gap: 10px;
          scrollbar-width: thin;
        }

        .cht-center-state {
          flex: 1 1 auto;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 8px;
          color: var(--pms-text-muted);
          font-size: 0.82rem;
          text-align: center;
        }

        .cht-day-sep {
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 6px 0;
        }

        .cht-day-sep span {
          font-size: 0.67rem;
          font-weight: 600;
          color: var(--pms-text-muted);
          padding: 3px 10px;
          border-radius: 999px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
        }

        .cht-msg-row {
          display: flex;
          align-items: flex-end;
          gap: 8px;
          max-width: 100%;
        }

        .cht-msg-row.is-grouped {
          margin-top: -6px;
        }

        .cht-msg-row.is-me {
          justify-content: flex-end;
        }

        .cht-msg-avatar {
          width: 28px;
          height: 28px;
          border-radius: 50%;
          background-color: color-mix(in srgb, var(--pms-secondary) 14%, var(--pms-card-bg));
          color: var(--pms-text-main);
          font-size: 0.66rem;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .cht-msg-avatar.is-hidden {
          visibility: hidden;
        }

        .cht-msg-stack {
          display: flex;
          flex-direction: column;
          gap: 3px;
          max-width: min(72%, 560px);
        }

        .cht-msg-row.is-me .cht-msg-stack {
          align-items: flex-end;
        }

        .cht-msg-sender {
          font-size: 0.68rem;
          font-weight: 600;
          color: var(--pms-text-muted);
          margin-left: 4px;
        }

        .cht-bubble {
          padding: 8px 12px 6px;
          border-radius: 13px;
          display: flex;
          flex-direction: column;
          gap: 3px;
          word-break: break-word;
        }

        .cht-bubble.is-them {
          background-color: var(--pms-card-bg);
          border: 1px solid var(--pms-border);
          color: var(--pms-text-main);
          border-bottom-left-radius: 4px;
        }

        .cht-bubble.is-me {
          background-color: var(--pms-primary);
          color: var(--pms-card-bg);
          border-bottom-right-radius: 4px;
        }

        .cht-bubble-text {
          font-size: 0.83rem;
          line-height: 1.45;
          white-space: pre-wrap;
        }

        .cht-attachment {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 0.74rem;
          font-weight: 600;
          color: var(--pms-primary);
          text-decoration: underline;
          margin-top: 2px;
        }

        .cht-attachment.is-me {
          color: var(--pms-card-bg);
        }

        .cht-bubble-time {
          font-size: 0.62rem;
          opacity: 0.72;
          align-self: flex-end;
          line-height: 1;
        }

        /* Floating-Style Modern Composer */
        .cht-composer-wrap {
          padding: 10px 16px 14px;
          background-color: var(--pms-bg);
          flex-shrink: 0;
        }

        .cht-composer {
          display: flex;
          align-items: flex-end;
          gap: 8px;
          padding: 7px 8px 7px 14px;
          border-radius: 12px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          box-shadow: 0 2px 10px -4px color-mix(in srgb, var(--pms-text-main) 8%, transparent);
          transition: border-color 0.14s ease, box-shadow 0.14s ease;
        }

        .cht-composer:focus-within {
          border-color: var(--pms-primary);
          box-shadow: 0 0 0 3px color-mix(in srgb, var(--pms-primary) 13%, transparent);
        }

        .cht-composer-input {
          flex: 1 1 auto;
          border: none;
          outline: none;
          resize: none;
          background: transparent;
          font-size: 0.84rem;
          line-height: 1.45;
          color: var(--pms-text-main);
          max-height: 120px;
          padding: 5px 0;
          min-height: 30px;
        }

        .cht-composer-input::placeholder {
          color: color-mix(in srgb, var(--pms-text-muted) 80%, transparent);
        }

        .cht-send-btn {
          height: 34px;
          padding: 0 14px;
          border-radius: 9px;
          border: 1px solid var(--pms-primary);
          background-color: var(--pms-primary);
          color: var(--pms-card-bg);
          font-size: 0.78rem;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          cursor: pointer;
          flex-shrink: 0;
          transition: background-color 0.14s ease, opacity 0.14s ease;
        }

        .cht-send-btn:hover:not(:disabled) {
          background-color: var(--pms-primary-hover);
        }

        .cht-send-btn:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }

        /* Empty Conversation State */
        .cht-empty-conv {
          flex: 1 1 auto;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          padding: 32px 20px;
          gap: 8px;
        }

        .cht-empty-icon {
          width: 52px;
          height: 52px;
          border-radius: 14px;
          background-color: var(--pms-card-bg);
          border: 1px solid var(--pms-border);
          color: var(--pms-primary);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 4px;
        }

        .cht-empty-title {
          margin: 0;
          font-family: 'Poppins', sans-serif;
          font-size: 1rem;
          font-weight: 600;
          color: var(--pms-text-main);
        }

        .cht-empty-sub {
          margin: 0;
          max-width: 300px;
          font-size: 0.8rem;
          color: var(--pms-text-muted);
          line-height: 1.45;
        }

        /* Section C: Optional Slide-In Details Panel */
        .cht-details {
          width: 272px;
          flex-shrink: 0;
          border-left: 1px solid var(--pms-border);
          background-color: var(--pms-card-bg);
          display: flex;
          flex-direction: column;
          min-height: 0;
          animation: chtSlideIn 0.18s ease-out;
        }

        .cht-details-head {
          height: 58px;
          min-height: 58px;
          padding: 0 14px;
          border-bottom: 1px solid var(--pms-border);
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-shrink: 0;
        }

        .cht-details-title {
          font-size: 0.84rem;
          font-weight: 600;
          color: var(--pms-text-main);
        }

        .cht-details-body {
          flex: 1 1 auto;
          overflow-y: auto;
          padding: 14px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .cht-details-section {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .cht-details-hero {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          gap: 6px;
          padding-bottom: 12px;
          border-bottom: 1px solid var(--pms-border);
        }

        .cht-details-name {
          font-family: 'Poppins', sans-serif;
          font-size: 0.9rem;
          font-weight: 600;
          color: var(--pms-text-main);
        }

        .cht-details-type {
          font-size: 0.68rem;
          font-weight: 600;
          padding: 2px 8px;
          border-radius: 999px;
          background-color: var(--pms-bg);
          border: 1px solid var(--pms-border);
          color: var(--pms-secondary);
        }

        .cht-details-label {
          font-size: 0.68rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: var(--pms-text-muted);
        }

        .cht-prop-box {
          display: flex;
          align-items: center;
          gap: 7px;
          padding: 8px 10px;
          border-radius: 8px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-bg);
          font-size: 0.78rem;
          font-weight: 500;
          color: var(--pms-text-main);
        }

        .cht-participants {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .cht-participant-row {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .cht-participant-meta {
          display: flex;
          flex-direction: column;
          min-width: 0;
        }

        .cht-participant-name {
          font-size: 0.78rem;
          font-weight: 600;
          color: var(--pms-text-main);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .cht-participant-role {
          font-size: 0.67rem;
          color: var(--pms-text-muted);
        }

        .cht-details-muted {
          font-size: 0.74rem;
          color: var(--pms-text-muted);
        }

        .cht-att-list {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        .cht-att-item {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 8px;
          border-radius: 7px;
          border: 1px solid var(--pms-border);
          font-size: 0.74rem;
          color: var(--pms-primary);
          text-decoration: none;
        }

        .cht-details-mute-btn {
          height: 34px;
          padding: 0 12px;
          border-radius: 8px;
          border: 1px solid var(--pms-border);
          background-color: var(--pms-bg);
          color: var(--pms-text-main);
          font-size: 0.76rem;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          cursor: pointer;
        }

        .cht-details-mute-btn:hover {
          border-color: var(--pms-primary);
          color: var(--pms-primary);
        }

        .cht-spin {
          animation: chtSpin 0.8s linear infinite;
        }

        @keyframes chtSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes chtSlideIn {
          from { opacity: 0; transform: translateX(12px); }
          to { opacity: 1; transform: translateX(0); }
        }

        /* Responsive */
        @media (min-width: 1400px) {
          .cht-canvas {
            margin: -1.75rem calc(-1 * clamp(1.75rem, 2.5vw, 3.5rem)) -3.5rem;
            padding: 1.5rem clamp(1.75rem, 2.5vw, 3rem) 2rem;
          }
        }

        @media (min-width: 1920px) {
          .cht-canvas {
            margin: -2.25rem calc(-1 * clamp(2.25rem, 3vw, 4.5rem)) -4.5rem;
            padding: 1.75rem clamp(2rem, 3vw, 3.5rem) 2.5rem;
            min-height: calc(100vh - 62px);
          }
          .cht-inner {
            max-width: 100%;
          }
          .cht-shell {
            max-height: none;
            height: calc(100vh - 180px);
          }
        }

        @media (max-width: 1199.98px) {
          .cht-sidebar { width: 256px; }
          .cht-details {
            position: absolute;
            top: 0;
            right: 0;
            bottom: 0;
            z-index: 30;
            box-shadow: -8px 0 24px color-mix(in srgb, var(--pms-sidebar-bg) 14%, transparent);
          }
          .cht-shell { position: relative; }
        }

        @media (max-width: 991.98px) {
          .cht-canvas {
            margin: -1.125rem -1rem -2.5rem;
            padding: 1rem 1rem 1.5rem;
          }
        }

        @media (max-width: 767.98px) {
          .cht-shell {
            height: calc(100dvh - 155px);
            min-height: 440px;
          }
          .cht-sidebar {
            width: 100%;
            border-right: none;
          }
          .cht-main {
            display: none;
          }
          .cht-shell.is-mobile-chat .cht-sidebar {
            display: none;
          }
          .cht-shell.is-mobile-chat .cht-main {
            display: flex;
          }
          .cht-back-btn {
            display: inline-flex;
          }
          .cht-msg-stack {
            max-width: 84%;
          }
          .cht-details {
            width: min(300px, 90vw);
          }
        }
      `}</style>
    </section>
  );
}
