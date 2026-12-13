module.exports.config = {
  name: "box",
  version: "1.0.0",
  author: "Ariyan",
  countDown: 5,
  role: 0,
  shortDescription: "Group rules",
  longDescription: "Show group rules",
  category: "group",
  guide: "{pn}"
};

module.exports.onStart = async function ({ message }) {
  const rules = `
╔═══━━━─── • ───━━━═══╗
༒⃝Ƈꫝɪʟʟ࿐Ƒꫝϻɪʟყ༒
       🖤 GROUP RULES 🖤
╚═══━━━─── • ───━━━═══╝

🥀 WELCOME TO OUR FAMILY 🥀

━━━━━━━━━━━━━━━━━━━━

『 01 』 সবাইকে সম্মান দিয়ে কথা বলতে হবে।

『 02 』 গালাগালি ও অশ্লীল ভাষা ব্যবহার নিষেধ।

『 03 』 Admin ও Moderator-দের সম্মান করতে হবে।

『 04 』 ব্যক্তিগত ঝামেলা গ্রুপে করা যাবে না।

『 05 』 অপ্রয়োজনীয় Spam করা নিষেধ।

『 06 』 অনুমতি ছাড়া কাউকে Inbox-এ বিরক্ত করা যাবে না।

『 07 』 18+ ছবি, ভিডিও বা লিংক শেয়ার নিষেধ।

『 08 』 ধর্ম ও পরিবার নিয়ে কাউকে আঘাত করা যাবে না।

『 09 』 Fake News ছড়ানো যাবে না।

『 10 』 অনুমতি ছাড়া Promotion করা নিষেধ।

『 11 』 কারো ব্যক্তিগত ছবি বা তথ্য শেয়ার করা যাবে না।

『 12 』 নতুন সদস্যদের Welcome করতে হবে।

『 13 』 অকারণে কাউকে Mention দেওয়া যাবে না।

『 14 』 গ্রুপের পরিবেশ সুন্দর রাখতে হবে।

『 15 』 সমস্যা হলে Admin-দের জানাতে হবে।

━━━━━━━━━━━━━━━━━━━━
       ⚠️ WARNING SYSTEM ⚠️
━━━━━━━━━━━━━━━━━━━━

🥀 First Warning — সতর্ক করা হবে।
🥀 Second Warning — ব্যবস্থা নেওয়া হবে।
🥀 Third Warning — Group থেকে Remove।

━━━━━━━━━━━━━━━━━━━━

🖤 OUR MOTTO 🖤

NO EGO • NO ATTITUDE
ONLY LOVE • ONLY RESPECT

🥀 আমরা সবাই একটি পরিবার।
সবাই মিলেমিশে থাকুন।

༒⃝Ƈꫝɪʟʟ࿐Ƒꫝϻɪʟყ༒

       🖤 STAY UNITED 🖤
━━━━━━━━━━━━━━━━━━━━
`;

  return message.reply(rules);
};
    
