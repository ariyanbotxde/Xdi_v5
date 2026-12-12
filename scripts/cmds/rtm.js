const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const os = require("os");

const VIDEO_LINKS = [
  "https://vm.tiktok.com/ZSGr2ECXP/",
  "https://vm.tiktok.com/ZSGr29tHQ/",
  "https://vm.tiktok.com/ZSGrjLUGc/",
  "https://vm.tiktok.com/ZSGr2KBB1/",
  "https://vm.tiktok.com/ZSGrjLr7q/",
  "https://vm.tiktok.com/ZSGr2oExw/",
  "https://vm.tiktok.com/ZSGr2Kssv/",
  "https://vm.tiktok.com/ZSGr2ECGA/",
  "https://vm.tiktok.com/ZSGr2wTuo/"
];

const TEMP_DIR = path.join(os.tmpdir(), "goatbot-rtm-videos");
const MAX_SIZE = 35 * 1024 * 1024; // 35 MB safety limit
const REQUEST_TIMEOUT = 18000;

module.exports.config = {
  name: "rtm",
  aliases: ["realtimememe"],
  version: "2.0.0",
  author: "ariYa'n bb'z",
  countDown: 0,
  role: 0,
  shortDescription: "Send a random TikTok video instantly",
  longDescription: "Sends one random video from the configured TikTok links.",
  category: "media",
  guide: "{pn}"
};

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

async function getTikTokVideoUrl(shortUrl) {
  // TikTok short links are webpages, not MP4 files. Resolve them through TikWM.
  const response = await axios.get("https://www.tikwm.com/api/", {
    params: { url: shortUrl, hd: 1 },
    timeout: REQUEST_TIMEOUT,
    headers: { "User-Agent": "Mozilla/5.0" }
  });
  const body = response.data;
  if (!body || body.code !== 0 || !body.data) {
    throw new Error((body && body.msg) || "TikTok video could not be resolved");
  }
  const videoUrl = body.data.hdplay || body.data.play;
  if (!videoUrl || typeof videoUrl !== "string") {
    throw new Error("No downloadable MP4 URL returned");
  }
  return videoUrl;
}

async function downloadVideo(videoUrl, filePath) {
  const response = await axios.get(videoUrl, {
    responseType: "stream",
    timeout: REQUEST_TIMEOUT,
    maxContentLength: MAX_SIZE,
    maxBodyLength: MAX_SIZE,
    headers: { "User-Agent": "Mozilla/5.0", Referer: "https://www.tiktok.com/" }
  });

  const contentType = String(response.headers["content-type"] || "").toLowerCase();
  if (!contentType.includes("video") && !contentType.includes("octet-stream")) {
    response.data.destroy();
    throw new Error("The returned file is not a video");
  }

  let received = 0;
  response.data.on("data", chunk => {
    received += chunk.length;
    if (received > MAX_SIZE) response.data.destroy(new Error("Video exceeds 35 MB"));
  });

  await new Promise((resolve, reject) => {
    const output = fs.createWriteStream(filePath);
    response.data.pipe(output);
    output.on("finish", resolve);
    output.on("error", reject);
    response.data.on("error", reject);
  });

  const stat = await fs.stat(filePath);
  if (!stat.size) throw new Error("Downloaded video is empty");
}

module.exports.onStart = async function ({ api, event }) {
  const { threadID, messageID } = event;
  let tempFile;

  try {
    await fs.ensureDir(TEMP_DIR);
    const selectedLink = pickRandom(VIDEO_LINKS);
    const videoUrl = await getTikTokVideoUrl(selectedLink);
    tempFile = path.join(TEMP_DIR, `rtm-${Date.now()}-${Math.floor(Math.random() * 1e6)}.mp4`);
    await downloadVideo(videoUrl, tempFile);

    const uptime = process.uptime();
    const hours = Math.floor(uptime / 3600);
    const minutes = Math.floor((uptime % 3600) / 60);
    const seconds = Math.floor(uptime % 60);
    const body = `🎬 Random TikTok Video\n⏱️ Bot Uptime: ${hours}h ${minutes}m ${seconds}s\n\nPOWERED BY ariYa'n bb'z`;

    api.sendMessage(
      { body, attachment: fs.createReadStream(tempFile) },
      threadID,
      async err => {
        await fs.remove(tempFile).catch(() => {});
        if (err) api.sendMessage("ভিডিও পাঠানো যায়নি। আবার চেষ্টা করো।", threadID, null, messageID);
      },
      messageID
    );
  } catch (error) {
    if (tempFile) await fs.remove(tempFile).catch(() => {});
    // Never crash the bot if TikTok or the downloader service is temporarily unavailable.
    api.sendMessage(
      "⚠️ এখন ভিডিও আনা যাচ্ছে না। TikTok/ডাউনলোড সার্ভিস সাময়িকভাবে unavailable—কিছুক্ষণ পর আবার `rtm` দাও।\n\nPOWERED BY ariYa'n bb'z",
      threadID,
      null,
      messageID
    );
    console.error("[RTM]", error.message);
  }
};
  
