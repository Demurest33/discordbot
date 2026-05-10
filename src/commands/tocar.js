const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require('discord.js');
const path = require('path');
const fs = require('fs');
const { joinChannel, addToQueue, getGuildPlayer } = require('../player');

const MUSIC_DIR = path.join(__dirname, '../../music');
const AUDIO_EXTS = ['.mp3', '.mp4', '.wav', '.ogg', '.flac', '.mkv'];

function controls() {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('music_pause').setLabel('⏸ Pausar').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('music_skip').setLabel('⏭ Saltar').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('music_stop').setLabel('⏹ Detener').setStyle(ButtonStyle.Danger),
  );
}

function nowPlayingEmbed(track, queueLength) {
  return new EmbedBuilder()
    .setTitle('▶️ Reproduciendo ahora')
    .setDescription(`**${track.trackName}**`)
    .setColor(0x1db954)
    .setFooter({
      text: `Pedido por ${track.requestedBy}${queueLength > 0 ? ` · ${queueLength} más en cola` : ''}`,
    });
}

function queuedEmbed(track, position) {
  return new EmbedBuilder()
    .setTitle('➕ Agregado a la cola')
    .setDescription(`**${track.trackName}**`)
    .setColor(0x5865f2)
    .setFooter({ text: `Posición #${position} · Pedido por ${track.requestedBy}` });
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('tocar')
    .setDescription('Agrega una canción a la cola')
    .addStringOption(opt =>
      opt.setName('nombre')
        .setDescription('Nombre de la canción (parcial o completo)')
        .setRequired(true)
    ),

  async execute(interaction) {
    const query = interaction.options.getString('nombre').toLowerCase();
    const voiceChannel = interaction.member.voice.channel;

    if (!voiceChannel) {
      return interaction.reply({ content: 'Debes estar en un canal de voz para usar este comando.', ephemeral: true });
    }

    if (!fs.existsSync(MUSIC_DIR)) {
      return interaction.reply({ content: 'La carpeta `music/` no existe todavía.', ephemeral: true });
    }

    const files = fs.readdirSync(MUSIC_DIR).filter(f => AUDIO_EXTS.includes(path.extname(f).toLowerCase()));
    const match = files.find(f => f.toLowerCase().includes(query));

    if (!match) {
      return interaction.reply({
        content: `No encontré ninguna canción con \`${query}\`. Usa \`/catalogo musica\` para ver la lista.`,
        ephemeral: true,
      });
    }

    await interaction.deferReply();

    try {
      await joinChannel(voiceChannel);

      const track = {
        filePath: path.join(MUSIC_DIR, match),
        trackName: path.parse(match).name,
        requestedBy: interaction.member.displayName,
      };

      const onAutoPlay = (nextTrack, remaining) => {
        interaction.channel.send({
          embeds: [nowPlayingEmbed(nextTrack, remaining)],
          components: [controls()],
        });
      };

      const { status, position } = addToQueue(interaction.guildId, track, onAutoPlay);

      if (status === 'playing') {
        await interaction.editReply({
          embeds: [nowPlayingEmbed(track, getGuildPlayer(interaction.guildId).queue.length)],
          components: [controls()],
        });
      } else {
        await interaction.editReply({ embeds: [queuedEmbed(track, position)] });
      }
    } catch (error) {
      console.error(error);
      await interaction.editReply('Hubo un error al conectar o reproducir.');
    }
  },
};
