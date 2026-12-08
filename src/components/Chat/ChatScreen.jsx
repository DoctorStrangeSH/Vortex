import { useReducer, useEffect, useRef, useState } from 'preact/hooks';
import { Sidebar } from './Sidebar';
import { ChatWindow } from './ChatWindow';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { createChatDrafts } from '../../services/chatDrafts.js';
import { createChatScreenState, reduceChatScreenState } from '../../services/chatScreenState.js';

export function ChatScreen({ user }) {
    // A new signed-in account must never inherit the previous account's
    // selected conversation, mobile panel, or live subscriptions.
    return <AccountChatScreen key={user.uid} user={user} />;
}

function AccountChatScreen({ user }) {
    const [navigation, dispatch] = useReducer(
        reduceChatScreenState,
        window.innerWidth,
        createChatScreenState
    );
    const { activeChat, isMobile, showChat } = navigation;
    const chatPaneRef = useRef(null);
    const [drafts] = useState(() => {
        let storage = null;
        try { storage = window.sessionStorage; } catch { /* In-memory fallback. */ }
        return createChatDrafts(user.uid, storage);
    });
    const [, setDraftRevision] = useState(0);
    const onDraftChange = () => setDraftRevision(version => version + 1);
    const [focusRequest, setFocusRequest] = useState(null);
    useEffect(() => {
        if (!focusRequest) return;
        if (activeChat?.id === focusRequest.id && (!isMobile || showChat)) {
            chatPaneRef.current?.querySelector('.vortex-composer-input:not([disabled])')?.focus({ preventScroll: true });
        }
        setFocusRequest(null);
    }, [focusRequest, activeChat?.id, isMobile, showChat]);

    // The sidebar updates its own list, but a selected chat must also refresh:
    // newly invited members and admin changes should appear without reopening it.
    useEffect(() => {
        const chatId = activeChat?.id;
        if (!chatId) return undefined;
        const clearIfCurrent = () => dispatch({ type: 'revoke-chat', chatId });
        return onSnapshot(doc(db, 'chats', chatId), snapshot => {
            if (!snapshot.exists() || !snapshot.data().participants?.includes(user.uid)) {
                clearIfCurrent();
                return;
            }
            dispatch({ type: 'update-chat', chat: { id: snapshot.id, ...snapshot.data() } });
        }, error => {
            if (error.code === 'permission-denied' || error.code === 'not-found') clearIfCurrent();
            else console.error('Не удалось обновить чат', error);
        });
    }, [activeChat?.id, user.uid]);

    useEffect(() => {
        const handleResize = () => dispatch({ type: 'resize', viewportWidth: window.innerWidth });
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const handleSelectChat = (chat, { focusComposer = false } = {}) => {
        if (focusComposer) setFocusRequest({ id: chat.id });
        dispatch({ type: 'select-chat', chat });
    };
    const handleBack = () => dispatch({ type: 'back' });

    if (!isMobile) {
        return (
            <div class="vortex-workspace">
                <div class="vortex-workspace-sidebar">
                    <Sidebar user={user} activeChat={activeChat} onSelectChat={handleSelectChat} drafts={drafts} />
                </div>
                <div ref={chatPaneRef} class="vortex-workspace-main">
                    <ChatWindow chat={activeChat} user={user} onBack={handleBack} drafts={drafts} onDraftChange={onDraftChange} isMobile={false} />
                </div>
            </div>
        );
    }

    return (
        <div class="vortex-workspace vortex-workspace-mobile">
            <div style={{ width: '100%', height: '100%', display: showChat ? 'none' : 'flex', position: 'absolute', top: 0, left: 0, zIndex: 10 }}>
                <Sidebar user={user} activeChat={activeChat} onSelectChat={handleSelectChat} drafts={drafts} />
            </div>
            <div ref={chatPaneRef} style={{ width: '100%', height: '100%', display: showChat ? 'flex' : 'none', position: 'absolute', top: 0, left: 0, zIndex: 20 }}>
                <ChatWindow chat={activeChat} user={user} onBack={handleBack} drafts={drafts} onDraftChange={onDraftChange} isMobile={true} />
            </div>
        </div>
    );
}
