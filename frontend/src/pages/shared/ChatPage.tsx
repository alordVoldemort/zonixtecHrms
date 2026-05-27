import { useState, useEffect, useRef, useCallback } from 'react';
import { DashboardLayout } from '../../components/layout';
import { chatService, type Conversation, type Message, type ChatUser } from '../../services/chatService';
import { useAuthStore } from '../../store';
import type { UserRole } from '../../types';
import { useChatNotificationStore } from '../../store/chatNotificationStore';
import { playMessageSound } from '../../utils/messageSound';
import { getProfilePhotoUrl } from '../../services/profileService';
import {
  MessageSquare,
  Search,
  Send,
  Users,
  User,
  Loader2,
  ArrowLeft,
  Plus,
  X,
  MessageCircle,
  Check,
  CheckCheck,
  MoreVertical,
  Trash2
} from 'lucide-react';
import { format, isToday, isYesterday, isSameDay } from 'date-fns';

interface ChatPageProps {
  role: 'intern' | 'employee' | 'team_lead' | 'manager' | 'hr_executive' | 'hr_admin' | 'super_admin' | 'vp';
}

const ChatPage = ({ role }: ChatPageProps) => {
  const { user } = useAuthStore();
  const { clearUnread } = useChatNotificationStore();
  const [conversations, setConversations] = useState<Conversation[]>([]);;
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<ChatUser[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showNewChat, setShowNewChat] = useState(false);
  const [lastMessageId, setLastMessageId] = useState(0);
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // Track last known message id across polls to detect truly new messages
  const lastKnownMsgIdRef = useRef<number>(0);
  // Ref to always have the current selectedConversation inside interval callbacks
  const selectedConvRef = useRef<Conversation | null>(null);

  // Clear unread badge when user visits the chat page
  useEffect(() => {
    clearUnread();
  }, [clearUnread]);

  // Load conversations on mount
  useEffect(() => {
    fetchConversations();
  }, []);

  // Scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Keep ref in sync so interval callbacks always see the latest conversation
  useEffect(() => {
    selectedConvRef.current = selectedConversation;
  }, [selectedConversation]);

  // Poll for new messages every 2 seconds when a conversation is selected
  useEffect(() => {
    if (!selectedConversation) return;
    
    // Poll for new messages
    const messageInterval = setInterval(() => {
      fetchNewMessages();
    }, 2000);
    
    return () => clearInterval(messageInterval);
  }, [selectedConversation?.id, lastMessageId]);

  // Poll for conversation list updates every 5 seconds
  useEffect(() => {
    const convInterval = setInterval(() => {
      fetchConversationsSilent();
    }, 5000);
    return () => clearInterval(convInterval);
  }, []);

  // Poll presence (online/offline) for the selected conversation every 15 seconds
  useEffect(() => {
    const presenceInterval = setInterval(async () => {
      const conv = selectedConvRef.current;
      if (!conv) return;
      const otherUser = conv.type === 'direct'
        ? (conv.other_user ?? conv.participants.find(p => String(p.id) !== String(user?.id)))
        : null;
      if (!otherUser) return;

      try {
        const presence = await chatService.getPresence([otherUser.id]);
        const fresh = presence[otherUser.id];
        if (!fresh) return;

        setSelectedConversation(prev => {
          if (!prev) return prev;
          const updated = {
            ...prev,
            other_user: prev.other_user
              ? { ...prev.other_user, is_online: fresh.is_online, last_seen: fresh.last_seen }
              : prev.other_user,
            participants: prev.participants.map(p =>
              p.id === otherUser.id ? { ...p, is_online: fresh.is_online, last_seen: fresh.last_seen } : p
            ),
          };
          selectedConvRef.current = updated;
          return updated;
        });

        // Also patch the sidebar conversation list
        setConversations(prevConvs =>
          prevConvs.map(c => {
            if (c.id !== conv.id) return c;
            return {
              ...c,
              other_user: c.other_user
                ? { ...c.other_user, is_online: fresh.is_online, last_seen: fresh.last_seen }
                : c.other_user,
              participants: c.participants.map(p =>
                p.id === otherUser.id ? { ...p, is_online: fresh.is_online, last_seen: fresh.last_seen } : p
              ),
            };
          })
        );
      } catch {
        // silently ignore
      }
    }, 15_000);
    return () => clearInterval(presenceInterval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Ensure every direct conversation has other_user set from participants if missing.
  // This is a frontend safety net against the PHP foreach-reference bug.
  const normalizeConversations = useCallback((data: Conversation[]): Conversation[] => {
    const currentUserId = String(user?.id);
    return data.map(conv => {
      if (conv.type !== 'direct') return conv;
      if (conv.other_user && String(conv.other_user.id) !== currentUserId) return conv;
      // other_user is missing or accidentally set to the current user — reconstruct it
      const other = conv.participants.find(p => String(p.id) !== currentUserId);
      return other ? { ...conv, other_user: other } : conv;
    });
  }, [user?.id]);

  const fetchConversations = async () => {
    setIsLoading(true);
    try {
      const raw = await chatService.getConversations();
      setConversations(normalizeConversations(raw));
    } catch (err) {
      // Failed to fetch conversations
    } finally {
      setIsLoading(false);
    }
  };

  const fetchConversationsSilent = async () => {
    try {
      const data = await chatService.getConversations();
      const normalized = normalizeConversations(data);
      setConversations(normalized);

      // Patch the selectedConversation's online status from the freshly fetched list
      const conv = selectedConvRef.current;
      if (conv) {
        const freshConv = normalized.find(c => c.id === conv.id);
        if (freshConv) {
          const freshOther = freshConv.other_user
            ?? freshConv.participants.find(p => String(p.id) !== String(user?.id));
          if (freshOther) {
            setSelectedConversation(prev => {
              if (!prev) return prev;
              const updated = {
                ...prev,
                other_user: prev.other_user
                  ? { ...prev.other_user, is_online: freshOther.is_online, last_seen: freshOther.last_seen }
                  : prev.other_user,
                participants: prev.participants.map(p => {
                  const fp = freshConv.participants.find(fp2 => fp2.id === p.id);
                  return fp ? { ...p, is_online: fp.is_online, last_seen: fp.last_seen } : p;
                }),
              };
              selectedConvRef.current = updated;
              return updated;
            });
          }
        }
      }
    } catch (err) {
      // Silent fetch error
    }
  };

  const fetchMessages = async (conversationId: number) => {
    try {
      const data = await chatService.getMessages(conversationId);
      setMessages(data.messages);
      if (data.messages.length > 0) {
        setLastMessageId(Math.max(...data.messages.map(m => m.id)));
      }
      
      // Build the correct conversation object with other_user from participants
      if (data.conversation) {
        const currentUserId = String(user?.id);
        let otherUser: ChatUser | undefined = undefined;
        
        // First try other_user from API if it's NOT the current user
        if (data.conversation.other_user) {
          const apiOtherUserId = String(data.conversation.other_user.id);
          if (apiOtherUserId !== currentUserId) {
            otherUser = data.conversation.other_user;
          }
        }
        
        // If no valid other_user, find from participants (NOT the current user)
        if (!otherUser && data.participants && data.participants.length > 0) {
          for (const p of data.participants) {
            if (String(p.id) !== currentUserId) {
              otherUser = p;
              break;
            }
          }
        }
        
        const updatedConversation: Conversation = {
          ...data.conversation,
          other_user: otherUser,
          participants: data.participants || []
        };
        
        setSelectedConversation(updatedConversation);
      }
      
      await chatService.markAsRead(conversationId);
    } catch (err) {
      // Failed to fetch messages
    }
  };

  const fetchNewMessages = async () => {
    if (!selectedConversation) return;
    
    try {
      // Fetch all messages to get updated read status
      const data = await chatService.getMessages(selectedConversation.id);
      
      if (data.messages && data.messages.length > 0) {
        // Update messages with fresh data including read status
        setMessages(prev => {
          // Create a map of existing messages for quick lookup
          const existingById = new Map(prev.map(m => [m.id, m]));
          
          // Merge with new data - update existing messages and add new ones
          const updatedMessages = data.messages.map((newMsg: Message) => {
            const existing = existingById.get(newMsg.id);
            if (existing) {
              // Update read status for existing messages
              return {
                ...existing,
                is_read: newMsg.is_read,
                read_at: newMsg.read_at,
                read_by: newMsg.read_by
              };
            }
            return newMsg;
          });
          
          // Sort by created_at
          updatedMessages.sort((a: Message, b: Message) => 
            new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
          );
          
          return updatedMessages;
        });
        
        const maxId = Math.max(...data.messages.map((m: Message) => m.id));
        if (maxId > lastMessageId) {
          // Check if the newest message is from someone else — play sound
          const newestMsg = data.messages.find((m: Message) => m.id === maxId);
          if (newestMsg && String(newestMsg.sender_id) !== String(user?.id)) {
            playMessageSound();
          }

          setLastMessageId(maxId);
          lastKnownMsgIdRef.current = maxId;
          await chatService.markAsRead(selectedConversation.id);
          setTimeout(scrollToBottom, 100);
        }
      }
    } catch (err) {
      // Failed to fetch new messages
    }
  };

  const handleSelectConversation = async (conv: Conversation) => {
    // Clear previous conversation state first
    setMessages([]);
    setLastMessageId(0);
    setOpenMenuId(null); // Close any open menu
    // Set new conversation immediately for UI feedback
    setSelectedConversation(conv);
    // Fetch fresh data which will update selectedConversation with correct other_user
    await fetchMessages(conv.id);
    inputRef.current?.focus();
  };

  const handleDeleteConversation = async (conversationId: number) => {
    if (isDeleting) return;
    
    setIsDeleting(true);
    try {
      await chatService.deleteConversation(conversationId);
      // Remove from local state immediately
      setConversations(prev => prev.filter(c => c.id !== conversationId));
      // If this was the selected conversation, clear it
      if (selectedConversation?.id === conversationId) {
        setSelectedConversation(null);
        setMessages([]);
      }
      setOpenMenuId(null);
    } catch (err) {
      alert('Failed to delete chat. Please try again.');
    } finally {
      setIsDeleting(false);
    }
  };

  const toggleMenu = (conversationId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setOpenMenuId(prev => prev === conversationId ? null : conversationId);
  };

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = () => {
      if (openMenuId !== null) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [openMenuId]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedMessage = newMessage.trim();
    if (!selectedConversation || !trimmedMessage || isSending) return;

    // Clear input immediately for better UX
    setNewMessage('');
    setIsSending(true);
    
    try {
      const message = await chatService.sendMessage(selectedConversation.id, trimmedMessage);
      
      // Add message to state, avoiding duplicates
      setMessages(prev => {
        const exists = prev.some(m => m.id === message.id);
        if (exists) return prev;
        return [...prev, message];
      });
      setLastMessageId(prev => Math.max(prev, message.id));
      
      // Refresh conversation list
      fetchConversationsSilent();
      setTimeout(scrollToBottom, 100);
    } catch (err) {
      // Restore message on error
      setNewMessage(trimmedMessage);
    } finally {
      setIsSending(false);
      inputRef.current?.focus();
    }
  };

  // Handle input change
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value);
  };

  // Check if user is online — trusts the server flag only.
  // The backend computes is_online = 1 AND last_seen within 60 s, so this
  // is always accurate when the heartbeat system is running.
  const isUserOnline = useCallback((_userId: number | undefined, apiIsOnline?: boolean): boolean => {
    return apiIsOnline === true;
  }, []);

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    setIsSearching(true);
    try {
      // Always search, even with empty query to show all users
      const results = await chatService.searchUsers(query || '');
      setSearchResults(results);
    } catch (err) {
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  // Load users when new chat modal opens
  useEffect(() => {
    if (showNewChat) {
      handleSearch('');
    }
  }, [showNewChat]);

  const handleStartChat = async (chatUser: ChatUser) => {
    try {
      const result = await chatService.createConversation(chatUser.id);
      setShowNewChat(false);
      setSearchQuery('');
      setSearchResults([]);

      // Fetch the fresh conversation list and find the new conversation in it
      const freshConvs = await chatService.getConversations();
      const normalizedConvs = normalizeConversations(freshConvs);
      setConversations(normalizedConvs);

      const conv = normalizedConvs.find(c => c.id === result.id) || {
        id: result.id,
        type: 'direct' as const,
        name: null,
        updated_at: new Date().toISOString(),
        unread_count: 0,
        last_message: null,
        last_message_at: null,
        participants: [chatUser],
        other_user: chatUser,
      };
      handleSelectConversation(conv);
    } catch (err) {
      // Failed to start chat
    }
  };

  const formatMessageTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return format(date, 'h:mm a');
  };

  const formatConversationTime = (dateStr: string | null) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    if (isToday(date)) return format(date, 'h:mm a');
    if (isYesterday(date)) return 'Yesterday';
    return format(date, 'MMM d');
  };

  const formatDateSeparator = (dateStr: string) => {
    const date = new Date(dateStr);
    if (isToday(date)) return 'Today';
    if (isYesterday(date)) return 'Yesterday';
    return format(date, 'MMMM d, yyyy');
  };

  const shouldShowDateSeparator = (currentMsg: Message, prevMsg: Message | null) => {
    if (!prevMsg) return true;
    return !isSameDay(new Date(currentMsg.created_at), new Date(prevMsg.created_at));
  };

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase();
  };

  // Helper function to check if two IDs are the same (handles string/number comparison)
  const isSameUser = (id1: number | string | undefined, id2: number | string | undefined): boolean => {
    if (id1 === undefined || id2 === undefined || id1 === null || id2 === null) return false;
    return String(id1) === String(id2);
  };

  // Helper function to get the other user from a conversation (NOT the current user)
  const getOtherUser = (conv: Conversation): ChatUser | null => {
    if (!conv) return null;
    
    const currentUserId = user?.id;
    
    // No current user ID - can't determine other user
    if (currentUserId === undefined || currentUserId === null) {
      return conv.other_user || null;
    }
    
    // For direct chats, check if API provided other_user and it's NOT the current user
    if (conv.type === 'direct' && conv.other_user) {
      if (!isSameUser(conv.other_user.id, currentUserId)) {
        return conv.other_user;
      }
    }
    
    // Find from participants - the one that is NOT the current user
    if (conv.participants && conv.participants.length > 0) {
      for (const p of conv.participants) {
        if (!isSameUser(p.id, currentUserId)) {
          return p;
        }
      }
    }
    
    // If we still haven't found anyone, return null (don't return current user!)
    return null;
  };

  const getRoleColor = (userRole: string) => {
    switch (userRole) {
      case 'super_admin': return 'bg-gradient-to-br from-purple-500 to-purple-700';
      case 'hr_admin': return 'bg-gradient-to-br from-emerald-500 to-emerald-700';
      case 'manager': return 'bg-gradient-to-br from-blue-500 to-blue-700';
      case 'team_lead': return 'bg-gradient-to-br from-amber-500 to-amber-700';
      default: return 'bg-gradient-to-br from-gray-500 to-gray-700';
    }
  };

  const getConversationName = (conv: Conversation) => {
    if (conv.type === 'group') return conv.name || 'Group Chat';
    
    // For direct chats, use the helper to get the correct other user
    const otherUser = getOtherUser(conv);
    
    if (otherUser) {
      // Try first_name + last_name
      if (otherUser.first_name && otherUser.last_name) {
        return `${otherUser.first_name} ${otherUser.last_name}`;
      }
      // Try just first_name
      if (otherUser.first_name) {
        return otherUser.first_name;
      }
      // Try just last_name
      if (otherUser.last_name) {
        return otherUser.last_name;
      }
      // Try employee_id as fallback
      if (otherUser.employee_id) {
        return otherUser.employee_id;
      }
    }
    
    // Last resort: try conv.name
    if (conv.name) {
      return conv.name;
    }
    
    return 'Chat';
  };

  const formatLastSeen = (lastSeen: string | null | undefined) => {
    if (!lastSeen) return 'Offline';
    try {
      const date = new Date(lastSeen);
      if (isNaN(date.getTime())) return 'Offline';
      
      if (isToday(date)) {
        return `Last seen today at ${format(date, 'h:mm a')}`;
      } else if (isYesterday(date)) {
        return `Last seen yesterday at ${format(date, 'h:mm a')}`;
      } else {
        return `Last seen ${format(date, 'MMM d')} at ${format(date, 'h:mm a')}`;
      }
    } catch {
      return 'Offline';
    }
  };

  const renderReadReceipt = (msg: Message) => {
    const isMe = msg.sender_id === user?.id;
    if (!isMe) return null;

    const msgAny = msg as unknown as { is_read?: boolean; read_at?: string };
    
    if (msgAny.is_read && msgAny.read_at) {
      return (
        <div className="flex items-center gap-1 text-blue-500" title={`Read at ${format(new Date(msgAny.read_at), 'h:mm a')}`}>
          <CheckCheck className="w-4 h-4" />
        </div>
      );
    }
    return (
      <div className="flex items-center gap-1 text-gray-400">
        <Check className="w-4 h-4" />
      </div>
    );
  };

  const filteredConversations = conversations.filter(conv => {
    if (!searchQuery || showNewChat) return true;
    const name = getConversationName(conv).toLowerCase();
    return name.includes(searchQuery.toLowerCase());
  });

  return (
    <DashboardLayout role={(user?.role as UserRole) || role} title="Messages" noPadding>
      {/* Full page chat container - no card wrapper */}
      <div className="flex h-full overflow-hidden bg-gray-50">
        
        {/* Left Sidebar - Conversations */}
        <div className={`w-full md:w-[340px] lg:w-[380px] flex-shrink-0 border-r border-gray-200 flex flex-col bg-white overflow-hidden ${selectedConversation ? 'hidden md:flex' : 'flex'}`}>
          
          {/* Header - Fixed */}
          <div className="flex-shrink-0 p-4 border-b border-gray-200">
            <div className="flex items-center justify-between mb-3">
              <h1 className="text-xl font-bold text-gray-900">Chats</h1>
              <button
                onClick={() => { setShowNewChat(true); setSearchQuery(''); }}
                className="w-9 h-9 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-full flex items-center justify-center shadow-md transition-all hover:scale-105"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search conversations..."
                value={showNewChat ? '' : searchQuery}
                onChange={(e) => !showNewChat && setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-gray-100 border-0 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all text-sm"
              />
            </div>
          </div>

          {/* Conversations List - Scrollable */}
          <div className="flex-1 overflow-y-auto min-h-0">
            {isLoading ? (
              <div className="flex items-center justify-center h-40">
                <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 text-gray-500 p-6">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-3">
                  <MessageCircle className="w-8 h-8 text-gray-300" />
                </div>
                <p className="font-medium text-gray-600 text-sm">No conversations yet</p>
                <p className="text-xs text-gray-400 mt-1">Start chatting with colleagues</p>
                <button
                  onClick={() => setShowNewChat(true)}
                  className="mt-3 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-full transition-colors"
                >
                  Start New Chat
                </button>
              </div>
            ) : (
              <div className="py-1">
                {filteredConversations.map(conv => {
                  const otherUser = getOtherUser(conv);
                  return (
                  <div
                    key={conv.id}
                    onClick={() => handleSelectConversation(conv)}
                    className={`flex items-center gap-3 px-3 py-2.5 mx-1 rounded-xl cursor-pointer transition-all relative group ${
                      selectedConversation?.id === conv.id 
                        ? 'bg-blue-50' 
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className="relative flex-shrink-0">
                      {conv.type === 'group' ? (
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                          <Users className="w-6 h-6 text-white" />
                        </div>
                      ) : otherUser?.profile_photo ? (
                        <img src={getProfilePhotoUrl(otherUser.profile_photo)!} alt="" className="w-12 h-12 rounded-full object-cover" />
                      ) : (
                        <div className={`w-12 h-12 rounded-full ${getRoleColor(otherUser?.role || 'employee')} flex items-center justify-center text-white font-semibold text-sm`}>
                          {otherUser?.first_name && otherUser?.last_name 
                            ? getInitials(otherUser.first_name, otherUser.last_name) 
                            : <User className="w-5 h-5" />}
                        </div>
                      )}
                      {isUserOnline(otherUser?.id, otherUser?.is_online) && (
                        <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full animate-pulse"></span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h3 className={`font-medium text-sm truncate ${conv.unread_count > 0 ? 'text-gray-900' : 'text-gray-700'}`}>
                          {getConversationName(conv)}
                        </h3>
                        <div className="flex items-center gap-1 flex-shrink-0 ml-2">
                          <span className="text-[11px] text-gray-400">
                            {formatConversationTime(conv.last_message_at)}
                          </span>
                          {/* Three-dot menu button */}
                          <div className="relative">
                            <button
                              onClick={(e) => toggleMenu(conv.id, e)}
                              className="p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>
                            {/* Dropdown Menu */}
                            {openMenuId === conv.id && (
                              <div 
                                className="absolute right-0 top-full mt-1 w-36 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  onClick={() => handleDeleteConversation(conv.id)}
                                  disabled={isDeleting}
                                  className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 disabled:opacity-50"
                                >
                                  <Trash2 className="w-4 h-4" />
                                  {isDeleting ? 'Deleting...' : 'Delete Chat'}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between mt-0.5">
                        <p className={`text-xs truncate ${conv.unread_count > 0 ? 'text-gray-700 font-medium' : 'text-gray-500'}`}>
                          {conv.last_message || 'No messages yet'}
                        </p>
                        {conv.unread_count > 0 && (
                          <span className="ml-2 flex-shrink-0 min-w-[18px] h-[18px] bg-blue-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1">
                            {conv.unread_count > 99 ? '99+' : conv.unread_count}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Side - Chat Area */}
        <div className={`flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden ${!selectedConversation ? 'hidden md:flex' : 'flex'}`}>
          {selectedConversation ? (
            <>
              {/* Chat Header - Fixed */}
              {(() => {
                const headerOtherUser = getOtherUser(selectedConversation);
                return (
              <div className="flex-shrink-0 flex items-center justify-between px-4 py-3 bg-white border-b border-gray-200">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setSelectedConversation(null)}
                    className="md:hidden p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <ArrowLeft className="w-5 h-5 text-gray-600" />
                  </button>
                  <div className="relative">
                    {selectedConversation.type === 'group' ? (
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                        <Users className="w-5 h-5 text-white" />
                      </div>
                    ) : headerOtherUser?.profile_photo ? (
                      <img src={getProfilePhotoUrl(headerOtherUser.profile_photo)!} alt="" className="w-10 h-10 rounded-full object-cover" />
                    ) : (
                      <div className={`w-10 h-10 rounded-full ${getRoleColor(headerOtherUser?.role || 'employee')} flex items-center justify-center text-white font-medium text-sm`}>
                        {headerOtherUser?.first_name && headerOtherUser?.last_name 
                          ? getInitials(headerOtherUser.first_name, headerOtherUser.last_name) 
                          : <User className="w-4 h-4" />}
                      </div>
                    )}
                    {isUserOnline(headerOtherUser?.id, headerOtherUser?.is_online) && (
                      <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-white rounded-full animate-pulse"></span>
                    )}
                  </div>
                  <div>
                    <h2 className="font-semibold text-sm text-gray-900">{getConversationName(selectedConversation)}</h2>
                    <p className="text-xs text-gray-500">
                      {isUserOnline(headerOtherUser?.id, headerOtherUser?.is_online) ? (
                        <span className="text-green-600 font-medium flex items-center gap-1">
                          <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
                          Online
                        </span>
                      ) : (
                        <span className="text-gray-400">
                          {formatLastSeen(headerOtherUser?.last_seen)}
                        </span>
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-500">
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </div>
              </div>
                );
              })()}

              {/* Messages Container - Scrollable */}
              <div 
                ref={messagesContainerRef}
                className="flex-1 overflow-y-auto min-h-0 px-4 py-3 bg-gray-50"
              >
                {messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-gray-500">
                    <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-3">
                      <MessageCircle className="w-10 h-10 text-gray-300" />
                    </div>
                    <p className="font-medium text-gray-600 text-sm">No messages yet</p>
                    <p className="text-xs text-gray-400">Send a message to start the conversation</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {messages.map((msg, index) => {
                      const isMe = msg.sender_id === user?.id;
                      const prevMsg = index > 0 ? messages[index - 1] : null;
                      const showDate = shouldShowDateSeparator(msg, prevMsg);
                      const showAvatar = !prevMsg || prevMsg.sender_id !== msg.sender_id || showDate;

                      return (
                        <div key={msg.id}>
                          {/* Date Separator */}
                          {showDate && (
                            <div className="flex items-center justify-center my-4">
                              <div className="px-3 py-1 bg-white rounded-full shadow-sm text-[11px] font-medium text-gray-500">
                                {formatDateSeparator(msg.created_at)}
                              </div>
                            </div>
                          )}

                          {/* Message */}
                          <div className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                            <div className={`flex items-end gap-2 max-w-[80%] md:max-w-[70%] lg:max-w-[60%] ${isMe ? 'flex-row-reverse' : ''}`}>
                              {showAvatar && !isMe ? (
                                (msg as any).profile_photo ? (
                                  <img src={getProfilePhotoUrl((msg as any).profile_photo)!} alt="" className="w-7 h-7 rounded-full flex-shrink-0 object-cover" />
                                ) : (
                                  <div className={`w-7 h-7 rounded-full flex-shrink-0 ${getRoleColor(msg.role)} flex items-center justify-center text-white text-[10px] font-medium`}>
                                    {getInitials(msg.first_name, msg.last_name)}
                                  </div>
                                )
                              ) : !isMe ? (
                                <div className="w-7 flex-shrink-0" />
                              ) : null}
                              
                              <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} min-w-0`}>
                                {showAvatar && !isMe && (
                                  <p className="text-[10px] text-gray-500 mb-0.5 ml-1 font-medium">
                                    {msg.first_name} {msg.last_name}
                                  </p>
                                )}
                                <div className={`px-3 py-2 rounded-2xl ${
                                  isMe
                                    ? 'bg-blue-600 text-white rounded-br-sm'
                                    : 'bg-white text-gray-800 rounded-bl-sm shadow-sm'
                                }`} style={{ wordBreak: 'break-word', overflowWrap: 'break-word' }}>
                                  <p className="text-sm leading-relaxed whitespace-pre-wrap" style={{ wordBreak: 'break-word' }}>{msg.message}</p>
                                </div>
                                <div className={`flex items-center gap-1 mt-0.5 ${isMe ? 'justify-end mr-1' : 'ml-1'}`}>
                                  <span className="text-[10px] text-gray-400">{formatMessageTime(msg.created_at)}</span>
                                  {renderReadReceipt(msg)}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>

              {/* Message Input - Fixed */}
              <div className="flex-shrink-0 px-4 py-3 bg-white border-t border-gray-200">
                <form onSubmit={handleSendMessage} className="flex items-center gap-3">
                  <div className="flex-1">
                    <input
                      ref={inputRef}
                      type="text"
                      value={newMessage}
                      onChange={handleInputChange}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          if (newMessage.trim() && !isSending && selectedConversation) {
                            handleSendMessage(e as unknown as React.FormEvent);
                          }
                        }
                      }}
                      placeholder="Type a message..."
                      className="w-full px-4 py-2.5 bg-gray-100 border-0 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all text-sm"
                      disabled={isSending}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!newMessage.trim() || isSending}
                    className="w-10 h-10 bg-blue-600 hover:bg-blue-700 text-white rounded-xl flex items-center justify-center transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                  </button>
                </form>
              </div>
            </>
          ) : (
            /* No Chat Selected */
            <div className="flex-1 flex flex-col items-center justify-center bg-gray-50 p-6">
              <div className="w-24 h-24 bg-blue-50 rounded-full flex items-center justify-center mb-4">
                <MessageSquare className="w-12 h-12 text-blue-500" />
              </div>
              <h2 className="text-xl font-bold text-gray-800 mb-2">Welcome to Messages</h2>
              <p className="text-sm text-gray-500 text-center max-w-sm mb-4">
                Connect with your colleagues instantly. Select a conversation or start a new chat.
              </p>
              <button
                onClick={() => setShowNewChat(true)}
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-xl transition-all"
              >
                Start New Conversation
              </button>
            </div>
          )}
        </div>

        {/* New Chat Modal */}
        {showNewChat && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md max-h-[80vh] flex flex-col overflow-hidden">
              <div className="flex-shrink-0 flex items-center justify-between p-5 border-b border-gray-100">
                <h3 className="text-xl font-bold text-gray-900">New Message</h3>
                <button
                  onClick={() => { setShowNewChat(false); setSearchQuery(''); setSearchResults([]); }}
                  className="w-10 h-10 hover:bg-gray-100 rounded-full flex items-center justify-center transition-colors"
                >
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>
              
              <div className="flex-shrink-0 p-4 border-b border-gray-100">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search employees by name, email, or ID..."
                    value={searchQuery}
                    onChange={(e) => handleSearch(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 bg-gray-100 border-0 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
                    autoFocus
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto min-h-0">
                {isSearching ? (
                  <div className="flex items-center justify-center h-40">
                    <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                  </div>
                ) : searchResults.length === 0 && searchQuery ? (
                  <div className="flex flex-col items-center justify-center h-40 text-gray-500">
                    <User className="w-12 h-12 text-gray-300 mb-2" />
                    <p className="font-medium">No users found</p>
                    <p className="text-sm text-gray-400">Try a different search term</p>
                  </div>
                ) : searchResults.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-40 text-gray-500 p-6">
                    <Users className="w-16 h-16 text-gray-200 mb-3" />
                    <p className="font-medium text-gray-600">Find someone to chat with</p>
                    <p className="text-sm text-gray-400 text-center mt-1">Search by name, employee ID, or email</p>
                  </div>
                ) : (
                  <div className="py-2">
                    {searchResults.map(chatUser => {
                      const online = isUserOnline(chatUser.id, chatUser.is_online);
                      return (
                        <div
                          key={chatUser.id}
                          onClick={() => handleStartChat(chatUser)}
                          className="flex items-center gap-3 px-5 py-3 cursor-pointer hover:bg-gray-50 active:bg-gray-100 transition-colors"
                        >
                          {/* Avatar with online dot */}
                          <div className="relative flex-shrink-0">
                            <div className={`w-11 h-11 rounded-full ${getRoleColor(chatUser.role)} flex items-center justify-center text-white font-semibold shadow overflow-hidden`}>
                              {(chatUser as any).profile_photo ? (
                                <img src={getProfilePhotoUrl((chatUser as any).profile_photo)!} className="w-full h-full object-cover" alt="" />
                              ) : chatUser.first_name && chatUser.last_name
                                ? getInitials(chatUser.first_name, chatUser.last_name)
                                : <User className="w-5 h-5" />}
                            </div>
                            {/* Online / offline indicator dot */}
                            <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${online ? 'bg-green-500' : 'bg-gray-300'}`} />
                          </div>

                          {/* Name + status line */}
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-sm text-gray-900 truncate">
                              {chatUser.first_name} {chatUser.last_name}
                            </p>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              {online ? (
                                <>
                                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse flex-shrink-0" />
                                  <span className="text-xs font-medium text-green-600">Online</span>
                                </>
                              ) : (
                                <>
                                  <span className="w-1.5 h-1.5 rounded-full bg-gray-400 flex-shrink-0" />
                                  <span className="text-xs text-gray-400 truncate">
                                    {chatUser.last_seen
                                      ? formatLastSeen(chatUser.last_seen)
                                      : 'Offline'}
                                  </span>
                                </>
                              )}
                            </div>
                            {/* Designation / department below status */}
                            {(chatUser.designation || chatUser.department_name) && (
                              <p className="text-xs text-gray-400 truncate mt-0.5">
                                {chatUser.designation}
                                {chatUser.designation && chatUser.department_name && ' · '}
                                {chatUser.department_name}
                              </p>
                            )}
                          </div>

                          {/* Role badge */}
                          <span className={`flex-shrink-0 px-2.5 py-0.5 text-xs font-medium rounded-full ${
                            chatUser.role === 'hr_admin'    ? 'bg-emerald-100 text-emerald-700' :
                            chatUser.role === 'manager'     ? 'bg-blue-100    text-blue-700'    :
                            chatUser.role === 'team_lead'   ? 'bg-amber-100   text-amber-700'   :
                            chatUser.role === 'super_admin' ? 'bg-purple-100  text-purple-700'  :
                                                              'bg-gray-100    text-gray-600'
                          }`}>
                            {chatUser.role_label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default ChatPage;
