import { NextRequest, NextResponse } from "next/server";
import { db, sessions, users, guilds, guildConfigs, commandConfigs, protectionSettings } from "@/db";
import { eq, gt, and } from "drizzle-orm";
import { cookies } from "next/headers";

export async function GET(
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

    const discordGuild = client.guilds.cache.get(guildId);
    if (!discordGuild) {
      return NextResponse.json({ success: false, message: "السيرفر غير موجود" });
    }

    const config = await db.query.guildConfigs.findFirst({
      where: eq(guildConfigs.guildId, guildId),
    });

    const commands = await db.query.commandConfigs.findMany({
      where: eq(commandConfigs.guildId, guildId),
    });

    const protection = await db.query.protectionSettings.findFirst({
      where: eq(protectionSettings.guildId, guildId),
    });

    const roles = discordGuild.roles.cache
      .filter((r) => r.name !== "@everyone")
      .map((r) => ({ id: r.id, name: r.name, color: r.hexColor }))
      .sort((a, b) => a.name.localeCompare(b.name));

    const channels = discordGuild.channels.cache
      .filter((c) => c.isTextBased() && !c.isThread())
      .map((c) => ({ id: c.id, name: c.name }))
      .sort((a, b) => a.name.localeCompare(b.name));

    return NextResponse.json({
      success: true,
      guild: {
        id: discordGuild.id,
        name: discordGuild.name,
        icon: discordGuild.iconURL({ size: 128 }),
        config,
        commands,
        protection,
        roles,
        channels,
      },
    });
  } catch (error) {
    console.error("Error fetching guild:", error);
    return NextResponse.json({ success: false, message: "حدث خطأ في الخادم" });
  }
}
