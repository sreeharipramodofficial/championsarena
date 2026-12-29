export const BATTLE_TRACKS = [
  { id: 'bw-rival', name: 'Unova Rival Battle', url: 'https://play.pokemonshowdown.com/audio/bw-rival.mp3' },
  { id: 'dpp-rival', name: 'Sinnoh Rival Battle', url: 'https://play.pokemonshowdown.com/audio/dpp-rival.mp3' },
  { id: 'hgss-johto-trainer', name: 'Johto Trainer Battle', url: 'https://play.pokemonshowdown.com/audio/hgss-johto-trainer.mp3' },
  { id: 'oras-trainer', name: 'Hoenn Trainer Battle', url: 'https://play.pokemonshowdown.com/audio/oras-trainer.mp3' },
  { id: 'xy-trainer', name: 'Kalos Trainer Battle', url: 'https://play.pokemonshowdown.com/audio/xy-trainer.mp3' },
  { id: 'sm-trainer', name: 'Alola Trainer Battle', url: 'https://play.pokemonshowdown.com/audio/sm-trainer.mp3' },
];

class MusicPlayer {
  constructor() {
    this.audio = null;
    this.currentTrack = BATTLE_TRACKS[0];
    this.playing = false;
    this.volume = 0.28;
    this.muted = false;
  }

  ensureAudio() {
    if (!this.audio) {
      this.audio = new Audio(this.currentTrack.url);
      this.audio.loop = true;
      this.audio.volume = this.muted ? 0 : this.volume;
    }
    return this.audio;
  }

  play(trackId) {
    if (trackId) {
      const found = BATTLE_TRACKS.find((t) => t.id === trackId);
      if (found && found.id !== this.currentTrack.id) {
        this.currentTrack = found;
        if (this.audio) {
          this.audio.src = found.url;
        }
      }
    }
    const audio = this.ensureAudio();
    audio.volume = this.muted ? 0 : this.volume;
    audio.play().then(() => {
      this.playing = true;
    }).catch(() => {
      // Browser autoplay policy may block until user clicks
      this.playing = false;
    });
  }

  pause() {
    if (this.audio) {
      this.audio.pause();
    }
    this.playing = false;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.audio) {
      this.audio.volume = muted ? 0 : this.volume;
    }
  }
}

export const musicPlayer = new MusicPlayer();
