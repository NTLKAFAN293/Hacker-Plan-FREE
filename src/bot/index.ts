import { Client, GatewayIntentBits, Partials, Events, PermissionFlagsBits } from "discord.js";
import { db, verificationCodes, guilds, guildConfigs, protectionSettings, commandConfigs } from "../db";
import { eq, and } from "drizzle-orm";
import { nanoid } from "nanoid";
import { handleCommand } from "./commands";
import { handleGuildMemberAdd } from "./events/guildMemberAdd";

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.GuildModeration,
  ],
  partials: [Partials.Channel, Partials.Message],
});

client.once(Events.ClientReady, async (c) => {
  console.log(`Bot is ready! Logged in as ${c.user.tag}`);
  console.log(`Serving ${c.guilds.cache.size} guilds`);
  
  for (const [guildId, guild] of c.guilds.cache) {
    await syncGuild(guild);
  }
});

async function syncGuild(guild: any) {
  try {
    const existingGuild = await db.query.guilds.findFirst({
      where: eq(guilds.id, guild.id),
    });

    if (!existingGuild) {
      await db.insert(guilds).values({
        id: guild.id,
        name: guild.name,
        icon: guild.iconURL(),
        ownerId: guild.ownerId,
      });

      await db.insert(guildConfigs).values({
        id: nanoid(),
        guildId: guild.id,
      });

      await db.insert(protectionSettings).values({
        id: nanoid(),
        guildId: guild.id,
      });

      const defaultCommands = ["timeout", "ban", "kick", "warn", "mute", "unmute"];
      for (const cmd of defaultCommands) {
        await db.insert(commandConfigs).values({
          id: nanoid(),
          guildId: guild.id,
          commandName: cmd,
        });
      }
    } else {
      await db.update(guilds)
        .set({ name: guild.name, icon: guild.iconURL(), updatedAt: new Date() })
        .where(eq(guilds.id, guild.id));
    }
  } catch (error) {
    console.error(`Error syncing guild ${guild.id}:`, error);
  }
}

client.on(Events.GuildCreate, async (guild) => {
  console.log(`Joined new guild: ${guild.name}`);
  await syncGuild(guild);
});

client.on(Events.GuildMemberAdd, async (member) => {
  await handleGuildMemberAdd(member, db);
});

client.on(Events.MessageCreate, async (message) => {
  if (message.author.bot) return;

  if (message.guild) {
    await handleCommand(message, client, db);
  }
});

export async function sendVerificationCode(discordUsername: string): Promise<{ success: boolean; message: string }> {
  try {
    const users = await client.users.cache;
    let targetUser = null;

    for (const [id, user] of users) {
      if (user.username.toLowerCase() === discordUsername.toLowerCase() ||
          user.tag.toLowerCase() === discordUsername.toLowerCase()) {
        targetUser = user;
        break;
      }
    }

    if (!targetUser) {
      const allGuilds = client.guilds.cache;
      for (const [guildId, guild] of allGuilds) {
        try {
          const members = await guild.members.fetch();
          for (const [memberId, member] of members) {
            if (member.user.username.toLowerCase() === discordUsername.toLowerCase() ||
                member.user.tag.toLowerCase() === discordUsername.toLowerCase()) {
              targetUser = member.user;
              break;
            }
          }
          if (targetUser) break;
        } catch (e) {
          continue;
        }
      }
    }

    if (!targetUser) {
      return { success: false, message: "لم يتم العثور على المستخدم. تأكد أنك في سيرفر مشترك مع البوت." };
    }

    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await db.insert(verificationCodes).values({
      id: nanoid(),
      discordUsername: discordUsername.toLowerCase(),
      discordId: targetUser.id,
      code,
      expiresAt,
    });

    await targetUser.send({
      embeds: [{
        title: "🔐 رمز التحقق",
        description: `رمز التحقق الخاص بك هو:\n\n**${code}**\n\nهذا الرمز صالح لمدة 10 دقائق.`,
        color: 0x5865F2,
        timestamp: new Date().toISOString(),
      }]
    });

    return { success: true, message: "تم إرسال رمز التحقق إلى رسائلك الخاصة." };
  } catch (error: any) {
    console.error("Error sending verification code:", error);
    if (error.code === 50007) {
      return { success: false, message: "لا يمكن إرسال رسالة خاصة. تأكد أن الرسائل الخاصة مفتوحة." };
    }
    return { success: false, message: "حدث خطأ أثناء إرسال رمز التحقق." };
  }
}

export async function getUserGuilds(discordId: string) {
  const userGuilds: any[] = [];
  
  for (const [guildId, guild] of client.guilds.cache) {
    try {
      const member = await guild.members.fetch(discordId).catch(() => null);
      if (member && member.permissions.has(PermissionFlagsBits.Administrator)) {
        userGuilds.push({
          id: guild.id,
          name: guild.name,
          icon: guild.iconURL({ size: 128 }),
          memberCount: guild.memberCount,
        });
      }
    } catch (e) {
      continue;
    }
  }

  return userGuilds;
}

export { client };

client.login(process.env.DISCORD_BOT_TOKEN);
