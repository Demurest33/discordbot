const { SlashCommandBuilder } = require('discord.js');
const { stopTrack, getGuildPlayer } = require('../player');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('detener')
    .setDescription('Detiene la reproducción y desconecta el bot del canal de voz'),

  async execute(interaction) {
    const state = getGuildPlayer(interaction.guildId);

    if (!state.connection) {
      return interaction.reply({ content: 'El bot no está en ningún canal de voz.', ephemeral: true });
    }

    stopTrack(interaction.guildId);
    await interaction.reply('⏹️ Reproducción detenida. ¡Hasta luego!');
  },
};
