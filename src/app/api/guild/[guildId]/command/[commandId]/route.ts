import { NextRequest, NextResponse } from "next/server";
import { db, sessions, users, commandConfigs } from "@/db";
import { eq, gt, and } from "drizzle-orm";
import { cookies } from "next/headers";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ guildId: string; commandId: string }> }
) {
  try {
    const { guildId, commandId } = await params;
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

    const { getUserGuilds } = await import("@/bot/index");
    const userGuilds = await getUserGuilds(user.discordId);
    const hasAccess = userGuilds.some((g: any) => g.id === guildId);

    if (!hasAccess) {
      return NextResponse.json({ success: false, message: "ليس لديك صلاحية" });
    }

    const updates = await request.json();
    const allowedFields = ["enabled", "alias", "allowedRoles", "allowedUsers", "allowedChannels"];
    const filteredUpdates: any = { updatedAt: new Date() };

    for (const field of allowedFields) {
      if (field in updates) {
        filteredUpdates[field] = updates[field];
      }
    }

    await db.update(commandConfigs)
      .set(filteredUpdates)
      .where(eq(commandConfigs.id, commandId));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error updating command:", error);
    return NextResponse.json({ success: false, message: "حدث خطأ في الخادم" });
  }
}
