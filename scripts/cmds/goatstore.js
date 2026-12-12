
/**
 * ARIYAN GOATSTORE
 * GoatBot V2
 * Automatic Command Registry
 * Author: Ariyan
 */

module.exports.config = {
  name: "goatstore",
  aliases: ["gs", "store", "ariyanstore"],
  version: "2.0.0",
  author: "Ariyan",
  countDown: 2,
  role: 0,
  shortDescription: "Ariyan Automatic GoatStore",
  description: "Automatic command marketplace",
  category: "system",
  guide: {
    en: "{pn} | {pn} list | {pn} search [name] | {pn} info [name] | {pn} category"
  }
};

const STORE = "ARIYAN GOATSTORE";
const PER_PAGE = 15;

function getCommands() {
  const registry = global.GoatBot?.commands;

  if (!registry) return [];

  const entries = registry instanceof Map
    ? [...registry.entries()]
    : Object.entries(registry);

  const commands = [];

  for (const [key, value] of entries) {
    if (!value) continue;

    const config = value.config || value;

    if (!config.name) continue;
    if (config.name === "goatstore") continue;

    commands.push({
      name: config.name,
      aliases: config.aliases || [],
      author: config.author || "Unknown",
      version: config.version || "1.0",
      category: config.category || "Other",
      description:
        config.longDescription ||
        config.description ||
        config.shortDescription ||
        "No description",
      role: config.role ?? 0,
      cooldown: config.countDown ?? 0
    });
  }

  const unique = new Map();

  for (const cmd of commands) {
    unique.set(cmd.name.toLowerCase(), cmd);
  }

  return [...unique.values()].sort((a, b) =>
    a.name.localeCompare(b.name)
  );
}

function header(total) {
  return (
    "╔════════════════════════════╗\n" +
    "       🖤 " + STORE + "\n" +
    "╚════════════════════════════╝\n\n" +
    "     ✦ BLACK EDITION ✦\n" +
    "     Automatic Command Store\n\n" +
    "━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n" +
    "📦 Total Commands: " + total + "\n" +
    "🔄 Auto Sync: ON\n" +
    "━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n"
  );
}

function findCommand(commands, query) {
  query = query.toLowerCase();

  return commands.find(cmd =>
    cmd.name.toLowerCase() === query ||
    cmd.aliases.some(a =>
      String(a).toLowerCase() === query
    )
  );
}

module.exports.onStart = async function ({
  args,
  message
}) {
  try {
    const commands = getCommands();
    const action = (args[0] || "").toLowerCase();

    // MAIN MENU
    if (!action) {
      return message.reply(
        header(commands.length) +
        "       🛍️ STORE MENU\n\n" +
        "╭──────────────────────╮\n" +
        "│  📦 gs list          │\n" +
        "│  🔎 gs search name   │\n" +
        "│  📋 gs info name     │\n" +
        "│  📂 gs category      │\n" +
        "│  ⭐ gs top           │\n" +
        "╰──────────────────────╯\n\n" +
        "💎 All loaded commands are synced.\n" +
        "🖤 Powered by Ariyan"
      );
    }

    // COMMAND LIST
    if (action === "list") {
      const page = Math.max(
        1,
        parseInt(args[1]) || 1
      );

      const totalPages = Math.max(
        1,
        Math.ceil(commands.length / PER_PAGE)
      );

      if (page > totalPages) {
        return message.reply(
          "❌ Page not found!\nTotal pages: " + totalPages
        );
      }

      const start = (page - 1) * PER_PAGE;
      const selected = commands.slice(
        start,
        start + PER_PAGE
      );

      let output =
        header(commands.length) +
        "       📦 ALL COMMANDS\n\n";

      selected.forEach((cmd, i) => {
        output +=
          `${start + i + 1}. ${cmd.name}\n` +
          `   👤 ${cmd.author}\n` +
          `   📂 ${cmd.category}\n\n`;
      });

      output +=
        "━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n" +
        "📄 Page: " + page + "/" + totalPages + "\n" +
        "➡️ Next: gs list " + (page + 1) + "\n" +
        "🖤 Ariyan GoatStore";

      return message.reply(output);
    }

    // SEARCH
    if (action === "search") {
      const query = args.slice(1).join(" ").toLowerCase();

      if (!query) {
        return message.reply(
          "🔎 Usage: gs search baby"
        );
      }

      const found = commands.filter(cmd =>
        cmd.name.toLowerCase().includes(query) ||
        cmd.author.toLowerCase().includes(query) ||
        cmd.category.toLowerCase().includes(query) ||
        cmd.aliases.some(a =>
          String(a).toLowerCase().includes(query)
        )
      );

      if (!found.length) {
        return message.reply(
          "❌ No command found: " + query
        );
      }

      let output =
        header(commands.length) +
        "🔎 SEARCH RESULTS\n\n";

      found.slice(0, 25).forEach((cmd, i) => {
        output +=
          `${i + 1}. ${cmd.name}\n` +
          `   👤 ${cmd.author}\n` +
          `   📂 ${cmd.category}\n\n`;
      });

      output +=
        "Found: " + found.length +
        "\n🖤 Ariyan GoatStore";

      return message.reply(output);
    }

    // COMMAND INFO
    if (action === "info") {
      const query = args.slice(1).join(" ");

      if (!query) {
        return message.reply("Usage: gs info baby");
      }

      const cmd = findCommand(commands, query);

      if (!cmd) {
        return message.reply(
          "❌ Command not found: " + query
        );
      }

      return message.reply(
        header(commands.length) +
        "       📋 COMMAND DETAILS\n\n" +
        "📌 Name: " + cmd.name + "\n" +
        "🔖 Version: " + cmd.version + "\n" +
        "👤 Author: " + cmd.author + "\n" +
        "📂 Category: " + cmd.category + "\n" +
        "🔐 Role: " + cmd.role + "\n" +
        "⏱️ Cooldown: " + cmd.cooldown + "s\n" +
        "🔗 Aliases: " +
        (cmd.aliases.join(", ") || "None") +
        "\n\n📝 Description:\n" +
        cmd.description +
        "\n\n🖤 ARIYAN GOATSTORE"
      );
    }

    // CATEGORIES
    if (action === "category") {
      const categories = {};

      for (const cmd of commands) {
        categories[cmd.category] =
          (categories[cmd.category] || 0) + 1;
      }

      let output =
        header(commands.length) +
        "       📂 CATEGORIES\n\n";

      for (const [name, count] of Object.entries(categories)) {
        output +=
          "📁 " + name + " : " + count + " Commands\n";
      }

      return message.reply(output);
    }

    // FEATURED COMMANDS
    if (action === "top") {
      let output =
        header(commands.length) +
        "       ⭐ FEATURED COMMANDS\n\n";

      commands.slice(0, 15).forEach((cmd, i) => {
        output +=
          `${i + 1}. ${cmd.name}\n` +
          `   👤 ${cmd.author}\n`;
      });

      return message.reply(output);
    }

    return message.reply(
      "❌ Unknown option!\n\n" +
      "Use gs to open store.\n" +
      "Use gs list to see commands."
    );

  } catch (error) {
    console.error("[ARIYAN GOATSTORE]", error);

    return message.reply(
      "❌ GoatStore Error!\nCheck bot console."
    );
  }
};
    
