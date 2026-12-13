
const axios = require("axios");
const { Readable } = require("stream");

module.exports.config = {
  name: "owner",
  version: "3.0.0",
  author: "Ariyan",
  countDown: 5,
  role: 0,
  shortDescription: "Owner Information",
  longDescription: "Show owner information with GIF effects",
  category: "info",
  guide: "{pn}"
};

module.exports.onStart = async function ({ api, event }) {
  const ownerInfo = `
╭────── 👑 OWNER INFORMATION 👑 ──────╮

👑 OWNER 01

👤 Name       : Ariyan Islam
🧸 Nick       : Aruu
🎂 Age        : 22+
💼 Profession : Job & Singing
🏡 Location   : Dhaka, Keraniganj

━━━━━━━━━━━━━━━━━━━━

👑 OWNER 02

👤 Name       : Arnob Islam
🧸 Nick       : Segsy Boy
🎂 Age        : 17+
💼 Profession : Singing
🏡 Location   : Dhaka, Keraniganj

━━━━━━━━━━━━━━━━━━━━

       👑 POWERED BY ARIYAN 👑
╰────────────────────────────────────╯
`;

  const gifUrls = [
    "https://i.imgur.com/xNEqIgV.gif",
    "https://i.imgur.com/lLHV7xg.gif"
  ];

  try {
    const attachments = await Promise.all(
      gifUrls.map(async (url) => {
        const response = await axios.get(url, {
          responseType: "arraybuffer",
          timeout: 20000
        });

        return Readable.from(Buffer.from(response.data));
      })
    );

    return api.sendMessage({
      body: ownerInfo,
      attachment: attachments
    }, event.threadID, event.messageID);

  } catch (error) {
    return api.sendMessage(
      ownerInfo + "\n\n⚠️ GIF load failed!",
      event.threadID,
      event.messageID
    );
  }
};
