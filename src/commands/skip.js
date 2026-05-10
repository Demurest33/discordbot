const { SlashCommandBuilder } = require('discord.js');
const { skipTrack, getGuildPlayer } = require('../player');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('skip')
    .setDescription('Salta la canción actual y reproduce la siguiente en la cola'),

  async execute(interaction) {
    const state = getGuildPlayer(interaction.guildId);

    if (!state.connection || !state.currentTrack) {
      return interaction.reply({ content: 'No hay ninguna canción reproduciéndose.', ephemeral: true });
    }

    const skipped = state.currentTrack.trackName;
    skipTrack(interaction.guildId);

    const next = getGuildPlayer(interaction.guildId).queue[0];
    const msg = next
      ? `⏭ Saltando **${skipped}** → **${next.trackName}**`
      : `⏭ Saltando **${skipped}** — la cola está vacía.`;

    await interaction.reply(msg);
  },
};
