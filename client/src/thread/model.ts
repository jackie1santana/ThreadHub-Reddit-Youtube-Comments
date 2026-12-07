import { mockData } from '../components/MockData/CommentData';

export const MAX_LENGTH = 500;
export const MAX_DEPTH = 4;
export const STORAGE_KEY = 'threadhub:comments:v1';

export interface ThreadComment {
  id: number;
  parentId: number | null;
  author: string;
  text: string;
  owned: boolean;
  edited?: boolean;
  deleted?: boolean;
}

export const seed: ThreadComment[] = [];
function visit(nodes: typeof mockData.editFeedbackCommentsSection1.commentsData.comments) {
  nodes.forEach((node) => {
    seed.push({
      id: node.id, parentId: node.parentId, author: node.commenterName,
      text: node.comment, owned: false,
    });
    visit(node.replies);
  });
}
visit(mockData.editFeedbackCommentsSection1.commentsData.comments);

export function readComments(): ThreadComment[] {
  try {
    const cached = window.localStorage.getItem(STORAGE_KEY);
    if (!cached) return seed;
    const items: unknown = JSON.parse(cached);
    if (!Array.isArray(items) || items.length > 10000) return seed;
    const ids = new Set<number>();
    for (const item of items) {
      if (!item || !Number.isSafeInteger(item.id) || item.id < 1 || ids.has(item.id)
        || (item.parentId !== null && !ids.has(item.parentId))
        || typeof item.text !== 'string' || typeof item.author !== 'string'
        || typeof item.owned !== 'boolean') return seed;
      ids.add(item.id);
    }
    return items;
  } catch {
    return seed;
  }
}

export function groupByParent(comments: ThreadComment[]) {
  const groups = new Map<number | null, ThreadComment[]>();
  comments.forEach((comment) => {
    const list = groups.get(comment.parentId);
    if (list) list.push(comment);
    else groups.set(comment.parentId, [comment]);
  });
  return groups;
}

export function addComment(comments: ThreadComment[], text: string, parentId: number | null) {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > MAX_LENGTH) return comments;
  let depth = 0;
  let ancestorId = parentId;
  while (ancestorId !== null) {
    const parent = comments.find((comment) => comment.id === ancestorId);
    if (!parent || (depth === 0 && parent.deleted) || depth >= MAX_DEPTH) return comments;
    ancestorId = parent.parentId;
    depth += 1;
  }
  const id = comments.reduce((max, comment) => Math.max(max, comment.id), 0) + 1;
  return [...comments, { id, parentId, author: 'You', text: trimmed, owned: true }];
}

export function updateComment(comments: ThreadComment[], id: number, text: string) {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > MAX_LENGTH) return comments;
  return comments.map((comment) => (
    comment.id === id && comment.owned && !comment.deleted
      ? { ...comment, text: trimmed, edited: true } : comment
  ));
}

export function deleteComment(comments: ThreadComment[], id: number) {
  return comments.flatMap((comment) => {
    if (comment.id !== id || !comment.owned || comment.deleted) return [comment];
    // Keep a placeholder when replies depend on this node so the thread stays intact.
    return comments.some((child) => child.parentId === id)
      ? [{ ...comment, text: '', deleted: true }] : [];
  });
}
