export const NAV_GROUPS = [
  { key: 'PLAN_YOUR_VISIT', label: 'Plan Your Visit' },
  { key: 'SERMONS_BLOGS', label: 'Sermons / Blogs' },
  { key: 'CONNECTIONS', label: 'Connections' },
  { key: 'ENGLISH_CLASSES', label: 'English Classes' },
  { key: 'SCHOOL_ECEC', label: 'School (ECEC)' },
  { key: 'OTHER', label: 'More' },
];

export const API_BASE = '/api';

export function getAuthHeaders() {
  const token = localStorage.getItem('sjlc_token');
  return token
    ? { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }
    : { 'Content-Type': 'application/json' };
}

export async function fetchPublicPages() {
  try {
    const res = await fetch(`${API_BASE}/pages/public`);
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
}

export async function fetchPublicPageBySlug(slug) {
  try {
    const res = await fetch(`${API_BASE}/pages/public/${slug}`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}