module.exports.config = {
  name: "owner",
  version: "1.0.0",
  author: "Ariyan",
  countDown: 5,
  role: 0,
  shortDescription: "Owner information",
  longDescription: "Show bot owner information with GIF",
  category: "info",
  guide: "{pn}"
};

module.exports.onStart = async function ({ api, event }) {
  const threadID = event.threadID;

  const msg = `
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
🔗 𝗖𝗢𝗡𝗧𝗔𝗖𝗧 𝗜𝗡𝗙𝗢
━━━━━━━━━━━━━━━━━━
📘 Facebook:
https://www.facebook.com/100062655705183

💬 Messenger:
https://m.me/100062655705183

╰━━━━━━━『 🖤 THANK YOU 🖤 』━━━━━━━╯
`;

  const attachments = [];

  try {
    const axios = require("axios");
    const fs = require("fs-extra");
    const path = require("path");

    const cacheDir = path.join(__dirname, "cache");
    await fs.ensureDir(cacheDir);

    const gifUrls = [
      "https://i.imgur.com/xNEqIgV.gif",
      "https://i.imgur.com/lLHV7xg.gif"
    ];

    for (let i = 0; i < gifUrls.length; i++) {
      const filePath = path.join(cacheDir, `owner_${i}.gif`);
      const response = await axios.get(gifUrls[i], {
        responseType: "arraybuffer",
        timeout: 20000
      });

      await fs.writeFile(filePath, Buffer.from(response.data));
      attachments.push(fs.createReadStream(filePath));
    }

    return api.sendMessage(
      { body: msg, attachment: attachments },
      threadID,
      event.messageID
    );
  } catch (error) {
    return api.sendMessage(msg, threadID, event.messageID);
  }
};
  
