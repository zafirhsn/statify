const BACKEND_URL = import.meta.env.VUE_APP_BACKEND_URL;

// Small fetch wrapper that keeps the response shape the app used with
// vue-resource: resolves to { status, body } and rejects with the same shape
// for non-2xx responses, so callers can keep checking e.status.
async function request(method, url, { data, headers = {} } = {}) {
  const options = { method, headers: { ...headers } };
  if (data !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(data);
  }

  const res = await fetch(url, options);
  const text = await res.text();
  let body = text;
  if ((res.headers.get('Content-Type') || '').includes('application/json') && text) {
    body = JSON.parse(text);
  }

  const response = { status: res.status, body };
  if (!res.ok) {
    throw response;
  }
  return response;
}

// The backend's host spins it down when idle. While it boots, requests can fail
// to connect or get a gateway error, so backend calls retry for up to ~90 seconds.
// Every backend route is safe to repeat (reads, or idempotent upserts and updates).
const RETRY_DELAYS_MS = [2000, 3000, 5000, 5000, 10000, 10000, 15000, 20000, 20000];
const RETRYABLE_STATUSES = [502, 503, 504];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function requestWithRetry(method, url, options) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await request(method, url, options);
    } catch (e) {
      // fetch throws a TypeError when it can't reach the server at all
      const retryable = e instanceof TypeError || RETRYABLE_STATUSES.includes(e && e.status);
      if (!retryable || attempt >= RETRY_DELAYS_MS.length) {
        throw e;
      }
      await sleep(RETRY_DELAYS_MS[attempt]);
    }
  }
}

const http = {
  get: (url, options) => request('GET', url, options),
  post: (url, data, options = {}) => request('POST', url, { ...options, data }),
};

const backend = {
  get: (path, options) => requestWithRetry('GET', `${BACKEND_URL}${path}`, options),
  post: (path, data, options = {}) => requestWithRetry('POST', `${BACKEND_URL}${path}`, { ...options, data }),
};

export default {
  // Fire-and-forget request that makes a sleeping backend start booting. The
  // response doesn't matter (the root path is a 404); only that the server wakes.
  wakeBackend() {
    fetch(`${BACKEND_URL}/`, { mode: 'no-cors' }).catch(() => {});
  },
  async getCurrentUserProfile(access_token) {
    let profile = await http.get("https://api.spotify.com/v1/me", {
      headers: {
        'Authorization': `Bearer ${access_token}`
      }
    });
    let display_name = profile.body.display_name;
    let email = profile.body.email;
    let id = profile.body.id;
    let images = profile.body.images;
    let filteredData = {
      display_name,
      email,
      id,
      images
    }
    return filteredData;
  },
  async getUserListeningData(access_token) {
    // Requesting all top artists on spotify
    let options = {
      headers: {
        "Authorization": `Bearer ${access_token}`
      }
    };

    let listeningData = await Promise.all([
      http.get("https://api.spotify.com/v1/me/top/artists?time_range=short_term&limit=50", options),
      http.get("https://api.spotify.com/v1/me/top/artists?time_range=medium_term&limit=50", options),
      http.get("https://api.spotify.com/v1/me/top/artists?time_range=long_term&limit=50", options),
      http.get("https://api.spotify.com/v1/me/top/tracks?time_range=short_term&limit=50", options),
      http.get("https://api.spotify.com/v1/me/top/tracks?time_range=medium_term&limit=50", options),
      http.get("https://api.spotify.com/v1/me/top/tracks?time_range=long_term&limit=50", options)])
    return listeningData;
  },

  async saveUser(data) {
    return backend.post(`/storeuser`, data);
  },
  async getCurrentUser(token) {
    return backend.get(`/me`, {
      headers: {
        "Authorization": `Bearer ${token}`
      }
    });
  },
  async getUser(id) {
    return backend.get(`/getuser/${id}`);
  },
  async setShare(data, token) {
    return backend.post(`/setshare`, data, {
      headers: {
        "Authorization": `Bearer ${token}`
      }
    });
  },
  async getShare(token) {
    return backend.get(`/getshare`, {
      headers: {
        "Authorization": `Bearer ${token}`
      }
    });
  },
  async getToken(payload) {
    let res = await backend.post(`/token`, payload);
    return res.body;
  }
}
