const axios = require("axios");

const BASE_API = "https://baby-chat-api-hog5.onrender.com";
const RESPONSE_DELAY = 4000;
const API_TIMEOUT = 20000;

const TRIGGERS = [
  "baby", "bby", "bbz", "bbe", "babe",
  "bot", "bot chan", "jan", "janu",
  "বেবি", "বট", "বাবু", "জান"
];

const LAST = new Map();
const handledEvents = new Map();

function claimEvent(event) {
  const id = event.messageID
    ? String(event.messageID)
    : `${event.threadID}:${event.senderID}:${event.body || ""}`;

  if (handledEvents.has(id)) return false;

  handledEvents.set(id, Date.now());

  if (handledEvents.size > 500) {
    handledEvents.delete(handledEvents.keys().next().value);
  }

  return true;
}

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function randomItem(array, key) {
  if (!array.length) return "";

  let index = Math.floor(Math.random() * array.length);

  if (array.length > 1 && LAST.get(key) === index) {
    index = (index + 1) % array.length;
  }

  LAST.set(key, index);
  return array[index];
}

function bold(text) {
  return String(text).replace(/[A-Za-z0-9]/g, char => {
    const code = char.charCodeAt(0);

    if (code >= 65 && code <= 90)
      return String.fromCodePoint(0x1D5D4 + code - 65);

    if (code >= 97 && code <= 122)
      return String.fromCodePoint(0x1D5EE + code - 97);

    if (code >= 48 && code <= 57)
      return String.fromCodePoint(0x1D7EC + code - 48);

    return char;
  });
}

const PRESENCE = [
  "Yess Baby! Ami ekhanei achi!",
  "Oiiii! Ke amake daklo?",
  "Hajir! Bolun!",
  "Abar amake dakcho?",
  "Dak shunei chole elam!",
  "Baby hajir! Bolo ki dorkar?",
  "Ami ashchi! Bolo ki hoyeche?",
  "Ohh! Ami shunchi!",
  "Bolo bolo!",
  "Yes! Ki dorkar?",
  "Ekdom ready! Bolo!",
  "Oi je! Ami achi!",
  "Amake khujchile?",
  "Baby online! Bolo!",
  "Ami gayeb hoini!",
  "Hmm! Kichu bolbe?",
  "Ami achi!",
  "Bolo, shunchi!",
  "Ki byapar?",
  "Ei je ami!",
  "Chole elam!",
  "Baby present!",
  "Dak dilei chole asi!"
];

const GENERAL = [
  "Acha, bolo shunchi.",
  "Hmm, bujhlam.",
  "Tai naki? Ektu details bolo.",
  "Besh, tarpor?",
  "Tomar kotha bujhte parchi.",
  "Acha, eta niye ki bhabcho?",
  "Hahaha, bhaloi toh!",
  "Ektu shanto hoye bolo.",
  "Bujhlam, chinta koro na.",
  "Interesting! Tarpor ki holo?",
  "Eita kintu bhalo idea.",
  "Ami shunchi, bolo.",
  "Oho, notun kichu naki?",
  "Thik ache, dekhi ki kora jay.",
  "Besh moja toh!",
  "Ektu explain korle bujhte subidha hobe.",
  "Acha, tomar kotha thik.",
  "Hmm, eta bhabar moto bishoy.",
  "Bolo, ami achi.",
  "Hahaha, tumi o paro!",
  "Acha, bujhechi.",
  "Ki obostha tomar?",
  "Bhalo laglo shune.",
  "Oho, besh!",
  "Tarpor ki korle?",
  "Thik ache, chaliye jao.",
  "Hahaha, moja pailam.",
  "Bolo, ki help lagbe?",
  "Hmm, interesting.",
  "Thik ache, bolo."
];

const AUTO_REPLIES = [
  "😚",
  "Yes 😀, I am here!",
  "What's up?",
  "Bolo baby, ki korte pari tomar jonno?",
  "ʜᴇʏ ʙᴀʙʏ 😘 ᴋᴏᴛʜᴀʏ ᴄʜɪʟᴀ?",
  "ᴋɪ ᴋᴏʀᴛᴇᴄʜᴏ ʙᴀʙʏ? 😍",
  "ʏᴇꜱ ʙᴀʙʏ, ᴀᴍɪ ʟɪꜱᴛᴇɴɪɴɢ 👂",
  "এই যে! আমাকে ডাকলে? 😚",
  "বাবু, কী খবর? ❤️",
  "তুমি ডাকলে হাজির! 🥰",
  "তোমার কথা শুনছি, বলো। 💗",
  "কি ব্যাপার? আমাকে মনে পড়েছে? 😁",
  "তোমার মেসেজের অপেক্ষায় ছিলাম! 💌",
  "বাবু, কী করছো? ☕",
  "তুমি আসলেই আড্ডা জমে যায়! 💕",
  "Baby online! Bolo ki hoyeche?"
];

async function apiGet(params) {
  const response = await axios.get(`${BASE_API}/baby`, {
    params,
    timeout: API_TIMEOUT
  });

  return response.data || {};
}

async function checkAPI() {
  const response = await axios.get(`${BASE_API}/health`, {
    timeout: 10000
  });

  return response.data;
}

async function getName(api, event) {
  if (event.senderName) return event.senderName;

  return new Promise(resolve => {
    try {
      api.getUserInfo(event.senderID, (err, info) => {
        resolve(
          !err && info?.[event.senderID]?.name
            ? info[event.senderID].name
            : "Member"
        );
      });
    } catch (error) {
      resolve("Member");
    }
  });
}

async function getChatParams(api, event, text) {
  return {
    text: String(text),
    senderID: String(event.senderID),
    threadID: String(event.threadID),
    senderName: await getName(api, event)
  };
}

function sendText(api, event, text) {
  return api.sendMessage(
    String(text),
    event.threadID,
    null,
    event.messageID
  );
}

async function sendThreeLines(api, event, reply, showPresence = true) {
  const name = await getName(api, event);
  const tag = `@${name}`;

  const body = showPresence
    ? `${tag}\n\n${bold(randomItem(PRESENCE, "presence"))}\n${bold(reply)}`
    : `${tag}\n\n${bold(reply)}`;

  return api.sendMessage(
    {
      body,
      mentions: [{
        tag,
        id: String(event.senderID)
      }]
    },
    event.threadID,
    (err, info) => {
      if (err) {
        console.error("Baby send:", err);
        return;
      }

      if (info?.messageID && global.GoatBot?.onReply) {
        global.GoatBot.onReply.set(info.messageID, {
          commandName: "baby",
          messageID: info.messageID
        });
      }
    },
    event.messageID
  );
}

function parsePair(value) {
  value = String(value || "").trim();

  let index = value.indexOf("|");

  if (index === -1) {
    const match = value.match(/\s-\s/);
    if (match) index = match.index;
  }

  if (index === -1) return null;

  const separator = value[index] === "|" ? 1 : 3;

  const question = value.slice(0, index).trim();
  const answer = value.slice(index + separator).trim();

  if (!question || !answer) return null;

  return { question, answer };
}

function helpText() {
  return `
🍼 BABY COMMAND GUIDE

━━━━━━━━━━━━━━━━━━

💬 CHAT
baby hello
baby [your message]

📚 TEACH
baby teach question | answer
baby teach global question | answer
baby teach amar | introduction
baby teach react question | reaction

✏️ EDIT
baby edit question | new answer

🗑️ REMOVE
baby remove question
baby rm question | index

📋 LIST
baby list question
baby list all
baby list all 50

🔎 API
baby msg
baby msg question

━━━━━━━━━━━━━━━━━━

🍼 Baby AI is ready!
Author: ariYa'n bb'z
`;
}

async function chat(api, event, text, showPresence = true) {
  const params = await getChatParams(api, event, text);
  const data = await apiGet(params);

  const reply = data.reply || "Ektu somossa hocche, abar bolo!";

  await wait(RESPONSE_DELAY);

  return sendThreeLines(api, event, reply, showPresence);
}

function isNameQuestion(text) {
  const lower = String(text).toLowerCase();

  return [
    "amar name ki",
    "amr nam ki",
    "amar nam ki",
    "amr name ki",
    "whats my name"
  ].some(word => lower.includes(word));
}

function isPrefixedCommand(body) {
  const prefix = String(
    global.GoatBot?.config?.Prefix ||
    global.GoatBot?.config?.prefix ||
    ""
  );

  if (!prefix) return false;

  return ["baby", "bby", "bbz", "bbe"].some(alias => {
    const command = `${prefix}${alias}`.toLowerCase();

    return body.toLowerCase() === command ||
      body.toLowerCase().startsWith(`${command} `);
  });
}

function findTrigger(body) {
  const words = [...TRIGGERS].sort((a, b) => b.length - a.length);

  for (const word of words) {
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const start = new RegExp(
      `^${escaped}(?=$|[\\s.,!?;:])`,
      "i"
    );

    const end = new RegExp(
      `(?:^|[\\s.,!?;:])${escaped}[\\s.,!?;:]*$`,
      "i"
    );

    if (start.test(body)) return { word, position: "start" };
    if (end.test(body)) return { word, position: "end" };
  }

  return null;
}

module.exports = {
  autoReplyFallback: async function ({ api, event, text }) {
    try {
      if (!claimEvent(event)) return;

      const input = String(text || event.body || "").trim();
      if (!input) return;

      return await chat(api, event, input);
    } catch (error) {
      console.error("Baby fallback:", error.message);
    }
  },

  config: {
    name: "baby",
    aliases: ["bby", "bbz", "bbe", "babe"],
    version: "8.0.0",
    author: "ariYa'n bb'z",
    countDown: 2,
    role: 0,
    shortDescription: "Baby AI Chat",
    longDescription: "AI Chat, Auto Reply, Teach, Shared Memory and Random Replies",
    category: "ai",
    guide: "{pn} help"
  },

  onStart: async function ({ api, event, args }) {
    if (!claimEvent(event)) return;

    const input = args.join(" ").trim();
    const lower = input.toLowerCase();

    try {
      if (lower === "help") {
        return sendText(api, event, helpText());
      }

      if (!input) {
        const reply = randomItem(GENERAL, "general");
        await wait(RESPONSE_DELAY);
        return sendThreeLines(api, event, reply);
      }

      if (lower === "msg") {
        try {
          const result = await checkAPI();

          return sendText(
            api,
            event,
            result.status === "online"
              ? "𝗕𝗮𝗯𝘆 𝗔𝗣𝗜 𝗶𝘀 𝗢𝗡𝗟𝗜𝗡𝗘! 🟢"
              : "𝗕𝗮𝗯𝘆 𝗔𝗣𝗜 𝗶𝘀 𝗢𝗙𝗙𝗟𝗜𝗡𝗘! 🔴"
          );
        } catch (error) {
          return sendText(api, event, "Baby API is OFFLINE! 🔴");
        }
      }

      if (lower === "list all" || lower.startsWith("list all ")) {
        const limit = Math.min(
          Math.max(parseInt(input.split(/\s+/)[2]) || 50, 1),
          100
        );

        const data = await apiGet({
          list: "all",
          senderID: event.senderID
        });

        const teachers =
          data?.teacher?.teacherList ||
          data?.teacherList ||
          [];

        if (!Array.isArray(teachers) || !teachers.length) {
          return sendText(api, event, "No teacher data found.");
        }

        const output = await Promise.all(
          teachers.slice(0, limit).map(async (item, index) => {
            const number = Object.keys(item || {})[0];
            const value = item[number];

            let name = number;

            try {
              name = await new Promise(resolve => {
                api.getUserInfo(number, (err, result) => {
                  resolve(
                    !err && result?.[number]?.name
                      ? result[number].name
                      : number
                  );
                });
              });
            } catch (error) {}

            return `${index + 1}. ${name}: ${value}`;
          })
        );

        return sendText(
          api,
          event,
          `👑 BABY TEACHER LIST\n\n${output.join("\n")}`
        );
      }

      if (lower.startsWith("list ")) {
        const question = input.slice(5).trim();

        if (!question) {
          return sendText(api, event, "Usage: baby list question");
        }

        const data = await apiGet({
          list: question,
          senderID: event.senderID
        });

        return sendText(
          api,
          event,
          `Question: ${bold(question)}\nAnswer: ${bold(data.data || "Not found")}`
        );
      }

      if (lower.startsWith("msg ")) {
        const question = input.slice(4).trim();

        const data = await apiGet({
          list: question,
          senderID: event.senderID
        });

        return sendText(
          api,
          event,
          `Message: ${question}\n\n${data.data || "Not found"}`
        );
      }

      if (lower.startsWith("teach ")) {
        let value = input.slice(6).trim();
        let scope = "personal";
        let kind = "normal";
        let parsed;

        if (/^global\s+/i.test(value)) {
          scope = "global";
          value = value.replace(/^global\s+/i, "");
        }

        if (/^amar\s*[|-]/i.test(value)) {
          kind = "intro";
          const index = value.search(/[|-]/);
          const answer = value.slice(index + 1).trim();

          if (!answer) {
            return sendText(api, event, "Usage: baby teach amar | introduction");
          }

          parsed = {
            question: "Amar porichoy",
            answer
          };
        } else if (/^react\s+/i.test(value)) {
          kind = "react";
          value = value.replace(/^react\s+/i, "");
          parsed = parsePair(value);
        } else {
          parsed = parsePair(value);
        }

        if (!parsed) {
          return sendText(
            api,
            event,
            "Usage:\nbaby teach question | answer\nbaby teach global question | answer\nbaby teach react question | reaction\nbaby teach amar | introduction"
          );
        }

        const params = {
          teach: kind === "intro" ? "Amar porichoy" : parsed.question,
          senderID: String(event.senderID),
          threadID: String(event.threadID)
        };

        if (kind === "react") {
          params.react = parsed.answer;
        } else {
          params.reply = parsed.answer;
        }

        if (kind === "intro") params.key = "intro";
        if (scope === "global") params.scope = "global";

        const data = await apiGet(params);

        return sendText(api, event, `✅ ${data.message || "Teach Saved!"}`);
      }

      if (lower.startsWith("edit ")) {
        const parsed = parsePair(input.slice(5));

        if (!parsed) {
          return sendText(api, event, "Usage: baby edit question | new answer");
        }

        const data = await apiGet({
          edit: parsed.question,
          replace: parsed.answer,
          senderID: String(event.senderID)
        });

        return sendText(api, event, `✏️ ${data.message || "Edit complete!"}`);
      }

      if (lower.startsWith("rm ")) {
        const parsed = parsePair(input.slice(3));

        if (!parsed || !/^\d+$/.test(parsed.answer)) {
          return sendText(api, event, "Usage: baby rm question | index");
        }

        const data = await apiGet({
          remove: parsed.question,
          index: parsed.answer,
          senderID: String(event.senderID)
        });

        return sendText(api, event, `🗑️ ${data.message || "Reply removed!"}`);
      }

      if (lower.startsWith("remove ")) {
        const question = input.slice(7).trim();

        if (!question) {
          return sendText(api, event, "Usage: baby remove question");
        }

        const data = await apiGet({
          remove: question,
          senderID: String(event.senderID)
        });

        return sendText(api, event, `🗑️ ${data.message || "Teach removed!"}`);
      }

      if (isNameQuestion(input)) {
        const data = await apiGet({
          text: "amar name ki",
          senderID: String(event.senderID),
          key: "intro"
        });

        await wait(RESPONSE_DELAY);

        return sendThreeLines(
          api,
          event,
          data.reply || "Tomar naam ekhono shikhini!"
        );
      }

      return await chat(api, event, input);

    } catch (error) {
      console.error("Baby command:", error.response?.data || error.message);

      return sendText(
        api,
        event,
        "𝗕𝗮𝗯𝘆 𝗔𝗣𝗜 𝗲𝗸𝘁𝘂 𝘀𝗹𝗼𝘄! 𝗔𝗯𝗮𝗿 𝗰𝗵𝗲𝘀𝘁𝗮 𝗸𝗼𝗿𝗼. 🍼"
      );
    }
  },

  onReply: async function ({ api, event }) {
    try {
      if (!event.body?.trim()) return;
      if (!claimEvent(event)) return;

      return await chat(api, event, event.body.trim(), false);
    } catch (error) {
      console.error("Baby reply:", error.message);
      return sendText(api, event, "Baby API ektu slow! Abar chesta koro.");
    }
  },

  onChat: async function ({ api, event }) {
    try {
      const body = String(event.body || "").trim();
      if (!body) return;

      const botID = String(
        typeof api.getCurrentUserID === "function"
          ? api.getCurrentUserID()
          : global.GoatBot?.config?.BOT_ID ||
            global.GoatBot?.config?.botID ||
            ""
      );

      if (botID && String(event.senderID) === botID) return;
      if (isPrefixedCommand(body)) return;

      const mentions = event.mentions || {};
      const mentionedBot =
        botID && Object.prototype.hasOwnProperty.call(mentions, botID);

      const found = findTrigger(body);

      if (!found && !mentionedBot) return;
      if (!claimEvent(event)) return;

      if (mentionedBot && !found) {
        const mentionText = body.replace(/@[\w.]+/g, "").trim();

        if (!mentionText) {
          const reply = randomItem(GENERAL, "general");
          await wait(RESPONSE_DELAY);
          return sendThreeLines(api, event, reply);
        }

        return await chat(api, event, mentionText);
      }

      let message = body;

      if (found.position === "start") {
        const escaped = found.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        message = body.replace(new RegExp(`^${escaped}[\\s,.:!?-]*`, "i"), "").trim();
      } else {
        const escaped = found.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        message = body.replace(new RegExp(`[\\s,.:!?-]*${escaped}$`, "i"), "").trim();
      }

      if (!message) {
        const reply = randomItem(GENERAL, "general");
        await wait(RESPONSE_DELAY);
        return sendThreeLines(api, event, reply);
      }

      return await chat(api, event, message);

    } catch (error) {
      console.error("Baby auto trigger:", error.message);
    }
  }
};
         
