import { createStore } from "vuex";

export const store = createStore({
  state: {
    loggedIn: false,
    tokenExpired: false,
    dataCached: false,
    sharedUser: {}
  }
})
