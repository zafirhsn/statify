<template>
  <v-container class="loader-container">
    <v-row justify="center" align="center" class="fill-height">
      <v-col cols="12" sm="8" md="6" lg="4" class="text-center">

        <!-- // ^ Error: the data never arrived -->
        <template v-if="error">
          <v-icon size="64" color="#ec5e5e">mdi-cloud-alert-outline</v-icon>
          <p class="text-h6 font-weight-regular mt-4">{{ error }}</p>
          <v-btn v-if="retryable" class="mt-6 text-white" color="#1DB954" rounded variant="flat" @click="$emit('retry')">Try again</v-btn>
          <v-btn v-else class="mt-6" rounded variant="text" to="/">Back to Statify</v-btn>
        </template>

        <!-- // ^ Loading: rotating messages and a progress bar that eases toward full -->
        <v-fade-transition v-else>
          <div v-if="visible">
            <v-icon size="72" color="#1DB954" class="pulse">mdi-headphones</v-icon>

            <transition name="message" mode="out-in">
              <p :key="messageIndex" class="text-h5 font-weight-light mt-6 message">{{ messages[messageIndex] }}</p>
            </transition>

            <v-progress-linear :model-value="progress" color="#1DB954" bg-color="#1DB954" height="6" rounded class="mt-6"></v-progress-linear>

            <v-fade-transition>
              <p v-if="slow" class="text-body-2 text-medium-emphasis mt-6">
                Statify's server takes a nap when nobody's around, so the first visit can take up to a minute while it wakes up. Thanks for hanging in there!
              </p>
            </v-fade-transition>
          </div>
        </v-fade-transition>

      </v-col>
    </v-row>
  </v-container>
</template>

<script>
// Shown while a page waits on the backend. The backend is on a host that
// spins down when idle, so the first request after a quiet spell can take
// up to a minute; this keeps the user informed instead of showing a blank page.

const MESSAGE_INTERVAL_MS = 3500;
// Wait a moment before appearing so fast loads don't flash the loader
const SHOW_AFTER_MS = 300;
// Mention the sleeping server once the wait gets noticeable
const SLOW_AFTER_MS = 6000;
// Progress approaches 95% over roughly this long; it never claims to finish
const PROGRESS_TIME_CONSTANT_MS = 20000;

export default {
  props: {
    error: String,
    retryable: Boolean,
    messages: {
      type: Array,
      default: () => [
        "Waking up the Statify server…",
        "Tuning the instruments…",
        "Fetching your top artists…",
        "Sorting your favorite tracks…",
        "Counting up your genres…",
        "Dusting off the vinyl…",
        "Almost there…"
      ]
    }
  },
  emits: ["retry"],
  data() {
    return {
      elapsed: 0,
      startedAt: Date.now(),
      timer: null
    }
  },
  computed: {
    visible() {
      return this.elapsed >= SHOW_AFTER_MS;
    },
    slow() {
      return this.elapsed >= SLOW_AFTER_MS;
    },
    messageIndex() {
      // Cycle through the messages, then stay on the last one
      return Math.min(Math.floor(this.elapsed / MESSAGE_INTERVAL_MS), this.messages.length - 1);
    },
    progress() {
      return 95 * (1 - Math.exp(-this.elapsed / PROGRESS_TIME_CONSTANT_MS));
    }
  },
  mounted() {
    this.timer = setInterval(() => {
      this.elapsed = Date.now() - this.startedAt;
    }, 100);
  },
  beforeUnmount() {
    clearInterval(this.timer);
  }
}
</script>

<style scoped lang="scss">
  .loader-container {
    min-height: 80vh;
  }

  .message {
    min-height: 2.5em;
  }

  .message-enter-active,
  .message-leave-active {
    transition: opacity 0.4s ease, transform 0.4s ease;
  }
  .message-enter-from {
    opacity: 0;
    transform: translateY(8px);
  }
  .message-leave-to {
    opacity: 0;
    transform: translateY(-8px);
  }

  .pulse {
    animation: pulse 1.6s ease-in-out infinite;
  }
  @keyframes pulse {
    0%, 100% { transform: scale(1); opacity: 1; }
    50% { transform: scale(1.12); opacity: 0.75; }
  }

  @media (prefers-reduced-motion: reduce) {
    .pulse {
      animation: none;
    }
  }
</style>
