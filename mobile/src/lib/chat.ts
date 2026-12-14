import { api } from './api';

export interface Room { id: string; title: string; desc: string; icon: string; last: { name: string; text: string; at: string } | null }
export interface Message {
  id: string; room: string; mine: boolean; name: string; username: string; profession: string;
  avatar: string | null; text: string; photo: string | null; createdAt: string; reported: boolean;
}

export const chatRooms = (token: string | null) => api<{ rooms: Room[]; blocked: boolean }>('chat', { token });
export const chatPage = (token: string | null, room: string, q: { before?: string; after?: string } = {}) => {
  const qs = new URLSearchParams(Object.entries(q).filter(([, v]) => v) as [string, string][]).toString();
  return api<{ messages: Message[]; more: boolean }>(`chat/${room}${qs ? `?${qs}` : ''}`, { token });
};
export const chatSend = (token: string | null, room: string, body: { text?: string; image?: string; privacy?: boolean }) =>
  api<{ message: Message }>(`chat/${room}`, { body, token });
export const chatDelete = (token: string | null, id: string) => api('chat/delete', { body: { id }, token });
export const chatReport = (token: string | null, id: string, reason: string) => api('chat/report', { body: { id, reason }, token });

export function chatError(e?: string): string {
  switch (e) {
    case 'blocked': return 'Your account cannot post in the chat rooms. Email support if you think this is a mistake.';
    case 'busy': return 'You are sending messages too quickly. Please wait a minute.';
    case 'image': return 'This photo could not be read. Try another one.';
    case 'network': return 'Could not connect. Check your internet connection and try again.';
    default: return 'The message was not sent. Please try again.';
  }
}

/** "09:41", "Yesterday", "12 Dec" */
export function when(iso: string, long = false): string {
  const d = new Date(iso);
  const t = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const day = (x: Date) => x.toDateString();
  const today = new Date();
  const y = new Date(Date.now() - 86400000);
  if (day(d) === day(today)) return t;
  if (day(d) === day(y)) return long ? `Yesterday ${t}` : 'Yesterday';
  const date = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  return long ? `${date} ${t}` : date;
}
