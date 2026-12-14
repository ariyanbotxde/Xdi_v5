
const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

module.exports.config = {
  name: "owner",
  version: "1.0.1",
  author: "Ariyan",
  countDown: 5,
  role: 0,
  shortDescription: "Owner information",
  longDescription: "Show owner information with GIF effects",
  category: "info",
  guide: "{pn}"
};

module.exports.onStart = async function ({ api, event }) {
  const threadID = event.threadID;

  const message = `
╭━━━『 👑 OWNER INFORMATION 👑 』━━━╮

👑 𝗢𝗪𝗡𝗘𝗥 𝟬𝟭
━━━━━━━━━━━━━━━━━━
👤 Name       : Ariyan Islam
🧸 Nick       : Aruu
🎂 Age        : 22+
💼 Profession : Job & Singing
🏡 Location   : Dhaka, Keraniganj

━━━━━━━━━━━━━━━━━━
👑 𝗢𝗪𝗡𝗘𝗥 𝟬𝟮
━━━━━━━━━━━━━━━━━━
👤 Name       : Arnob Islam
🧸 Nick       : Segsy Boy
🎂 Age        : 17+
💼 Profession : Singing
🏡 Location   : Dhaka, Keraniganj

━━━━━━━━━━━━━━━━━━
🔗 CONTACT INFORMATION
━━━━━━━━━━━━━━━━━━
📘 Facebook:
https://www.facebook.com/100062655705183

💬 Messenger:
https://m.me/100062655705183

━━━━━━━━━━━━━━━━━━
       🖤 THANK YOU FOR VISITING 🖤
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯
`;

  const gifUrls = [
    "https://i.imgur.com/xNEqIgV.gif",
    "https://i.imgur.com/lLHV7xg.gif"
  ];

  const cacheDir = path.join(__dirname, "cache");
  await fs.ensureDir(cacheDir);

  const attachments = [];

  try {
    for (let i = 0; i < gifUrls.length; i++) {
      const filePath = path.join(cacheDir, `owner_effect_${i}.gif`);

      const response = await axios.get(gifUrls[i], {
        responseType: "arraybuffer",
        timeout: 25000,
        headers: {
          "User-Agent": "Mozilla/5.0"
        }
      });

      await fs.writeFile(filePath, Buffer.from(response.data));
      attachments.push(fs.createReadStream(filePath));
    }

    return api.sendMessage(
      {
        body: message,
        attachment: attachments
      },
      threadID,
      event.messageID
    );

  } catch (error) {
    console.error("OWNER GIF ERROR:", error.message);

    return api.sendMessage(
      message,
      threadID,
      event.messageID
    );
  }
};
    
