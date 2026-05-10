const {
  createAudioPlayer,
  createAudioResource,
  AudioPlayerStatus,
  VoiceConnectionStatus,
  entersState,
  joinVoiceChannel,
} = require('@discordjs/voice');

const players = new Map();

function getGuildPlayer(guildId) {
  if (!players.has(guildId)) {
    const audioPlayer = createAudioPlayer();
    const state = {
      audioPlayer,
      connection: null,
      currentTrack: null,
      queue: [],
      onAutoPlay: null,
    };
    players.set(guildId, state);

    audioPlayer.on(AudioPlayerStatus.Idle, () => _playNext(guildId));
    audioPlayer.on('error', err => console.error('[Player]', err.message));
  }
  return players.get(guildId);
}

function _playNext(guildId) {
  const state = players.get(guildId);
  if (!state || state.queue.length === 0) {
    if (state) state.currentTrack = null;
    return;
  }
  const next = state.queue.shift();
  state.currentTrack = next;
  const resource = createAudioResource(next.filePath);
  state.audioPlayer.play(resource);
  if (state.onAutoPlay) state.onAutoPlay(next, state.queue.length);
}

async function joinChannel(voiceChannel) {
  const state = getGuildPlayer(voiceChannel.guild.id);
  if (state.connection) return state.connection;

  const connection = joinVoiceChannel({
    channelId: voiceChannel.id,
    guildId: voiceChannel.guild.id,
    adapterCreator: voiceChannel.guild.voiceAdapterCreator,
  });

  connection.on('error', err => console.error('[Voice]', err.message));
  await entersState(connection, VoiceConnectionStatus.Ready, 30_000);
  connection.subscribe(state.audioPlayer);
  state.connection = connection;
  return connection;
}

function addToQueue(guildId, track, onAutoPlay) {
  const state = getGuildPlayer(guildId);
  if (onAutoPlay) state.onAutoPlay = onAutoPlay;

  const isIdle = !state.currentTrack ||
    state.audioPlayer.state.status === AudioPlayerStatus.Idle;

  if (isIdle) {
    state.currentTrack = track;
    const resource = createAudioResource(track.filePath);
    state.audioPlayer.play(resource);
    return { status: 'playing', position: 0 };
  }

  state.queue.push(track);
  return { status: 'queued', position: state.queue.length };
}

function skipTrack(guildId) {
  const state = players.get(guildId);
  if (!state) return false;
  state.audioPlayer.stop(true);
  return true;
}

function pauseTrack(guildId) {
  return getGuildPlayer(guildId).audioPlayer.pause();
}

function resumeTrack(guildId) {
  return getGuildPlayer(guildId).audioPlayer.unpause();
}

function stopTrack(guildId) {
  const state = players.get(guildId);
  if (!state) return;
  state.queue = [];
  state.currentTrack = null;
  state.audioPlayer.stop(true);
  if (state.connection) state.connection.destroy();
  players.delete(guildId);
}

module.exports = {
  getGuildPlayer,
  joinChannel,
  addToQueue,
  skipTrack,
  pauseTrack,
  resumeTrack,
  stopTrack,
  AudioPlayerStatus,
};
