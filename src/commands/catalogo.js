const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

const MUSIC_DIR = path.join(__dirname, '../../music');
const MOVIES_DIR = path.join(__dirname, '../../movies');
const MUSIC_EXTS = ['.mp3', '.mp4', '.wav', '.ogg', '.flac', '.mkv'];
const MOVIE_EXTS = ['.mp4', '.mkv'];

function getFiles(dir, exts) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => exts.includes(path.extname(f).toLowerCase()));
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('catalogo')
    .setDescription('Muestra el catálogo de música o películas disponibles')
    .addStringOption(opt =>
      opt.setName('tipo')
        .setDescription('Tipo de contenido')
        .setRequired(true)
        .addChoices(
          { name: '🎵 Música', value: 'musica' },
          { name: '🎬 Películas', value: 'peliculas' },
        )
    ),

  async execute(interaction) {
    const tipo = interaction.options.getString('tipo');
    const isMusic = tipo === 'musica';

    const dir = isMusic ? MUSIC_DIR : MOVIES_DIR;
    const exts = isMusic ? MUSIC_EXTS : MOVIE_EXTS;
    const files = getFiles(dir, exts);
    const folderName = isMusic ? 'music' : 'movies';
    const comando = isMusic ? '/tocar' : '/ver';

    if (files.length === 0) {
      return interaction.reply({
        content: `No hay archivos en la carpeta \`${folderName}/\`. Agrega archivos y vuelve a intentarlo.`,
        ephemeral: true,
      });
    }

    const list = files
      .map((f, i) => `\`${String(i + 1).padStart(2, ' ')}.\` ${path.parse(f).name}`)
      .join('\n');

    const embed = new EmbedBuilder()
      .setTitle(isMusic ? '🎵 Catálogo de Música' : '🎬 Catálogo de Películas')
      .setDescription(list)
      .setColor(isMusic ? 0x1db954 : 0xe50914)
      .setFooter({ text: `${files.length} archivo(s) · Usa ${comando} [nombre] para reproducir` });

    await interaction.reply({ embeds: [embed] });
  },
};
