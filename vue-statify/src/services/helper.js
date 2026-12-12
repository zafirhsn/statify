import LZ from 'lz-string';

// Spotify login uses the Authorization Code flow with PKCE, the flow Spotify
// requires for browser apps (the old implicit "response_type=token" flow was removed).
const SPOTIFY_CLIENT_ID = "d4557495633b429a85292698a89e5978";
const SPOTIFY_REDIRECT_URI = `${import.meta.env.VUE_APP_FRONTEND_URL}/dashboard`;
const PKCE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";

export default {
  // Query parameters Spotify adds when redirecting back: code and state, or error and state
  getAuthParams() {
    return Object.fromEntries(new URLSearchParams(window.location.search));
  },
  validAuthParams() {
    let params = this.getAuthParams();
    return Boolean(params.code && params.state && params.state === localStorage.getItem("state") && localStorage.getItem("code_verifier"));
  },
  generateRandomString(length = 16, chars = "abcdefghijklmnopqrstuvwxyz") {
    let values = crypto.getRandomValues(new Uint8Array(length));
    let result = "";
    for (let value of values) {
      result += chars[value % chars.length];
    }
    return result;
  },
  async generateCodeChallenge(verifier) {
    let digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
    return btoa(String.fromCharCode(...new Uint8Array(digest)))
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  },
  async generateAuthorizationString() {
    let state = this.generateRandomString();
    // The verifier stays in this browser; Spotify only sees its hash until the code is exchanged
    let codeVerifier = this.generateRandomString(64, PKCE_CHARS);
    localStorage.setItem("code_verifier", codeVerifier);
    let codeChallenge = await this.generateCodeChallenge(codeVerifier);

    let url  = "https://accounts.spotify.com/authorize?" +
    new URLSearchParams({
      client_id: SPOTIFY_CLIENT_ID,
      response_type: "code",
      redirect_uri: SPOTIFY_REDIRECT_URI,
      state: state,
      code_challenge_method: "S256",
      code_challenge: codeChallenge,
      scope: "user-read-private user-read-email user-top-read playlist-modify-public playlist-modify-private"
    }).toString();
    return {state, url};
  },
  // Exchange the one-time code from the redirect for an access token.
  // Resolves to { access_token, token_type, expires_in, refresh_token, scope }.
  async exchangeCodeForToken(code) {
    let res = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: SPOTIFY_CLIENT_ID,
        grant_type: "authorization_code",
        code,
        redirect_uri: SPOTIFY_REDIRECT_URI,
        code_verifier: localStorage.getItem("code_verifier")
      })
    });
    localStorage.removeItem("code_verifier");
    if (!res.ok) {
      throw { status: res.status, body: await res.text() };
    }
    return res.json();
  },
  /** 
  @param {Object} tokenObj JSON object of token in localStorage
   */
  tokenLessThanOneDay(tokenObj = {}) {
    if (!Object.keys(tokenObj).length) {
      return false;
    }
    let now = Math.floor(new Date().getTime() / 1000);
    let day = Number(tokenObj.expires_in) * 24;
    return ((now - tokenObj.time) < day);
  },
  tokenExpired(tokenObj = {}) {
    if (!Object.keys(tokenObj).length) {
      return true;
    } 
    let now = Math.floor(new Date().getTime() / 1000);
    return (now - tokenObj.time >= Number(tokenObj.expires_in));
  },
  setState(comp) {
    let tokenObj = {};
    if (localStorage.getItem("user")) {
      tokenObj = JSON.parse(localStorage.getItem("user"));
    }
    if (!localStorage.getItem("user") || !this.tokenLessThanOneDay(tokenObj)) {
      comp.$store.state.loggedIn = false;
    } else {
      comp.$store.state.loggedIn = true;
    }
    if (!sessionStorage.getItem("data")) {
      comp.$store.state.dataCached = false;
    } else {
      comp.$store.state.dataCached = true;
    }
    if (localStorage.getItem("user") && !this.tokenExpired(tokenObj)) {
      comp.$store.state.tokenExpired = false;
    } else {
      comp.$store.state.tokenExpired = true;
    }
  },
  printState(comp) {
    return comp;
    //console.log("Data cached: ", comp.$store.state.dataCached);
    //console.log("Logged In: ", comp.$store.state.loggedIn);
    //console.log("Token Expired: ", comp.$store.state.tokenExpired);
  },
  cleanTrackData(data) {
    let total = data.body.total;
    let href = data.body.href;
    let newData = {
      total, 
      href,
      items: []
    }
    for(let item of data.body.items) {
      let imageurl = "";
      if(item.album.images.length) {
        imageurl = item.album.images[item.album.images.length - 1].url;
      }

      let itemObj = {
        images: imageurl,
        artists: {
          name: item.artists[0].name,
          id: item.artists[0].id,
          href: item.artists[0].href
        },
        href: item.href,
        id: item.id, 
        name: item.name, 
        popularity: item.popularity
      }
      newData.items.push(itemObj);
    }
    return newData;
  },
  cleanArtistData(data) {
    let total = data.body.total;
    let href = data.body.href;
    let newData = {
      total,
      href,
      items: [],
      genres: []
    };
    for (const [index, item] of data.body.items.entries()) {
      newData.genres = newData.genres.concat(item.genres);
      if (index < 10) {
        let imageurl = "";
        if (item.images.length) {
          imageurl = item.images[item.images.length - 1].url;
        } 

        let itemObj = {
          href: item.href,
          id: item.id, 
          images: imageurl,
          name: item.name,
          popularity: item.popularity,
        }
        newData.items.push(itemObj);
      }
    }
    return newData;
  },
  compressData(obj) {
    return LZ.compressToEncodedURIComponent(JSON.stringify(obj));
  },
  decompressData(str) {
    return JSON.parse(LZ.decompressFromEncodedURIComponent(str));
  },
  
}
