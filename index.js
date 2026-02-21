const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const ytdl = require('ytdl-core');
const axios = require('axios');
const fs = require('fs');
const path = require('path');

const client = new Client({
  authStrategy: new LocalAuth(),
  puppeteer: { headless: true, args: ['--no-sandbox'] }
});

client.on('qr', (qr) => {
  qrcode.generate(qr, { small: true });
  console.log('Scan QR untuk login WhatsApp');
});

client.on('ready', () => {
  console.log('🤖 Bot downloader siap!');
});

client.on('message', async (msg) => {
  const text = msg.body.trim();

  // Command menu
  if (text === 'menu') {
    return msg.reply(`
📥 *Downloader Bot*
Kirim link:
- YouTube → auto MP4
- Google Drive → file video

Contoh:
https://youtube.com/watch?v=xxxx
https://drive.google.com/file/d/xxxx/view
`);
  }

  // === YOUTUBE ===
  if (ytdl.validateURL(text)) {
    msg.reply('⏳ Lagi download video YouTube...');
    try {
      const info = await ytdl.getInfo(text);
      const title = info.videoDetails.title.replace(/[^\w\s]/gi, '');
      const filePath = path.join(__dirname, `${title}.mp4`);

      const stream = ytdl(text, { quality: '18' }); // 360p MP4 (lebih stabil)
      stream.pipe(fs.createWriteStream(filePath));

      stream.on('end', async () => {
        await msg.reply('✅ Selesai! Ini videonya:');
        await msg.reply(fs.readFileSync(filePath), null, { sendMediaAsDocument: true });
        fs.unlinkSync(filePath);
      });

    } catch (err) {
      console.error(err);
      msg.reply('❌ Gagal download YouTube. Bisa jadi videonya dibatasi.');
    }
  }

  // === GOOGLE DRIVE (LINK PUBLIK) ===
  if (text.includes('drive.google.com')) {
    msg.reply('⏳ Lagi download video Google Drive...');
    try {
      const fileIdMatch = text.match(/\/d\/(.*?)(\/|$)/);
      if (!fileIdMatch) return msg.reply('❌ Link Drive tidak valid.');

      const fileId = fileIdMatch[1];
      const url = `https://drive.google.com/uc?export=download&id=${fileId}`;
      const filePath = path.join(__dirname, `drive_video.mp4`);

      const response = await axios({
        method: 'GET',
        url,
        responseType: 'stream'
      });

      const writer = fs.createWriteStream(filePath);
      response.data.pipe(writer);

      writer.on('finish', async () => {
        await msg.reply('✅ Selesai! Ini videonya:');
        await msg.reply(fs.readFileSync(filePath), null, { sendMediaAsDocument: true });
        fs.unlinkSync(filePath);
      });

    } catch (err) {
      console.error(err);
      msg.reply('❌ Gagal download Google Drive. Pastikan link publik & bukan file besar.');
    }
  }
});

client.initialize();