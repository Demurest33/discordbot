const { SlashCommandBuilder } = require('discord.js');
const { pauseTrack, resumeTrack, getGuildPlayer, AudioPlayerStatus } = require('../player');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('pausar')
    .setDescription('Pausa o reanuda la canción actual'),

  async execute(interaction) {
    const state = getGuildPlayer(interaction.guildId);

    if (!state.connection) {
      return interaction.reply({ content: 'No hay nada reproduciéndose ahora mismo.', ephemeral: true });
    }

    const status = state.audioPlayer.state.status;

    if (status === AudioPlayerStatus.Playing) {
      pauseTrack(interaction.guildId);
      await interaction.reply('⏸️ Pausado.');
    } else if (status === AudioPlayerStatus.Paused) {
      resumeTrack(interaction.guildId);
      await interaction.reply('▶️ Reanudando...');
    } else {
      await interaction.reply({ content: 'No hay nada reproduciéndose ahora mismo.', ephemeral: true });
    }
  },
};
