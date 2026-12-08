import test from 'node:test';
import assert from 'node:assert/strict';
import { createChatDrafts } from '../src/services/chatDrafts.js';

function memoryStorage() {
    const data = new Map();
    return {
        getItem: key => data.get(key),
        setItem: (key, value) => data.set(key, value),
        removeItem: key => data.delete(key)
    };
}

test('drafts restore by account and conversation without crossing either boundary', () => {
    const storage = memoryStorage();
    const alice = createChatDrafts('alice', storage);
    alice.set('chat-a', 'Привет\nНовая строка');
    alice.set('chat-b', 'Другой чат');
    const restored = createChatDrafts('alice', storage);
    assert.equal(restored.get('chat-a').text, 'Привет\nНовая строка');
    assert.equal(restored.get('chat-b').text, 'Другой чат');
    assert.equal(createChatDrafts('bob', storage).get('chat-a').text, '');
    assert.equal(alice.get(null), null);
});

test('a successful send clears only the submitted revision', () => {
    const storage = memoryStorage();
    const drafts = createChatDrafts('alice', storage);
    drafts.set('chat', 'Уже отправляю');
    const submitted = drafts.get('chat');
    drafts.set('chat', 'Новый текст');
    drafts.set('chat', 'Уже отправляю');
    assert.equal(drafts.clearIfCurrent('chat', submitted), false);
    assert.equal(drafts.clearIfCurrent('chat', drafts.get('chat')), true);
    assert.equal(createChatDrafts('alice', storage).get('chat').text, '');
});

test('unavailable storage falls back to in-memory drafts without losing typed text', () => {
    const fail = () => { throw new Error('disabled'); };
    const drafts = createChatDrafts('alice', { getItem: fail, setItem: fail, removeItem: fail });
    assert.equal(drafts.set('chat', 'На потом'), true);
    assert.equal(drafts.get('chat').text, 'На потом');
    assert.equal(drafts.clearIfCurrent('chat', drafts.get('chat')), true);
});
