require('dotenv').config();
const { Client, GatewayIntentBits, Collection } = require('discord.js');
const fs = require('fs');
const path = require('path');
const { getGuildPlayer, pauseTrack, resumeTrack, stopTrack, skipTrack, AudioPlayerStatus } = require('./player');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessages,
  ],
});

client.commands = new Collection();

const commandsPath = path.join(__dirname, 'commands');
for (const file of fs.readdirSync(commandsPath).filter(f => f.endsWith('.js'))) {
  const command = require(path.join(commandsPath, file));
  client.commands.set(command.data.name, command);
}

client.once('clientReady', () => {
  console.log(`✅ Bot listo como ${client.user.tag}`);
});

client.on('interactionCreate', async interaction => {
  if (interaction.isChatInputCommand()) {
    const command = client.commands.get(interaction.commandName);
    if (!command) return;
    try {
      await command.execute(interaction);
    } catch (error) {
      console.error(`Error en /${interaction.commandName}:`, error);
      const payload = { content: 'Ocurrió un error al ejecutar este comando.', ephemeral: true };
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(payload);
      } else {
        await interaction.reply(payload);
      }
    }
    return;
  }

  if (interaction.isButton()) {
    const { customId, guildId } = interaction;
    if (!['music_pause', 'music_skip', 'music_stop'].includes(customId)) return;

    const state = getGuildPlayer(guildId);

    if (customId === 'music_pause') {
      const status = state.audioPlayer.state.status;
      if (status === AudioPlayerStatus.Playing) {
        pauseTrack(guildId);
        await interaction.reply({ content: '⏸ Pausado.', ephemeral: true });
      } else if (status === AudioPlayerStatus.Paused) {
        resumeTrack(guildId);
        await interaction.reply({ content: '▶️ Reanudando.', ephemeral: true });
      } else {
        await interaction.reply({ content: 'No hay nada reproduciéndose.', ephemeral: true });
      }
    } else if (customId === 'music_skip') {
      if (!state.currentTrack) {
        return interaction.reply({ content: 'No hay nada reproduciéndose.', ephemeral: true });
      }
      skipTrack(guildId);
      await interaction.reply({ content: '⏭ Saltando...', ephemeral: true });
    } else if (customId === 'music_stop') {
      if (!state.connection) {
        return interaction.reply({ content: 'El bot no está en ningún canal de voz.', ephemeral: true });
      }
      stopTrack(guildId);
      await interaction.reply({ content: '⏹ Reproducción detenida.', ephemeral: true });
    }
  }
});

client.login(process.env.DISCORD_TOKEN);
