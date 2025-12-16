import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { username } = await request.json();

    if (!username) {
      return NextResponse.json({ success: false, message: "يرجى إدخال اسم المستخدم" });
    }

    const { sendVerificationCode } = await import("@/bot/index");
    const result = await sendVerificationCode(username);

    return NextResponse.json(result);
  } catch (error) {
    console.error("Error sending code:", error);
    return NextResponse.json({ success: false, message: "حدث خطأ في الخادم" });
  }
}
