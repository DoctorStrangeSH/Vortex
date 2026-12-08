import { h, render } from 'preact';
import { useState } from 'preact/hooks';
import { MessageInput } from '../../src/components/Chat/MessageInput.jsx';

function ComposerFixture() {
    const [text, setText] = useState('');
    const [editingMessage, setEditingMessage] = useState({ id: 'message-1' });
    const [sent, setSent] = useState(0);
    const [lastSent, setLastSent] = useState('');
    const [isMobile, setMobile] = useState(false);
    const [cancelled, setCancelled] = useState(0);
    const [typing, setTyping] = useState(0);
    const onSend = () => {
        setLastSent(text);
        setSent(value => value + 1);
        setText('');
        setEditingMessage(null);
    };
    const onCancelEdit = () => {
        setCancelled(value => value + 1);
        setEditingMessage(null);
    };

    return h('section', { 'data-testid': 'composer-fixture' }, [
        h('output', { 'data-testid': 'sent-count' }, String(sent)),
        h('output', { 'data-testid': 'last-sent' }, lastSent),
        h('button', { type: 'button', 'data-testid': 'mobile-mode', onClick: () => setMobile(true) }, 'Мобильный режим'),
        h('output', { 'data-testid': 'cancel-count' }, String(cancelled)),
        h('output', { 'data-testid': 'typing-count' }, String(typing)),
        h('button', { type: 'button', 'data-testid': 'start-edit', onClick: () => setEditingMessage({ id: 'message-2' }) }, 'Начать редактирование'),
        h(MessageInput, {
            text,
            onTextChange: setText,
            onSend,
            onTyping: () => setTyping(value => value + 1),
            editingMessage,
            onCancelEdit,
            isMobile,
            sending: false
        })
    ]);
}

render(h(ComposerFixture), document.getElementById('app'));
