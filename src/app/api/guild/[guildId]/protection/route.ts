import { NextRequest, NextResponse } from "next/server";
import { db, sessions, users, protectionSettings } from "@/db";
import { eq, gt, and } from "drizzle-orm";
import { cookies } from "next/headers";
import { AutoModerationRuleTriggerType, AutoModerationActionType } from "discord.js";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ guildId: string }> }
) {
  try {
    const { guildId } = await params;
    const cookieStore = await cookies();
    const sessionId = cookieStore.get("session")?.value;

    if (!sessionId) {
      return NextResponse.json({ success: false, message: "غير مسجل الدخول" });
    }

    const session = await db.query.sessions.findFirst({
      where: and(eq(sessions.id, sessionId), gt(sessions.expiresAt, new Date())),
    });

    if (!session) {
      return NextResponse.json({ success: false, message: "الجلسة منتهية" });
    }

    const user = await db.query.users.findFirst({
      where: eq(users.id, session.userId),
    });

    if (!user) {
      return NextResponse.json({ success: false, message: "المستخدم غير موجود" });
    }

    const { getUserGuilds, client } = await import("@/bot/index");
    const userGuilds = await getUserGuilds(user.discordId);
    const hasAccess = userGuilds.some((g: any) => g.id === guildId);

    if (!hasAccess) {
      return NextResponse.json({ success: false, message: "ليس لديك صلاحية" });
    }

    const updates = await request.json();
    const currentSettings = await db.query.protectionSettings.findFirst({
      where: eq(protectionSettings.guildId, guildId),
    });

    const guild = client.guilds.cache.get(guildId);

    if (updates.antiLink !== undefined && guild) {
      if (updates.antiLink && !currentSettings?.automodRuleId) {
        try {
          const rule = await guild.autoModerationRules.create({
            name: "Anti-Link Protection",
            eventType: 1,
            triggerType: AutoModerationRuleTriggerType.Keyword,
            triggerMetadata: {
              regexPatterns: ["https?://[^\\s]+", "discord\\.gg/[^\\s]+"],
            },
            actions: [
              {
                type: AutoModerationActionType.BlockMessage,
                metadata: {
                  customMessage: "❌ غير مسموح بإرسال الروابط في هذا السيرفر",
                },
              },
            ],
            enabled: true,
            exemptRoles: updates.antiLinkAllowedRoles || currentSettings?.antiLinkAllowedRoles || [],
          });
          updates.automodRuleId = rule.id;
        } catch (e) {
          console.error("Failed to create automod rule:", e);
        }
      } else if (!updates.antiLink && currentSettings?.automodRuleId) {
        try {
          const existingRule = await guild.autoModerationRules.fetch(currentSettings.automodRuleId);
          if (existingRule) {
            await existingRule.delete();
          }
          updates.automodRuleId = null;
        } catch (e) {
          console.error("Failed to delete automod rule:", e);
        }
      }
    }

    if (updates.antiLinkAllowedRoles !== undefined && currentSettings?.automodRuleId && guild) {
      try {
        const rule = await guild.autoModerationRules.fetch(currentSettings.automodRuleId);
        if (rule) {
          await rule.edit({
            exemptRoles: updates.antiLinkAllowedRoles,
          });
        }
      } catch (e) {
        console.error("Failed to update automod rule:", e);
      }
    }

    const allowedFields = ["antiLink", "antiLinkAllowedRoles", "antiLinkAllowedUsers", "antiBot", "antiBotAllowedUsers", "automodRuleId"];
    const filteredUpdates: any = { updatedAt: new Date() };

    for (const field of allowedFields) {
      if (field in updates) {
        filteredUpdates[field] = updates[field];
      }
    }

    await db.update(protectionSettings)
      .set(filteredUpdates)
      .where(eq(protectionSettings.guildId, guildId));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error updating protection:", error);
    return NextResponse.json({ success: false, message: "حدث خطأ في الخادم" });
  }
}
