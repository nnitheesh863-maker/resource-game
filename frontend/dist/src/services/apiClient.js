const DEFAULT_API_BASE =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) || '';

/**
 * Resilient REST client for backend sync; never crashes gameplay when backend is offline.
 */
export class ApiClient {
  constructor(baseUrl = DEFAULT_API_BASE) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  async _request(path, options = {}) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(`${this.baseUrl}${path}`, {
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {})
        },
        signal: controller.signal,
        ...options
      });
      clearTimeout(timer);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }

  health() {
    return this._request('/api/health');
  }

  getProgress(playerId) {
    return this._request(`/api/progress?playerId=${encodeURIComponent(playerId)}`);
  }

  saveProgress(payload) {
    return this._request('/api/progress', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  startSession(payload) {
    return this._request('/api/sessions', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  completeSession(sessionId, payload) {
    return this._request(`/api/sessions/${encodeURIComponent(sessionId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
  }

  unlockAchievement(payload) {
    return this._request('/api/achievements/unlock', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  getLeaderboard() {
    return this._request('/api/leaderboard');
  }
}
