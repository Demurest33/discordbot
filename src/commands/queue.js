const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getGuildPlayer } = require('../player');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('queue')
    .setDescription('Muestra la cola de canciones'),

  async execute(interaction) {
    const state = getGuildPlayer(interaction.guildId);

    if (!state.currentTrack) {
      return interaction.reply({ content: 'No hay ninguna canción reproduciéndose ahora mismo.', ephemeral: true });
    }

    const lines = [];
    lines.push(`▶️ **${state.currentTrack.trackName}** — *${state.currentTrack.requestedBy}*`);

    if (state.queue.length > 0) {
      state.queue.forEach((t, i) => {
        lines.push(`\`${String(i + 1).padStart(2, ' ')}.\` ${t.trackName} — *${t.requestedBy}*`);
      });
    }

    const embed = new EmbedBuilder()
      .setTitle('🎵 Cola de reproducción')
      .setDescription(lines.join('\n'))
      .setColor(0x1db954)
      .setFooter({ text: `${state.queue.length} canción(es) en espera` });

    await interaction.reply({ embeds: [embed] });
  },
};
