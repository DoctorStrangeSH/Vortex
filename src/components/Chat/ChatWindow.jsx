import { Icon } from '../UI/Icon';
import { useState, useEffect, useRef, useMemo } from 'preact/hooks';
import { chatService } from '../../services/chatService';
import { messageService } from '../../services/messageService';
import { retryPendingAttachmentCleanup } from '../../services/attachmentCleanup.js';
import { MAX_LEGACY_ATTACHMENT_BYTES } from '../../services/messageValidation';
import { dataUrlByteLength } from '../../services/dataUrlBytes.js';
import { sendStoredAttachment, STORAGE_UPLOADS_ENABLED } from '../../services/mediaService.js';
import { attachmentRetryNotice, mayRetryAttachment } from '../../services/attachmentRetryPolicy.js';
import { MAX_STORAGE_FILE_BYTES, validateLegacyMediaFile } from '../../services/mediaPolicy.js';
import { presenceService } from '../../services/presenceService';
import { voiceService } from '../../services/voiceService';
import { typingService } from '../../services/typingService';
import { watchChatActivity } from '../../services/chatActivitySubscriptions.js';
import { reactionService } from '../../services/reactionService';
import { soundService } from '../../services/soundService';
import { offlineService } from '../../services/offlineService';
import { queuedMessagePresentation } from '../../services/queuedMessagePresentation.js';
import { exportService } from '../../services/exportService';
import { wallpaperService } from '../../services/wallpaperService';
import { ChatHeader } from './ChatHeader';
import { PinnedMessagesDialog } from './PinnedMessagesDialog';
import { ChatInfoDialog } from './ChatInfoDialog';
import { BrandMark } from '../UI/BrandMark';
import { GroupMembersPanel } from './GroupMembersPanel';
import { MessageBubble } from './MessageBubble';
import { VirtualMessageList } from './VirtualMessageList';
import { MessageInput } from './MessageInput';
import { ContextMenu } from './ContextMenu';
import { ReactionPicker } from './ReactionPicker';
import { PinnedMessage } from './PinnedMessage';
import { MediaGallery } from './MediaGallery';
import { ImageViewer } from './ImageViewer';
import { PollCreator } from './PollCreator';
import { PollMessage } from './PollMessage';
import { ThemeCustomizer } from '../Theme/ThemeCustomizer';
import { StatusPicker } from '../Status/StatusPicker';
import { mergeMessagePages } from '../../services/messagePagination.js';
import { isNearChatBottom, getInitialChatScrollTarget, getMessageScrollTop, getBottomScrollTop, getCenteredMessageScrollTop } from '../../services/chatScroll.js';
import { shouldLoadOlderMessages } from '../../services/olderHistoryTrigger.js';
import { getNewIncomingIds, getUnreadIncomingIds, getFirstUnreadIncomingId, shouldPlayIncomingSound, shouldMarkMessagesRead, isMessageVisible, rememberRecentMessageIds } from '../../services/messageActivity.js';
import { createFrameScheduler } from '../../services/frameScheduler.js';
import { shouldCancelLongPress, shouldSuppressMessageClick } from '../../services/messageLongPress.js';
import { groupChatMessages } from '../../services/chatGrouping.js';
import { buildVirtualChatRows } from '../../services/virtualChatRows.js';
import { findPinnedInHistory } from '../../services/pinnedHistory.js';
import { canRestoreReadingAnchor, getVisibleReadingAnchor, getRememberedReadingPosition, rememberReadingPosition, loadReadingPositions, saveReadingPositions } from '../../services/chatReadingPosition.js';

export function ChatWindow({ chat, user, onBack, isMobile, drafts, onDraftChange }) {
    // Opt-in preview; the classic feed remains the default until interaction QA.
    const [virtualEnabled] = useState(() => new URLSearchParams(window.location.search).get('virtualChat') === '1');
    const [virtualNavigation, setVirtualNavigation] = useState(null);
    const virtualNavigationRequestRef = useRef(0);
    const [messages, setMessages] = useState([]);
    const [messagesLoading, setMessagesLoading] = useState(true);
    const [messageLoadError, setMessageLoadError] = useState(false);
    const [subscriptionRetry, setSubscriptionRetry] = useState(0);
    const [olderMessagesLoading, setOlderMessagesLoading] = useState(false);
    const [hasOlderMessages, setHasOlderMessages] = useState(false);
    const [pinnedNavigationNotice, setPinnedNavigationNotice] = useState('');
    const oldestCursorRef = useRef(null);
    const olderMessagesRef = useRef([]);
    const latestMessagesRef = useRef([]);
    const loadingOlderRef = useRef(false);
    const activeChatIdRef = useRef(null);
    const activeSubscriptionRef = useRef(null);
    const [edit, setEditingMessage] = useState(null);
    const editingMessage = edit && edit.chatId === chat?.id ? edit : null;
    const draft = drafts.get(chat?.id);
    const text = editingMessage?.text ?? draft?.text ?? '';
    const setText = (value) => {
        if (editingMessage) setEditingMessage({ ...editingMessage, text: value });
        else if (drafts.set(chat?.id, value)) onDraftChange();
    };
    const [otherStatus, setOtherStatus] = useState({ isOnline: false, lastSeen: null });
    const [contextMenu, setContextMenu] = useState(null);
    const contextMenuTriggerRef = useRef(null);
    const [isRecording, setIsRecording] = useState(false);
    const [voiceStarting, setVoiceStarting] = useState(false);
    const [recordSeconds, setRecordSeconds] = useState(0);
    const voiceAttemptRef = useRef(0);
    const voiceStartingRef = useRef(false);
    const [micDenied, setMicDenied] = useState(false);
    const [isTyping, setIsTyping] = useState(false);
    const [isDragOver, setIsDragOver] = useState(false);
    const [previewImage, setPreviewImage] = useState(null);
    const [showReactions, setShowReactions] = useState(null);
    const [showGallery, setShowGallery] = useState(false);
    const [showAllPinned, setShowAllPinned] = useState(false);
    const [showInfo, setShowInfo] = useState(false);
    const [showPollCreator, setShowPollCreator] = useState(false);
    const [showTheme, setShowTheme] = useState(false);
    const [showStatus, setShowStatus] = useState(false);
    const [showMembers, setShowMembers] = useState(false);
    const [nowPlaying, setNowPlaying] = useState(null);
    const [selectedMessages, setSelectedMessages] = useState([]);
    const [selectionMode, setSelectionMode] = useState(false);
    const [isOnline, setIsOnline] = useState(navigator.onLine);
    const [sending, setSending] = useState(false);
    const [sendNotice, setSendNotice] = useState('');
    const [failedAttachment, setFailedAttachment] = useState(null);
    const [uploadingAttachments, setUploadingAttachments] = useState(false);
    const attachmentSendingRef = useRef(false);
    const [showJumpToLatest, setShowJumpToLatest] = useState(false);
    const [newIncomingCount, setNewIncomingCount] = useState(0);
    const [firstUnreadMessageId, setFirstUnreadMessageId] = useState(null);
    const [pendingActions, setPendingActions] = useState([]);
    const sendingRef = useRef(false);
    const messagesEndRef = useRef(null);
    const shouldAutoScroll = useRef(true);
    const messagesContainerRef = useRef(null);
    const longPressRef = useRef(null);
    const suppressClickRef = useRef(null);
    const pinnedHighlightRef = useRef(null);
    const pinnedTargetRef = useRef(null);
    const seenMessageIdsRef = useRef(null);
    const unreadBoundaryCapturedRef = useRef(false);
    const initialScrollDoneRef = useRef(false);
    const readAttemptIdsRef = useRef(new Set());
    const markVisibleAsReadRef = useRef(null);
    const readingPositionsRef = useRef(null);
    if (readingPositionsRef.current === null) {
        let storage = null;
        try { storage = window.sessionStorage; } catch { /* Browser storage disabled. */ }
        readingPositionsRef.current = loadReadingPositions(user.uid, storage);
    }
    const positionSaveTimerRef = useRef(null);

    useEffect(() => {
        const retryCleanup = () => {
            void retryPendingAttachmentCleanup().catch(error => {
                console.warn('Не удалось повторить очистку удалённых вложений', error);
            });
        };
        retryCleanup();
        window.addEventListener('online', retryCleanup);
        return () => window.removeEventListener('online', retryCleanup);
    }, []);

    useEffect(() => {
        const flushPositions = () => {
            if (positionSaveTimerRef.current) clearTimeout(positionSaveTimerRef.current);
            positionSaveTimerRef.current = null;
            let storage = null;
            try { storage = window.sessionStorage; } catch { /* Browser storage disabled. */ }
            saveReadingPositions(user.uid, readingPositionsRef.current, storage);
        };
        window.addEventListener('pagehide', flushPositions);
        return () => {
            window.removeEventListener('pagehide', flushPositions);
            flushPositions();
        };
    }, [user.uid]);

    useEffect(() => {
        if (!isRecording) return;
        const started = Date.now();
        const timer = setInterval(() => setRecordSeconds(Math.floor((Date.now() - started) / 1000)), 250);
        return () => clearInterval(timer);
    }, [isRecording]);

    // Offline listener
    useEffect(() => {
        offlineService.setActiveUser(user.uid);
        offlineService.init();
        const unsubscribeNetwork = offlineService.onChange(setIsOnline);
        const unsubscribeQueue = offlineService.onQueueChange(setPendingActions);
        return () => { offlineService.setActiveUser(null); unsubscribeNetwork(); unsubscribeQueue(); };
    }, [user.uid]);

    useEffect(() => () => {
        if (longPressRef.current?.timer) clearTimeout(longPressRef.current.timer);
        if (pinnedHighlightRef.current) {
            clearTimeout(pinnedHighlightRef.current.timer);
            pinnedHighlightRef.current.element.style.outline = pinnedHighlightRef.current.previousOutline;
            pinnedHighlightRef.current = null;
        }
    }, []);

    // Очистка при смене чата
    useEffect(() => {
        if (longPressRef.current?.timer) clearTimeout(longPressRef.current.timer);
        longPressRef.current = null;
        suppressClickRef.current = null;
        // Dismiss overlays that may still hold object URLs or content from the previous chat.
        setPreviewImage(null);
        setShowGallery(false);
        setNowPlaying(null);
        setContextMenu(null);
        setShowReactions(null);
        setShowAllPinned(false);
        setShowInfo(false);
        setShowMembers(false);
        setShowPollCreator(false);
        setShowTheme(false);
        setShowStatus(false);
        setSelectionMode(false);
        setSelectedMessages([]);
        if (pinnedHighlightRef.current) {
            clearTimeout(pinnedHighlightRef.current.timer);
            pinnedHighlightRef.current.element.style.outline = pinnedHighlightRef.current.previousOutline;
            pinnedHighlightRef.current = null;
        }
        if (!chat) {
            setMessages([]);
            setMessagesLoading(false);
            setIsRecording(false);
            setVoiceStarting(false);
            setRecordSeconds(0);
            sendingRef.current = false;
            setSending(false);
            setSendNotice('');
            setFailedAttachment(null);
            return;
        }
        const currentChatId = chat.id;
        const subscriptionToken = Symbol('chat-subscription');
        activeSubscriptionRef.current = subscriptionToken;
        activeChatIdRef.current = currentChatId;
        const currentUserId = user.uid;
        setMessages([]);
        setMessagesLoading(true);
        setMessageLoadError(false);
        setOlderMessagesLoading(false);
        setHasOlderMessages(false);
        setPinnedNavigationNotice('');
        pinnedTargetRef.current = null;
        oldestCursorRef.current = null;
        olderMessagesRef.current = [];
        latestMessagesRef.current = [];
        seenMessageIdsRef.current = null;
        unreadBoundaryCapturedRef.current = false;
        initialScrollDoneRef.current = false;
        setFirstUnreadMessageId(null);
        readAttemptIdsRef.current = new Set();
        loadingOlderRef.current = false;
        shouldAutoScroll.current = true;
        setShowJumpToLatest(false);
        setNewIncomingCount(0);
        setEditingMessage(null);
        sendingRef.current = false;
        setSending(false);
        setSendNotice('');
        setFailedAttachment(null);
        setIsRecording(false);
        setVoiceStarting(false);
        setRecordSeconds(0);
        voiceStartingRef.current = false;
        setOtherStatus({ isOnline: false, lastSeen: null });
        const readAttempts = readAttemptIdsRef.current;
        const markVisibleAsRead = () => {
            if (activeSubscriptionRef.current !== subscriptionToken || !initialScrollDoneRef.current || !shouldMarkMessagesRead({ visibilityState: document.visibilityState, hasFocus: document.hasFocus() })) return;
            const container = messagesContainerRef.current;
            if (!container) return;
            const loadedMessages = mergeMessagePages(olderMessagesRef.current, latestMessagesRef.current);
            const unreadIds = new Set(getUnreadIncomingIds(loadedMessages, currentUserId, readAttempts));
            if (!unreadIds.size) return;
            const viewport = container.getBoundingClientRect();
            const visibleIds = Array.from(container.querySelectorAll('[data-msg-id]'))
                .filter(element => unreadIds.has(element.dataset.msgId) && isMessageVisible(element.getBoundingClientRect(), viewport))
                .map(element => element.dataset.msgId);
            for (const messageId of visibleIds) {
                readAttempts.add(messageId);
                messageService.markAsRead(currentChatId, currentUserId, messageId).catch(error => {
                    readAttempts.delete(messageId);
                    console.warn('Не удалось отметить сообщение прочитанным', error);
                });
            }
        };
        const readScheduler = createFrameScheduler(markVisibleAsRead, requestAnimationFrame, cancelAnimationFrame);
        markVisibleAsReadRef.current = readScheduler.schedule;
        document.addEventListener('visibilitychange', readScheduler.schedule);
        window.addEventListener('focus', readScheduler.schedule);
        // A failed read receipt is eligible for retry once the connection returns.
        window.addEventListener('online', readScheduler.schedule);
        const unsubscribe = messageService.subscribeToMessages(chat.id, (msgs, cursor, hasMore) => {
            // A queued Firestore callback may arrive after the user switched chats.
            // Never apply data or notifications from the previous subscription.
            if (activeSubscriptionRef.current !== subscriptionToken) return;
            if (!unreadBoundaryCapturedRef.current && msgs.length) {
                unreadBoundaryCapturedRef.current = true;
                setFirstUnreadMessageId(getFirstUnreadIncomingId(msgs, currentUserId));
            }
            if (seenMessageIdsRef.current) {
                const newIncoming = getNewIncomingIds(seenMessageIdsRef.current, msgs, currentUserId);
                if (newIncoming.length && !shouldAutoScroll.current) {
                    setNewIncomingCount(count => count + newIncoming.length);
                    setShowJumpToLatest(true);
                }
                if (newIncoming.length > 0 &&
                    shouldPlayIncomingSound({ visibilityState: document.visibilityState, hasFocus: document.hasFocus() })) {
                    soundService.playMessageSound();
                }
            }
            seenMessageIdsRef.current = rememberRecentMessageIds(seenMessageIdsRef.current, msgs);
            latestMessagesRef.current = msgs;
            if (!olderMessagesRef.current.length) {
                oldestCursorRef.current = cursor;
                setHasOlderMessages(hasMore);
            }
            const loadedMessages = mergeMessagePages(olderMessagesRef.current, msgs);
            // Keep the original unread anchor until initial navigation completes.
            // Afterwards follow server read receipts so cleared unread markers vanish.
            if (initialScrollDoneRef.current) {
                setFirstUnreadMessageId(getFirstUnreadIncomingId(loadedMessages, currentUserId));
            }
            setMessages(loadedMessages);
            setMessagesLoading(false);
        }, error => {
            if (activeSubscriptionRef.current !== subscriptionToken) return;
            console.warn('Не удалось подписаться на сообщения', error);
            setMessagesLoading(false);
            setMessageLoadError(true);
        });
        return () => {
            voiceAttemptRef.current += 1;
            voiceService.cancelRecording();
            voiceStartingRef.current = false;
            activeSubscriptionRef.current = null;
            activeChatIdRef.current = null;
            markVisibleAsReadRef.current = null;
            readScheduler.cancel();
            document.removeEventListener('visibilitychange', readScheduler.schedule);
            window.removeEventListener('focus', readScheduler.schedule);
            window.removeEventListener('online', readScheduler.schedule);
            unsubscribe?.();
            setMessages([]);
            typingService.stopTyping(currentChatId, currentUserId);
        };
    }, [chat?.id, user.uid, subscriptionRetry]);

    const loadOlderMessages = async () => {
        if (!chat || !oldestCursorRef.current || loadingOlderRef.current || !hasOlderMessages) return;
        loadingOlderRef.current = true;
        setOlderMessagesLoading(true);
        const currentChatId = chat.id;
        const expectedSubscription = activeSubscriptionRef.current;
        const container = messagesContainerRef.current;
        const previousHeight = container?.scrollHeight || 0;
        shouldAutoScroll.current = false;
        setShowJumpToLatest(true);
        try {
            const page = await messageService.fetchOlderMessages(currentChatId, oldestCursorRef.current);
            if (activeSubscriptionRef.current !== expectedSubscription) return;
            oldestCursorRef.current = page.cursor;
            olderMessagesRef.current = mergeMessagePages(page.messages, olderMessagesRef.current);
            setHasOlderMessages(page.hasMore);
            setMessages(mergeMessagePages(olderMessagesRef.current, latestMessagesRef.current));
            requestAnimationFrame(() => {
                if (!virtualEnabled && container && activeSubscriptionRef.current === expectedSubscription) {
                    container.scrollTop += container.scrollHeight - previousHeight;
                }
            });
        } catch (error) {
            if (activeSubscriptionRef.current === expectedSubscription) {
                alert(error.message || 'Не удалось загрузить историю');
            }
        } finally {
            if (activeSubscriptionRef.current === expectedSubscription) {
                loadingOlderRef.current = false;
                setOlderMessagesLoading(false);
            }
        }
    };

    const scrollToChatBottom = (behavior = 'auto') => {
        const container = messagesContainerRef.current;
        if (!container) return;
        container.scrollTo({ top: getBottomScrollTop(container), behavior });
    };

    const handleMediaReady = () => {
        // Late image/video decoding should follow the newest message only if
        // the user has explicitly stayed at the bottom of this conversation.
        if (shouldAutoScroll.current && initialScrollDoneRef.current) {
            scrollToChatBottom();
        }
    };

    // Автоскролл
    const handleScroll = () => {
        const el = messagesContainerRef.current;
        if (!el) return;
        const atBottom = isNearChatBottom(el);
        shouldAutoScroll.current = atBottom;
        // Save reading progress while the old conversation is still mounted.
        // Effect cleanups may run after a new chat has already rendered.
        if (initialScrollDoneRef.current) {
            rememberReadingPosition(readingPositionsRef.current, chat?.id,
                atBottom ? null : getVisibleReadingAnchor(el));
            if (positionSaveTimerRef.current) clearTimeout(positionSaveTimerRef.current);
            positionSaveTimerRef.current = setTimeout(() => {
                positionSaveTimerRef.current = null;
                let storage = null;
                try { storage = window.sessionStorage; } catch { /* Browser storage disabled. */ }
                saveReadingPositions(user.uid, readingPositionsRef.current, storage);
            }, 300);
        }
        setShowJumpToLatest(!atBottom);
        if (atBottom) setNewIncomingCount(0);
        if (shouldLoadOlderMessages({
            scrollTop: el.scrollTop,
            initialized: initialScrollDoneRef.current,
            loading: loadingOlderRef.current || messagesLoading,
            hasMore: hasOlderMessages,
            hasCursor: !!oldestCursorRef.current
        })) {
            void loadOlderMessages();
        }
        markVisibleAsReadRef.current?.();
    };

    const jumpToLatest = () => {
        shouldAutoScroll.current = true;
        setShowJumpToLatest(false);
        setNewIncomingCount(0);
        scrollToChatBottom('smooth');
    };
    const jumpToUnread = (behavior = 'smooth') => {
        if (virtualEnabled && firstUnreadMessageId) {
            setVirtualNavigation({ chatId: chat?.id, id: firstUnreadMessageId, align: 'start', requestId: ++virtualNavigationRequestRef.current });
            shouldAutoScroll.current = false;
            return true;
        }
        const container = messagesContainerRef.current;
        const divider = container?.querySelector('[data-unread-divider]');
        if (!container || !divider) return false;
        container.scrollTo({
            top: getMessageScrollTop({
                scrollTop: container.scrollTop,
                containerTop: container.getBoundingClientRect().top,
                messageTop: divider.getBoundingClientRect().top
            }),
            behavior
        });
        shouldAutoScroll.current = false;
        return true;
    };
    useEffect(() => {
        if (messagesLoading || initialScrollDoneRef.current) return;
        const remembered = getRememberedReadingPosition(readingPositionsRef.current, chat?.id);
        if (canRestoreReadingAnchor(remembered, messages)) {
            initialScrollDoneRef.current = true;
            shouldAutoScroll.current = false;
            setShowJumpToLatest(true);
            if (virtualEnabled) {
                setVirtualNavigation({ chatId: chat.id, id: remembered.id, offset: remembered.offset, align: 'start', requestId: ++virtualNavigationRequestRef.current });
            } else {
                requestAnimationFrame(() => {
                    const container = messagesContainerRef.current;
                    const row = Array.from(container?.querySelectorAll('[data-msg-id]') ?? []).find(element => element.dataset.msgId === remembered.id);
                    if (container && row) container.scrollTop += row.getBoundingClientRect().top - container.getBoundingClientRect().top + remembered.offset;
                });
            }
            requestAnimationFrame(() => markVisibleAsReadRef.current?.());
            return;
        }
        const target = getInitialChatScrollTarget(firstUnreadMessageId);
        if (target.type === 'unread' && jumpToUnread('auto')) {
            initialScrollDoneRef.current = true;
            setShowJumpToLatest(true);
            requestAnimationFrame(() => markVisibleAsReadRef.current?.());
            return;
        }
        initialScrollDoneRef.current = true;
        shouldAutoScroll.current = true;
        scrollToChatBottom();
        requestAnimationFrame(() => markVisibleAsReadRef.current?.());
    }, [messagesLoading, firstUnreadMessageId]);
    useEffect(() => {
        if (!initialScrollDoneRef.current) return;
        if (shouldAutoScroll.current && (messagesEndRef.current || virtualEnabled) && !messagesLoading) {
            scrollToChatBottom();
        }
        if (!messagesLoading) requestAnimationFrame(() => markVisibleAsReadRef.current?.());
    }, [messages, messagesLoading]);

    // Онлайн-статус + печатает
    useEffect(() => {
        setOtherStatus({ isOnline: false, lastSeen: null });
        setIsTyping(false);
        if (!chat) return;
        const otherId = chat.participants?.find(id => id !== user.uid);
        const stopWatching = watchChatActivity({
            chatId: chat.id,
            otherId,
            watchPresence: (uid, callback) => presenceService.watchUser(uid, callback),
            watchTyping: (chatId, uid, callback) => typingService.watchTyping(chatId, uid, callback),
            onPresenceChange: setOtherStatus,
            onTypingChange: setIsTyping
        });
        return stopWatching;
    }, [chat?.id, user.uid]);

    // Закрытие меню
    useEffect(() => {
        const close = () => { setContextMenu(null); setShowReactions(null); };
        document.addEventListener('click', close);
        return () => document.removeEventListener('click', close);
    }, []);

    // Отправка
    const handleSend = async (e) => {
        e?.preventDefault();
        const finalText = text;
        if (!finalText.trim() || !chat || sendingRef.current) return;
        const targetChatId = chat.id;
        const sendSubscriptionToken = activeSubscriptionRef.current;
        const isEditing = !!editingMessage;
        sendingRef.current = true;
        setSending(true);
        setSendNotice(isEditing ? 'Сохранение изменений…' : 'Добавляется в очередь отправки…');

        try {
            if (!isEditing) {
                // All text messages use a durable ID, even while online. If a
                // Firestore acknowledgement is lost, retrying cannot duplicate it.
                await offlineService.addToQueue({ type: 'sendMessage', chatId: targetChatId, text: finalText, user: { uid: user.uid, displayName: user.displayName } });
            } else if (isEditing) {
                if (!navigator.onLine) throw new Error('Редактирование требует подключения к интернету');
                await messageService.editMessage(targetChatId, editingMessage.id, finalText);
            }
            if (!isEditing && drafts.clearIfCurrent(targetChatId, draft)) onDraftChange();
            if (activeSubscriptionRef.current === sendSubscriptionToken) {
                if (isEditing) setEditingMessage(current => current === editingMessage ? null : current);
                // The queue panel already exposes pending/failed status. A
                // persistent submit notice would outlive the Firestore acknowledgement.
                setSendNotice(isEditing ? 'Изменения сохранены' : '');
            }
        } catch (error) {
            if (activeSubscriptionRef.current === sendSubscriptionToken) setSendNotice(error.message || 'Ошибка отправки — сообщение осталось в поле ввода');
        } finally {
            if (activeSubscriptionRef.current === sendSubscriptionToken) {
                sendingRef.current = false;
                setSending(false);
            }
        }
    };

    const queuedForChat = pendingActions.filter(action => action.type === 'sendMessage' && action.chatId === chat?.id && action.user?.uid === user.uid);
    const failedForChat = queuedForChat.filter(action => action.status === 'failed').length;

    const handleTyping = () => { if (chat && user) typingService.startTyping(chat.id, user.uid); };

    const sendAttachmentFile = async (file, expectedSubscription = activeSubscriptionRef.current) => {
        const targetChatId = chat?.id;
        if (!targetChatId || activeSubscriptionRef.current !== expectedSubscription) return false;
        const maximum = STORAGE_UPLOADS_ENABLED ? MAX_STORAGE_FILE_BYTES : MAX_LEGACY_ATTACHMENT_BYTES;
        if (file.size > maximum) throw Object.assign(new Error(`Файл слишком большой (максимум ${STORAGE_UPLOADS_ENABLED ? '25 МБ' : '350 КБ'})`), { code: 'invalid-argument' });
        const type = file.type.startsWith('image/') ? 'image' :
            file.type.startsWith('video/') ? 'video' :
            file.type.startsWith('audio/') ? 'audio' : 'file';
        if (STORAGE_UPLOADS_ENABLED) {
            return sendStoredAttachment(targetChatId, user, file, type, () => activeSubscriptionRef.current === expectedSubscription);
        }
        // The Firestore fallback must apply the same active-content blocklist
        // as Storage uploads; otherwise HTML/SVG can bypass Storage Rules.
        validateLegacyMediaFile(file);
        const dataUrl = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(Object.assign(new Error('Не удалось прочитать файл'), { code: 'attachment/read-failed' }));
            reader.readAsDataURL(file);
        });
        // Reading a large file may finish after the user leaves this conversation.
        if (activeSubscriptionRef.current !== expectedSubscription) return false;
        await chatService.sendMessage(targetChatId, '', user, {
            type, fileData: dataUrl, fileName: file.name, fileSize: file.size
        });
        return true;
    };

    // Picker, drag & drop and retry share one sequential path. Keep failed and
    // unprocessed File objects in memory while the user stays in this chat.
    const sendAttachmentBatch = async (files, expectedSubscription = activeSubscriptionRef.current) => {
        if (!files.length || !chat || attachmentSendingRef.current || activeSubscriptionRef.current !== expectedSubscription) return;
        attachmentSendingRef.current = true;
        setUploadingAttachments(true);
        setFailedAttachment(null);
        let sentCount = 0;
        try {
            for (const [index, file] of files.entries()) {
                if (activeSubscriptionRef.current !== expectedSubscription) return;
                setSendNotice(`Загрузка файла ${index + 1} из ${files.length}: ${file.name}`);
                try {
                    if (!await sendAttachmentFile(file, expectedSubscription)) return;
                    sentCount++;
                } catch (error) {
                    if (activeSubscriptionRef.current !== expectedSubscription) return;
                    const retryable = mayRetryAttachment(error);
                    if (retryable) setFailedAttachment({ files: files.slice(index), subscription: expectedSubscription });
                    setSendNotice(attachmentRetryNotice(file.name, error, sentCount, files.length));
                    return;
                }
            }
            if (activeSubscriptionRef.current === expectedSubscription) setSendNotice(`Отправлено файлов: ${sentCount}`);
        } finally {
            attachmentSendingRef.current = false;
            if (activeSubscriptionRef.current === expectedSubscription) setUploadingAttachments(false);
        }
    };

    const handleFileSend = (event) => {
        const files = Array.from(event.target.files || []);
        event.target.value = '';
        void sendAttachmentBatch(files);
    };
    const retryFailedAttachments = () => {
        if (!failedAttachment || !isOnline) return;
        void sendAttachmentBatch(failedAttachment.files, failedAttachment.subscription);
    };
    const handleDragOver = (event) => { event.preventDefault(); setIsDragOver(true); };
    const handleDragLeave = (event) => { event.preventDefault(); setIsDragOver(false); };
    const handleDrop = (event) => {
        event.preventDefault();
        setIsDragOver(false);
        void sendAttachmentBatch(Array.from(event.dataTransfer.files));
    };

    // Контекстное меню
    const handleContextMenu = (e, messageId, isOwn, msgText) => {
        e.preventDefault();
        contextMenuTriggerRef.current = e.currentTarget;
        setContextMenu({ x: Math.min(e.clientX, window.innerWidth - 190), y: Math.min(e.clientY, window.innerHeight - 260), messageId, text: msgText, isOwn });
    };
    const restoreContextMenuFocus = (target = 'trigger') => {
        requestAnimationFrame(() => {
            if (target === 'composer') {
                document.querySelector('.vortex-composer-input')?.focus();
                return;
            }
            const trigger = contextMenuTriggerRef.current;
            if (trigger?.isConnected) trigger.focus();
            else document.querySelector('.vortex-composer-input')?.focus();
        });
    };
    const closeContextMenu = () => {
        setContextMenu(null);
        restoreContextMenuFocus();
    };
    const handleCopy = (text) => {
        void navigator.clipboard.writeText(text);
        setContextMenu(null);
        restoreContextMenuFocus();
    };
    const handleEdit = (messageId, oldText) => {
        setEditingMessage({ chatId: chat.id, id: messageId, text: oldText });
        setContextMenu(null);
        restoreContextMenuFocus('composer');
    };
    const handleDelete = async (messageId) => {
        if (!confirm('Удалить сообщение?')) return;
        await messageService.deleteMessage(chat.id, messageId);
        setContextMenu(null);
        restoreContextMenuFocus();
    };
    const handlePin = async (messageId, messageText) => {
        const msg = messages.find(m => m.id === messageId);
        if (!msg) return;
        await chatService.pinMessage(chat.id, messageId, messageText, msg.senderName || '');
        setContextMenu(null);
        restoreContextMenuFocus();
    };
    const handleReply = (messageId) => {
        const msg = messages.find(m => m.id === messageId);
        if (msg) {
            setEditingMessage(null);
            const mention = `@${msg.senderName || 'пользователь'} `;
            const currentDraft = draft?.text ?? '';
            if (!currentDraft.startsWith(mention) && drafts.set(chat.id, mention + currentDraft)) onDraftChange();
        }
        setContextMenu(null);
        restoreContextMenuFocus('composer');
    };
    const cancelEdit = () => setEditingMessage(null);

    // Реакции
    const handleDoubleClick = (data) => setShowReactions(data);
    const handleReaction = async (messageId, emoji) => { await reactionService.toggleReaction(chat.id, messageId, user.uid, emoji); setShowReactions(null); };
    const handleReactionClick = async (messageId, emoji) => { await reactionService.toggleReaction(chat.id, messageId, user.uid, emoji); };

    // Голосовые
    const startVoiceRecording = async () => {
        if (voiceStartingRef.current || isRecording || !chat) return;
        const subscription = activeSubscriptionRef.current;
        const attempt = ++voiceAttemptRef.current;
        voiceStartingRef.current = true;
        setVoiceStarting(true);
        const result = await voiceService.startRecording();
        if (activeSubscriptionRef.current !== subscription || voiceAttemptRef.current !== attempt) return;
        voiceStartingRef.current = false;
        setVoiceStarting(false);
        if (result === true) { setIsRecording(true); setMicDenied(false); }
        else if (result?.error === 'denied') setMicDenied(true);
        else if (result?.error && result.error !== 'cancelled') alert(result.message);
    };
    const retryMicAccess = () => { setMicDenied(false); startVoiceRecording(); };
    const cancelVoiceRecording = () => {
        voiceAttemptRef.current += 1;
        voiceService.cancelRecording();
        voiceStartingRef.current = false;
        setVoiceStarting(false);
        setIsRecording(false);
        setRecordSeconds(0);
    };
    const stopVoiceRecording = async () => {
        if (!isRecording) return;
        const subscription = activeSubscriptionRef.current;
        const targetChatId = chat?.id;
        setIsRecording(false);
        setRecordSeconds(0);
        try {
            const base64 = await voiceService.stopRecording();
            if (base64 && targetChatId && activeSubscriptionRef.current === subscription) {
                const size = dataUrlByteLength(base64);
                if (size > MAX_LEGACY_ATTACHMENT_BYTES) {
                    throw new Error('Голосовое слишком длинное для текущего режима хранения. Запишите сообщение покороче.');
                }
                await chatService.sendMessage(targetChatId, '', user, {
                    type: 'voice',
                    fileData: base64,
                    fileName: base64.startsWith('data:audio/mp4;') ? 'voice.m4a' : 'voice.webm',
                    fileSize: size
                });
            }
        } catch (e) {
            console.error(e);
            if (activeSubscriptionRef.current === subscription) setSendNotice(e.message || 'Не удалось отправить голосовое сообщение');
        }
    };

    // Опрос
    const handlePollSend = async (pollData) => {
        await chatService.sendMessage(chat.id, '', user, { type: 'poll', ...pollData });
        setShowPollCreator(false);
    };

    // Выделение
    const toggleSelection = (messageId) => {
        if (!selectionMode) return;
        setSelectedMessages(prev => prev.includes(messageId) ? prev.filter(id => id !== messageId) : [...prev, messageId]);
    };
    const cancelLongPress = () => {
        if (longPressRef.current?.timer) clearTimeout(longPressRef.current.timer);
        longPressRef.current = null;
    };
    const startLongPress = (event, messageId) => {
        cancelLongPress();
        if (event.touches.length !== 1) return;
        const touch = event.touches[0];
        const gesture = { messageId, startX: touch.clientX, startY: touch.clientY, identifier: touch.identifier };
        gesture.timer = setTimeout(() => {
            if (longPressRef.current !== gesture) return;
            longPressRef.current = null;
            suppressClickRef.current = { messageId, expiresAt: Date.now() + 900 };
            setSelectionMode(true);
            setSelectedMessages([messageId]);
        }, 500);
        longPressRef.current = gesture;
    };
    const moveLongPress = (event) => {
        const gesture = longPressRef.current;
        if (!gesture) return;
        const touch = Array.from(event.touches).find(item => item.identifier === gesture.identifier);
        if (!touch || event.touches.length !== 1 || shouldCancelLongPress(gesture.startX, gesture.startY, touch.clientX, touch.clientY)) {
            cancelLongPress();
        }
    };
    const handleMessageSelectionClick = (messageId) => {
        if (shouldSuppressMessageClick(messageId, suppressClickRef.current, Date.now())) {
            suppressClickRef.current = null;
            return;
        }
        suppressClickRef.current = null;
        toggleSelection(messageId);
    };
    const cancelSelection = () => { setSelectionMode(false); setSelectedMessages([]); };
    const deleteSelected = async () => {
        if (!confirm(`Удалить ${selectedMessages.length} сообщений?`)) return;
        for (const id of selectedMessages) await messageService.deleteMessage(chat.id, id);
        cancelSelection();
    };

    // Экспорт
    const handleExport = () => exportService.exportChat(messages, getOtherParticipant().name);

    // Закрепление
    const pinnedMessages = chat?.pinnedMessages || [];
    const pinnedMessageIds = useMemo(() => new Set(chat?.pinnedMessages?.map(message => message.id) || []), [chat?.pinnedMessages]);
    const selectedMessageIds = useMemo(() => new Set(selectedMessages), [selectedMessages]);
    const focusPinnedMessage = (messageId) => {
        if (virtualEnabled && messages.some(message => message.id === messageId)) {
            shouldAutoScroll.current = false;
            setVirtualNavigation({ chatId: chat?.id, id: messageId, align: 'center', requestId: ++virtualNavigationRequestRef.current });
            return true;
        }
        const container = messagesContainerRef.current;
        if (!container) return false;
        // Match IDs as plain values; never interpolate them into a CSS selector.
        const element = Array.from(container.querySelectorAll('[data-msg-id]'))
            .find(item => item.dataset.msgId === messageId);
        if (!element) return false;

        const containerBounds = container.getBoundingClientRect();
        const messageBounds = element.getBoundingClientRect();
        shouldAutoScroll.current = false;
        container.scrollTo({
            top: getCenteredMessageScrollTop({
                scrollTop: container.scrollTop,
                scrollHeight: container.scrollHeight,
                clientHeight: container.clientHeight,
                containerTop: containerBounds.top,
                messageTop: messageBounds.top,
                messageHeight: messageBounds.height
            }),
            behavior: 'smooth'
        });

        if (pinnedHighlightRef.current) {
            clearTimeout(pinnedHighlightRef.current.timer);
            pinnedHighlightRef.current.element.style.outline = pinnedHighlightRef.current.previousOutline;
        }
        const previousOutline = element.style.outline;
        element.style.outline = '2px solid rgba(124, 58, 237, 0.65)';
        const highlight = { element, previousOutline, timer: null };
        highlight.timer = setTimeout(() => {
            if (pinnedHighlightRef.current !== highlight) return;
            element.style.outline = previousOutline;
            pinnedHighlightRef.current = null;
        }, 2000);
        pinnedHighlightRef.current = highlight;
        return true;
    };

    const handleScrollToPinned = async (messageId) => {
        pinnedTargetRef.current = messageId;
        setPinnedNavigationNotice('');
        if (focusPinnedMessage(messageId)) return;
        if (!chat || loadingOlderRef.current || !oldestCursorRef.current || !hasOlderMessages) {
            setPinnedNavigationNotice('Закреплённое сообщение пока не загружено. Откройте более раннюю историю.');
            return;
        }
        const expectedSubscription = activeSubscriptionRef.current;
        const currentChatId = chat.id;
        const container = messagesContainerRef.current;
        const previousHeight = container?.scrollHeight || 0;
        loadingOlderRef.current = true;
        shouldAutoScroll.current = false;
        setOlderMessagesLoading(true);
        setPinnedNavigationNotice('Ищем закреплённое сообщение в истории…');
        try {
            const result = await findPinnedInHistory({
                messageId,
                cursor: oldestCursorRef.current,
                fetchPage: cursor => messageService.fetchOlderMessages(currentChatId, cursor),
                isActive: () => activeSubscriptionRef.current === expectedSubscription,
                maxPages: 5
            });
            if (result.cancelled || activeSubscriptionRef.current !== expectedSubscription) return;
            oldestCursorRef.current = result.cursor;
            olderMessagesRef.current = mergeMessagePages(result.messages, olderMessagesRef.current);
            setHasOlderMessages(result.hasMore);
            setMessages(mergeMessagePages(olderMessagesRef.current, latestMessagesRef.current));
            if (result.found) {
                setPinnedNavigationNotice('');
                requestAnimationFrame(() => {
                    if (activeSubscriptionRef.current === expectedSubscription) focusPinnedMessage(messageId);
                });
            } else {
                setPinnedNavigationNotice(result.hasMore
                    ? 'Закреплённое сообщение находится ещё глубже в истории.'
                    : 'Закреплённое сообщение не найдено в истории.');
                requestAnimationFrame(() => {
                    if (!virtualEnabled && container && activeSubscriptionRef.current === expectedSubscription) {
                        container.scrollTop += container.scrollHeight - previousHeight;
                    }
                });
            }
        } catch (error) {
            if (activeSubscriptionRef.current === expectedSubscription) {
                setPinnedNavigationNotice(error.message || 'Не удалось загрузить историю для закреплённого сообщения.');
            }
        } finally {
            if (activeSubscriptionRef.current === expectedSubscription) {
                loadingOlderRef.current = false;
                setOlderMessagesLoading(false);
            }
        }
    };

    const getOtherParticipant = () => {
        if (!chat) return { name: 'Чат' };
        if (chat.type === 'group') return { name: chat.name || 'Группа' };
        const idx = chat.participants?.findIndex(uid => uid !== user.uid);
        return { name: chat.participantNames?.[idx] || chat.participantEmails?.[idx]?.split('@')[0] || 'Чат' };
    };

    const getAvatarColor = (name) => {
        const colors = ['linear-gradient(135deg, #7C3AED, #6366F1)','linear-gradient(135deg, #06D6A0, #10B981)','linear-gradient(135deg, #F59E0B, #EF4444)','linear-gradient(135deg, #3B82F6, #2563EB)','linear-gradient(135deg, #EC4899, #DB2777)'];
        let hash = 0; for (let i = 0; i < (name||'').length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
        return colors[Math.abs(hash) % colors.length];
    };

    const grouped = useMemo(() => groupChatMessages(messages), [messages]);
    const virtualRows = useMemo(() => buildVirtualChatRows(grouped, firstUnreadMessageId), [grouped, firstUnreadMessageId]);
    const renderChatRow = item => {
        if (item.type === 'date') return <div style={s.dateDivider}><span style={s.dateText}>{item.date}</span></div>;
        const msg = item.data;
        return (
            <div>
                {(item.unreadDivider || msg.id === firstUnreadMessageId) && <div data-unread-divider style={s.unreadDivider} role="separator" aria-label="Начало непрочитанных сообщений">Непрочитанные сообщения</div>}
                <div class="vortex-message" data-msg-id={msg.id}
                     onClick={() => handleMessageSelectionClick(msg.id)}
                     onTouchStart={event => startLongPress(event, msg.id)}
                     onTouchMove={moveLongPress} onTouchEnd={cancelLongPress} onTouchCancel={cancelLongPress}
                     style={{ background: selectedMessageIds.has(msg.id) ? 'rgba(124,58,237,0.15)' : 'transparent', borderRadius: '8px', cursor: selectionMode ? 'pointer' : 'default' }}>
                    <MessageBubble msg={msg} own={msg.senderId === user.uid} other={other} avatarColor={avatarColor} participants={chat.participants}
                        isMobile={isMobile} isPinned={pinnedMessageIds.has(msg.id)}
                        onContextMenu={handleContextMenu} onDoubleClick={handleDoubleClick}
                        onImageClick={setPreviewImage} onReactionClick={handleReactionClick}
                        onPlayAudio={setNowPlaying} onReply={handleReply} onMediaReady={handleMediaReady} />
                </div>
            </div>
        );
    };
    const wallpaper = wallpaperService.getWallpaper(chat?.id);

    if (!chat) {
        return (
            <div class="vortex-conversation-empty" style={s.emptyContainer}>
                <div style={s.emptyContent}>
                    <div class="vortex-empty-mark" style={s.emptyLogo}><BrandMark size={96} /></div>
                    <h2 style={s.emptyTitle}>Ваши разговоры</h2>
                    <p style={s.emptyText}>Откройте переписку слева или начните новый диалог.</p>
                </div>
            </div>
        );
    }

    const other = getOtherParticipant();
    const avatarColor = getAvatarColor(other.name);

    return (
        <div style={{ ...s.container, minWidth: 0, width: '100%', boxSizing: 'border-box', opacity: isDragOver ? 0.8 : 1 }} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}>
            {!isOnline && (
                <div class="vortex-offline-banner" style={s.offlineBar}>
                    <Icon name="info" size={17} />
                    <span>Нет соединения. Текстовые сообщения сохраняются в очереди; вложения отправляйте после подключения.</span>
                </div>
            )}
            {queuedForChat.length > 0 && (
                <div class="vortex-queue-banner" style={{ ...s.queueBar, flexDirection: 'column', alignItems: 'stretch' }} role="status" aria-label="Сообщения в очереди">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                        <span>{failedForChat ? `⚠️ Не отправлено: ${failedForChat}` : !isOnline ? '⏳ Ожидает подключения' : '⏳ Очередь отправки'} · {queuedForChat.length}</span>
                        {isOnline && <button type="button" style={s.retryBtn} disabled={queuedForChat.some(action => action.status === 'sending')} onClick={() => offlineService.processQueue()}>
                            Повторить
                        </button>}
                    </div>
                    <div style={{ display: 'grid', gap: 5 }}>
                        {queuedForChat.slice(0, 3).map(action => {
                            const presentation = queuedMessagePresentation(action, isOnline);
                            return <div key={action.id} style={{ display: 'flex', gap: 9, alignItems: 'center', minWidth: 0, fontSize: '0.74rem' }}>
                                <span aria-label={presentation.label} title={presentation.label} style={{ color: presentation.kind === 'failed' ? 'var(--vortex-danger)' : 'var(--text-secondary)', flexShrink: 0 }}>{presentation.symbol} {presentation.label}</span>
                                <span title={action.text} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0, opacity: .8 }}>{action.text}</span>
                            </div>;
                        })}
                        {queuedForChat.length > 3 && <span style={{ color: 'var(--text-tertiary)' }}>И ещё {queuedForChat.length - 3} сообщений…</span>}
                    </div>
                    <div role="note" style={s.queueStorageWarning}>
                        <span aria-hidden="true">ⓘ</span>
                        <span>Если закроете вкладку, откройте Vortex в том же браузере и аккаунте. Не очищайте данные сайта до отправки.</span>
                    </div>
                </div>
            )}

            <ChatHeader
                chat={chat} user={user} other={other} avatarColor={avatarColor}
                otherStatus={otherStatus} isTyping={isTyping} isMobile={isMobile}
                onShowInfo={() => setShowInfo(true)}
                onBack={onBack} onShowGallery={() => setShowGallery(true)}
                onShowTheme={() => setShowTheme(true)} onShowStatus={() => setShowStatus(true)}
                onShowMembers={() => setShowMembers(true)}
                onExport={handleExport}
            />

            {showMembers && chat.type === 'group' && <GroupMembersPanel chat={chat} user={user}
                onClose={() => setShowMembers(false)} onLeave={onBack} />}

            <PinnedMessage messages={pinnedMessages} onUnpin={(id) => id === null ? setShowAllPinned(true) : chatService.unpinMessage(chat.id, id)} onScrollTo={handleScrollToPinned} />
            {pinnedNavigationNotice && <div role="status" style={{ padding: '6px 14px', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                {pinnedNavigationNotice}
                {pinnedNavigationNotice.includes('ещё глубже') && <button type="button" onClick={() => handleScrollToPinned(pinnedTargetRef.current)} style={{ marginLeft: '8px' }}>Искать дальше</button>}
                <button type="button" onClick={() => setPinnedNavigationNotice('')} style={{ marginLeft: '8px' }} aria-label="Скрыть уведомление">×</button>
            </div>}

            {messageLoadError && <div role="alert" style={{ padding: '12px 16px', color: 'var(--text-primary)', background: 'var(--bg-secondary)', display: 'flex', gap: '12px', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}>
                Не удалось загрузить сообщения. Проверьте подключение и попробуйте снова.
                <button type="button" onClick={() => setSubscriptionRetry(count => count + 1)} style={{ padding: '7px 12px', borderRadius: '9px', cursor: 'pointer' }}>Повторить</button>
            </div>}
            {virtualEnabled && !messagesLoading && !messageLoadError && messages.length > 0 ? <>
                {hasOlderMessages && <button type="button" disabled={olderMessagesLoading} onClick={loadOlderMessages} style={{ display: 'block', margin: '5px auto', padding: '7px 14px', borderRadius: '12px', cursor: 'pointer' }}>
                    {olderMessagesLoading ? 'Загружаем историю…' : '↑ Загрузить ранние сообщения'}
                </button>}
                <VirtualMessageList key={chat.id} className={`vortex-chat-feed${wallpaper ? '' : ' vortex-chat-feed-default'}`} style={{ ...s.messagesContainer, background: wallpaper || 'var(--bg-primary)' }}
                    externalContainerRef={messagesContainerRef} messages={virtualRows} renderMessage={renderChatRow}
                    navigationTarget={virtualNavigation?.chatId === chat.id ? virtualNavigation : null} onScrollChange={handleScroll}
                    onVisibleRowsChange={() => markVisibleAsReadRef.current?.()}
                    onMissingTarget={() => { if (!loadingOlderRef.current && hasOlderMessages) void loadOlderMessages(); }} />
                </> : <div class={`vortex-chat-feed${wallpaper ? '' : ' vortex-chat-feed-default'}`} style={{ ...s.messagesContainer, background: wallpaper || 'var(--bg-primary)' }} ref={messagesContainerRef} onScroll={handleScroll}>
                {!messagesLoading && hasOlderMessages && <button type="button" disabled={olderMessagesLoading} onClick={loadOlderMessages} style={{ display:'block', margin:'12px auto', padding:'9px 16px', borderRadius:'12px', cursor:'pointer' }}>
                    {olderMessagesLoading ? 'Загружаем историю…' : '↑ Загрузить ранние сообщения'}
                </button>}
                {messagesLoading ? <div style={s.loading}>Загрузка...</div> :
                 messageLoadError ? null : grouped.length === 0 ? <div style={s.emptyChat}><div style={{ fontSize:'3rem' }}>💬</div><p>Нет сообщений</p></div> :
                 grouped.map((item, i) => {
                    if (item.type === 'date') return <div key={`d${i}`} style={s.dateDivider}><span style={s.dateText}>{item.date}</span></div>;
                    const msg = item.data;
                    return (
                        <div key={msg.id}>
                        {msg.id === firstUnreadMessageId && <div data-unread-divider style={s.unreadDivider} role="separator" aria-label="Начало непрочитанных сообщений">Непрочитанные сообщения</div>}
                        <div class="vortex-message" data-msg-id={msg.id}
                             onClick={() => handleMessageSelectionClick(msg.id)}
                             onTouchStart={(event) => startLongPress(event, msg.id)}
                             onTouchMove={moveLongPress}
                             onTouchEnd={cancelLongPress}
                             onTouchCancel={cancelLongPress}
                             style={{ background: selectedMessageIds.has(msg.id) ? 'rgba(124,58,237,0.15)' : 'transparent', borderRadius: '8px', cursor: selectionMode ? 'pointer' : 'default' }}>
                            <MessageBubble msg={msg} own={msg.senderId === user.uid} other={other} avatarColor={avatarColor} participants={chat.participants}
                                isMobile={isMobile} isPinned={pinnedMessageIds.has(msg.id)}
                                onContextMenu={handleContextMenu} onDoubleClick={handleDoubleClick}
                                onImageClick={setPreviewImage} onReactionClick={handleReactionClick}
                                onPlayAudio={setNowPlaying} onReply={handleReply} onMediaReady={handleMediaReady} />
                        </div>
                        </div>
                    );
                 })}
                <div ref={messagesEndRef} />
            </div>}

            {showJumpToLatest && !messagesLoading && (
                <button type="button" onClick={jumpToLatest} style={s.jumpToLatest} aria-label="Перейти к последним сообщениям">
                    ↓ К последним{newIncomingCount ? ` · Новых: ${newIncomingCount}` : ''}
                </button>
            )}

            {firstUnreadMessageId && !messagesLoading && (
                <button type="button" onClick={() => jumpToUnread()} style={s.jumpToUnread} aria-label="Перейти к первым непрочитанным сообщениям">
                    ↑ К непрочитанным
                </button>
            )}

            {selectionMode && selectedMessages.length > 0 && (
                <div style={s.selectionBar}>
                    <span>Выбрано: {selectedMessages.length}</span>
                    <button onClick={deleteSelected} style={s.selectionBtn}>🗑️ Удалить</button>
                    <button onClick={cancelSelection} style={s.selectionBtn}>✕ Отмена</button>
                </div>
            )}

            {contextMenu && <ContextMenu x={contextMenu.x} y={contextMenu.y} messageId={contextMenu.messageId} text={contextMenu.text} isOwn={contextMenu.isOwn} isPinned={pinnedMessageIds.has(contextMenu.messageId)} onCopy={handleCopy} onEdit={contextMenu.isOwn ? handleEdit : null} onPin={handlePin} onDelete={contextMenu.isOwn ? handleDelete : null} onReply={handleReply} onClose={closeContextMenu} />}
            {showReactions && <ReactionPicker x={Math.min(showReactions.x, window.innerWidth - 200)} y={showReactions.y} onReaction={(emoji) => handleReaction(showReactions.messageId, emoji)} onClose={() => setShowReactions(null)} />}
            {micDenied && <div style={s.micOverlay} onClick={() => setMicDenied(false)}><div style={s.micPrompt}><div>🎙️</div><h3>Микрофон запрещён</h3><p>📱 iPhone: Настройки → Safari → Микрофон<br/>📱 Android: Настройки → Приложения → Браузер → Разрешения</p><button onClick={retryMicAccess} style={s.micAllowBtn}>🔄 Попробовать снова</button></div></div>}
            {showGallery && <MediaGallery messages={messages} onClose={() => setShowGallery(false)} />}
            {showAllPinned && <PinnedMessagesDialog messages={pinnedMessages} onClose={() => setShowAllPinned(false)} onSelect={id => { handleScrollToPinned(id); setShowAllPinned(false); }} />}
            {showInfo && <ChatInfoDialog chat={chat} other={other} avatarColor={avatarColor} loadedCount={messages.length} pinnedCount={pinnedMessages.length}
                onClose={() => setShowInfo(false)}
                onGallery={() => { setShowInfo(false); setShowGallery(true); }}
                onPinned={() => { setShowInfo(false); setShowAllPinned(true); }}
                onMembers={() => { setShowInfo(false); setShowMembers(true); }}
                onTheme={() => { setShowInfo(false); setShowTheme(true); }}
                onExport={() => { setShowInfo(false); handleExport(); }} />}
            {showPollCreator && <PollCreator onSend={handlePollSend} onClose={() => setShowPollCreator(false)} />}
            {showTheme && <ThemeCustomizer onClose={() => setShowTheme(false)} />}
            {showStatus && <StatusPicker userId={user.uid} onClose={() => setShowStatus(false)} />}
            {previewImage && <ImageViewer messages={messages} selectedId={previewImage} onClose={() => setPreviewImage(null)} />}
            {nowPlaying && <div style={s.miniPlayer}><span>🎵</span><div>{nowPlaying.name}</div><audio controls src={nowPlaying.src} autoPlay /><button onClick={() => setNowPlaying(null)}>✕</button></div>}

            {sendNotice && <div style={s.sendNotice} role="status">
                <span>{sendNotice}</span>
                {failedAttachment && <button type="button" style={s.retryBtn} onClick={retryFailedAttachments} disabled={!isOnline || uploadingAttachments}>Повторить файлы ({failedAttachment.files.length})</button>}
                <button type="button" style={s.noticeDismiss} aria-label="Скрыть уведомление" onClick={() => { setSendNotice(''); setFailedAttachment(null); }}>×</button>
            </div>}
            <MessageInput isMobile={isMobile} text={text} onTextChange={setText} onSend={handleSend} sending={sending} onTyping={handleTyping} isRecording={isRecording} voiceStarting={voiceStarting} recordSeconds={recordSeconds} onStartVoice={startVoiceRecording} onStopVoice={stopVoiceRecording} onCancelVoice={cancelVoiceRecording} onFileSend={handleFileSend} uploadingAttachments={uploadingAttachments} editingMessage={editingMessage} onCancelEdit={cancelEdit} onShowPoll={() => setShowPollCreator(true)} />
        </div>
    );
}

const s = {
    container: { flex:1, display:'flex', flexDirection:'column', background:'var(--bg-primary)', height:'100%', position:'relative' },
    emptyContainer: { flex:1, display:'flex', alignItems:'center', justifyContent:'center' },
    emptyContent: { textAlign:'center', color:'var(--text-tertiary)' },
    emptyLogo: { fontSize:'5rem' },
    emptyTitle: { fontSize:'1.5rem', fontWeight:700 },
    emptyText: { fontSize:'0.9rem' },
    offlineBar: { background:'var(--vortex-danger)', color:'white', textAlign:'center', padding:'4px', fontSize:'0.75rem' },
    jumpToLatest: { position:'absolute', right:'18px', bottom:'88px', zIndex:12, border:'1px solid var(--border-default)', background:'var(--bg-secondary)', color:'var(--text-primary)', borderRadius:'24px', padding:'9px 14px', cursor:'pointer', boxShadow:'0 3px 14px rgba(0,0,0,0.25)', fontSize:'0.82rem' },
    jumpToUnread: { position:'absolute', left:'18px', bottom:'88px', zIndex:12, border:'1px solid rgba(124,58,237,0.35)', background:'var(--bg-secondary)', color:'var(--vortex-primary-light)', borderRadius:'24px', padding:'9px 14px', cursor:'pointer', boxShadow:'0 3px 14px rgba(0,0,0,0.25)', fontSize:'0.82rem' },
    unreadDivider: { margin:'14px 0', padding:'7px 12px', borderRadius:'12px', color:'var(--vortex-primary-light)', textAlign:'center', fontSize:'0.77rem', fontWeight:600, background:'rgba(124,58,237,0.12)', border:'1px solid rgba(124,58,237,0.22)' },
    queueBar: { display:'flex', justifyContent:'space-between', alignItems:'center', gap:'12px', background:'var(--bg-secondary)', color:'var(--text-primary)', padding:'7px 12px', fontSize:'0.78rem' },
    queueStorageWarning: { display:'flex', alignItems:'flex-start', gap:'7px', padding:'7px 9px', borderRadius:'9px', background:'var(--bg-tertiary)', color:'var(--text-secondary)', fontSize:'0.72rem', lineHeight:1.45 },
    retryBtn: { border:'1px solid var(--border-default)', background:'var(--bg-tertiary)', borderRadius:'8px', padding:'5px 10px', color:'var(--text-primary)', cursor:'pointer' },
    sendNotice: { display:'flex', alignItems:'center', justifyContent:'flex-end', flexWrap:'wrap', gap:'8px', color:'var(--text-secondary)', fontSize:'0.78rem', padding:'8px 14px', background:'var(--bg-secondary)', borderTop:'1px solid var(--border-subtle)' },
    noticeDismiss: { background:'transparent', border:'none', color:'var(--text-tertiary)', fontSize:'1.1rem', cursor:'pointer' },
    messagesContainer: { flex:1, overflowY:'auto', padding:'0.6rem 0.8rem', display:'flex', flexDirection:'column', gap:'2px', backgroundSize:'cover' },
    loading: { textAlign:'center', padding:'2rem', color:'var(--text-tertiary)' },
    emptyChat: { textAlign:'center', padding:'3rem', color:'var(--text-tertiary)' },
    dateDivider: { textAlign:'center', padding:'0.8rem 0' },
    dateText: { background:'rgba(255,255,255,0.06)', color:'var(--text-tertiary)', padding:'3px 14px', borderRadius:'10px', fontSize:'0.7rem', fontWeight:500 },
    micOverlay: { position:'fixed', inset:0, background:'rgba(0,0,0,0.7)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:9999 },
    micPrompt: { background:'var(--bg-secondary)', borderRadius:'20px', padding:'2rem', maxWidth:'380px', textAlign:'center' },
    micAllowBtn: { width:'100%', padding:'0.85rem', background:'var(--gradient-brand)', border:'none', borderRadius:'12px', color:'#fff', fontWeight:600, cursor:'pointer' },
    modalOverlay: { position:'fixed', inset:0, background:'rgba(0,0,0,0.6)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center' },
    modal: { background:'var(--bg-secondary)', borderRadius:'16px', width:'440px', maxWidth:'90vw', maxHeight:'70vh' },
    modalHeader: { padding:'1rem', borderBottom:'1px solid var(--border-subtle)' },
    modalBody: { overflowY:'auto', padding:'0.5rem' },
    pinnedItem: { display:'flex', alignItems:'center', gap:'0.75rem', padding:'0.75rem', cursor:'pointer' },
    pinnedNumber: { width:'28px', height:'28px', borderRadius:'50%', background:'var(--bg-tertiary)', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:600 },
    pinnedSender: { fontWeight:600, fontSize:'0.85rem', color:'var(--vortex-primary-light)' },
    selectionBar: { display:'flex', alignItems:'center', gap:'12px', padding:'0.5rem 1rem', background:'rgba(124,58,237,0.1)', borderBottom:'1px solid var(--border-subtle)', fontSize:'0.85rem' },
    selectionBtn: { padding:'0.4rem 0.8rem', background:'rgba(255,255,255,0.06)', border:'1px solid var(--border-default)', borderRadius:'8px', color:'var(--text-primary)', cursor:'pointer', fontSize:'0.8rem' },
    imageOverlay: { position:'fixed', inset:0, background:'rgba(0,0,0,0.9)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:10000 },
    imagePreview: { maxWidth:'95vw', maxHeight:'95vh', objectFit:'contain', borderRadius:'8px' },
    miniPlayer: { position:'absolute', bottom:'80px', left:'50%', transform:'translateX(-50%)', background:'var(--bg-secondary)', border:'1px solid var(--border-default)', borderRadius:'20px', padding:'0.75rem', display:'flex', alignItems:'center', gap:'12px', zIndex:50 }
};
