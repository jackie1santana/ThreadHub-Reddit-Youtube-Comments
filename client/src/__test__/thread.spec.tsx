import React from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import App from '../App';
import { addComment, deleteComment, MAX_DEPTH, MAX_LENGTH, readComments, seed, STORAGE_KEY, updateComment } from '../thread/model';

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);

function post(label: string, button: string, value: string) {
  fireEvent.change(screen.getByRole('textbox', { name: label }), { target: { value } });
  fireEvent.click(screen.getByRole('button', { name: button }));
}

test('posts a root comment, then posts and collapses a nested reply', () => {
  render(<App />);
  expect(screen.getByText('4 comments')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Post comment' })).toBeDisabled();
  post('Join the conversation', 'Post comment', 'New thread');
  const root = screen.getByRole('article', { name: 'Comment by You' });
  fireEvent.click(within(root).getByRole('button', { name: 'Reply' }));
  post('Reply to You', 'Post reply', 'Nested reply');
  expect(root.closest('li')?.querySelector('ol')).toHaveTextContent('Nested reply');
  expect(screen.getByText('6 comments')).toBeInTheDocument();
  fireEvent.click(within(root).getByRole('button', { name: 'Hide 1 reply' }));
  expect(screen.queryByText('Nested reply')).not.toBeInTheDocument();
  fireEvent.click(within(root).getByRole('button', { name: 'Show 1 reply' }));
  expect(screen.getByText('Nested reply')).toBeInTheDocument();
});

test('edits, preserves replies after deleting their parent, and restores the state after reload', () => {
  const view = render(<App />);
  post('Join the conversation', 'Post comment', 'Temporary');
  const root = screen.getByRole('article', { name: 'Comment by You' });
  fireEvent.click(within(root).getByRole('button', { name: 'Edit' }));
  post('Edit comment', 'Save changes', 'Edited comment');
  expect(root).toHaveTextContent('Edited comment');
  fireEvent.click(within(root).getByRole('button', { name: 'Reply' }));
  post('Reply to You', 'Post reply', 'Surviving reply');
  fireEvent.click(within(root).getByRole('button', { name: 'Delete' }));
  fireEvent.click(within(root).getByRole('button', { name: 'Delete comment' }));
  view.unmount();
  render(<App />);
  expect(screen.getByRole('article', { name: 'Deleted comment' })).toBeInTheDocument();
  expect(screen.queryByText('Edited comment')).not.toBeInTheDocument();
  expect(screen.getByText('Surviving reply')).toBeInTheDocument();
  expect(screen.getByText('5 comments')).toBeInTheDocument();
});

test('model blocks blank, oversized, orphan, over-depth, and unowned modifications', () => {
  expect(addComment(seed, '  ', null)).toBe(seed);
  expect(addComment(seed, 'x'.repeat(MAX_LENGTH + 1), null)).toBe(seed);
  expect(addComment(seed, 'orphan', 100)).toBe(seed);
  let comments = addComment(seed, 'start', null);
  for (let count = 0; count < MAX_DEPTH; count += 1) {
    comments = addComment(comments, 'step', comments[comments.length - 1].id);
  }
  expect(addComment(comments, 'too far', comments[comments.length - 1].id)).toBe(comments);
  expect(updateComment(seed, 1, 'not mine')).toEqual(seed);
  expect(deleteComment(seed, 1)).toEqual(seed);
  window.localStorage.setItem(STORAGE_KEY, '[{"id":1,"parentId":1}]');
  expect(readComments()).toBe(seed);
});
