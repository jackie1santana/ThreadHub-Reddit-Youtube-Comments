import React, { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  addComment, deleteComment, groupByParent, MAX_DEPTH, MAX_LENGTH,
  readComments, STORAGE_KEY, ThreadComment, updateComment,
} from './thread/model';
import './thread/styles.css';

interface ComposerProps {
  label: string;
  button: string;
  initial?: string;
  onSubmit: (comment: string) => void;
  onCancel?: () => void;
}

function Composer({ label, button, initial = '', onSubmit, onCancel }: ComposerProps) {
  const [text, setText] = useState(initial);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim() || text.length > MAX_LENGTH) return;
    onSubmit(text);
    setText('');
  };
  return (
    <form className="composer" onSubmit={submit}>
      <label>
        <span>{label}</span>
        <textarea
          autoFocus={Boolean(onCancel)}
          rows={3}
          maxLength={MAX_LENGTH}
          placeholder="Share a thought…"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </label>
      <div className="composer-actions">
        <span className="counter">{text.length}/{MAX_LENGTH}</span>
        {onCancel && <button type="button" className="quiet-button" onClick={onCancel}>Cancel</button>}
        <button type="submit" className="primary-button" disabled={!text.trim()}>{button}</button>
      </div>
    </form>
  );
}

type Active = { id: number; type: 'reply' | 'edit' | 'delete' } | null;

function App() {
  const [comments, setComments] = useState(readComments);
  const [active, setActive] = useState<Active>(null);
  const [collapsed, setCollapsed] = useState<number[]>([]);
  const [status, setStatus] = useState('');
  const [storageAvailable, setStorageAvailable] = useState(true);
  const byParent = useMemo(() => groupByParent(comments), [comments]);
  const liveCount = comments.filter((comment) => !comment.deleted).length;
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(comments));
    } catch {
      setStorageAvailable(false);
    }
  }, [comments]);

  function post(text: string, parentId: number | null) {
    setComments((previous) => addComment(previous, text, parentId));
    if (parentId !== null) setCollapsed((previous) => previous.filter((id) => id !== parentId));
    setStatus(parentId === null ? 'Comment posted.' : 'Reply posted.');
    setActive(null);
  }

  function renderComment(comment: ThreadComment, depth: number, parent?: ThreadComment) {
    const replies = byParent.get(comment.id) || [];
    const hidden = collapsed.includes(comment.id);
    const mode = active?.id === comment.id ? active.type : null;
    const initials = comment.author.split(/\s+/).slice(0, 2).map((word) => word[0]).join('');
    return (
      <li className="comment-node" key={comment.id}>
        <article className="comment-card" aria-label={comment.deleted ? 'Deleted comment' : 'Comment by ' + comment.author}>
          <div className="comment-meta">
            <span className="avatar" aria-hidden="true" data-own={comment.owned}>{comment.deleted ? '–' : initials}</span>
            <div>
              <strong>{comment.deleted ? 'Deleted comment' : comment.author}</strong>
              <span className="metadata">
                {comment.owned && !comment.deleted ? 'Local comment' : (!comment.deleted ? 'Demo comment' : '')}
                {parent && !comment.deleted && (parent.deleted ? ' · Reply' : ' · Reply to ' + parent.author)}
                {comment.edited && !comment.deleted && ' · Edited'}
              </span>
            </div>
          </div>
          {mode === 'edit' ? (
            <Composer
              label="Edit comment"
              initial={comment.text}
              button="Save changes"
              onCancel={() => setActive(null)}
              onSubmit={(text) => {
                setComments((previous) => updateComment(previous, comment.id, text));
                setActive(null);
                setStatus('Comment edited.');
              }}
            />
          ) : (
            <p className="comment-text">{comment.deleted ? 'This comment was removed. Replies are still visible.' : comment.text}</p>
          )}
          <div className="comment-actions">
            {!comment.deleted && depth < MAX_DEPTH && (
              <button type="button" onClick={() => setActive({ id: comment.id, type: 'reply' })}>Reply</button>
            )}
            {comment.owned && !comment.deleted && (
              <>
                <button type="button" onClick={() => setActive({ id: comment.id, type: 'edit' })}>Edit</button>
                <button type="button" onClick={() => setActive({ id: comment.id, type: 'delete' })}>Delete</button>
              </>
            )}
            {replies.length > 0 && (
              <button
                type="button"
                aria-expanded={!hidden}
                aria-controls={'replies-' + comment.id}
                onClick={() => setCollapsed((previous) => hidden
                  ? previous.filter((id) => id !== comment.id) : [...previous, comment.id])}
              >
                {hidden ? 'Show' : 'Hide'} {replies.length} {replies.length === 1 ? 'reply' : 'replies'}
              </button>
            )}
          </div>
          {mode === 'reply' && (
            <Composer
              label={'Reply to ' + comment.author}
              button="Post reply"
              onCancel={() => setActive(null)}
              onSubmit={(text) => post(text, comment.id)}
            />
          )}
          {mode === 'delete' && (
            <div className="delete-prompt">
              <p>Delete this comment? Any replies will stay.</p>
              <button type="button" className="danger-button" onClick={() => {
                setComments((previous) => deleteComment(previous, comment.id));
                setActive(null);
                setStatus('Comment deleted.');
              }}>Delete comment</button>
              <button type="button" className="quiet-button" onClick={() => setActive(null)}>Cancel</button>
            </div>
          )}
        </article>
        {replies.length > 0 && (
          <ol id={'replies-' + comment.id} className="thread-replies" hidden={hidden}>
            {!hidden && replies.map((reply) => renderComment(reply, depth + 1, comment))}
          </ol>
        )}
      </li>
    );
  }

  return (
    <main className="threadhub">
      <header className="hero">
        <div className="hero-top">
          <span className="brand"><span aria-hidden="true"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 4v9a2 2 0 0 0 2 2h10m-4-4 4 4-4 4" /></svg></span> ThreadHub</span>
          <span className="pill">Interactive demo</span>
        </div>
        <p className="eyebrow">THE SCREENING ROOM</p>
        <h1>Film talk, one reply at a time.</h1>
        <p className="hero-summary">Try a Reddit-style conversation. Post a thought, reply directly to someone, or collapse a branch to see how the thread fits together.</p>
      </header>
      <section className="thread-panel" aria-labelledby="thread-heading">
        <div className="thread-heading">
          <div><p className="eyebrow">DEMO THREAD</p><h2 id="thread-heading">Movie night</h2></div>
          <span className="pill count-pill">{liveCount} {liveCount === 1 ? 'comment' : 'comments'}</span>
        </div>
        <p className="storage-note">{storageAvailable ? 'Posts are saved in this browser only.' : 'Browser storage is unavailable. Posts will reset when you reload.'}</p>
        <Composer label="Join the conversation" button="Post comment" onSubmit={(text) => post(text, null)} />
        <p className="screen-reader" role="status">{status}</p>
        <ol className="thread-list" aria-label="Discussion comments">
          {(byParent.get(null) || []).map((comment) => renderComment(comment, 0))}
        </ol>
      </section>
      <footer>Built with React &amp; TypeScript · Nested replies demo</footer>
    </main>
  );
}

export default App;
