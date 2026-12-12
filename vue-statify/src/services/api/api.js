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

const http = {
  get: (url, options) => request('GET', url, options),
  post: (url, data, options = {}) => request('POST', url, { ...options, data }),
};

export default {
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
    return http.post(`${BACKEND_URL}/storeuser`, data);
  },
  async getCurrentUser(token) {
    return http.get(`${BACKEND_URL}/me`, {
      headers: {
        "Authorization": `Bearer ${token}`
      }
    });
  },
  async getUser(id) {
    return http.get(`${BACKEND_URL}/getuser/${id}`);
  },
  async setShare(data, token) {
    return http.post(`${BACKEND_URL}/setshare`, data, {
      headers: {
        "Authorization": `Bearer ${token}`
      }
    });
  },
  async getShare(token) {
    return http.get(`${BACKEND_URL}/getshare`, {
      headers: {
        "Authorization": `Bearer ${token}`
      }
    });
  },
  async getToken(payload) {
    let res = await http.post(`${BACKEND_URL}/token`, payload);
    return res.body;
  }
}
