"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface Guild {
  id: string;
  name: string;
  icon: string | null;
  memberCount: number;
}

export default function DashboardPage() {
  const [guilds, setGuilds] = useState<Guild[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const router = useRouter();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await fetch("/api/user/guilds");
      const data = await res.json();

      if (!data.success) {
        router.push("/");
        return;
      }

      setUser(data.user);
      setGuilds(data.guilds);
    } catch (e) {
      router.push("/");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">جاري التحميل...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold">لوحة التحكم</h1>
            <p className="text-gray-400">مرحباً، {user?.username}</p>
          </div>
          <button onClick={handleLogout} className="btn-danger">
            تسجيل الخروج
          </button>
        </div>

        <h2 className="text-xl font-semibold mb-4">السيرفرات التي تملك فيها صلاحية الإدارة</h2>

        {guilds.length === 0 ? (
          <div className="card text-center py-12">
            <p className="text-gray-400">لا توجد سيرفرات متاحة</p>
            <p className="text-sm text-gray-500 mt-2">تأكد أن البوت موجود في السيرفرات التي تملك فيها صلاحية Administrator</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {guilds.map((guild) => (
              <Link key={guild.id} href={`/dashboard/${guild.id}`}>
                <div className="card hover:bg-discord-dark transition-colors cursor-pointer">
                  <div className="flex items-center gap-4">
                    {guild.icon ? (
                      <img
                        src={guild.icon}
                        alt={guild.name}
                        className="w-16 h-16 rounded-full"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-full bg-discord-blurple flex items-center justify-center text-2xl font-bold">
                        {guild.name.charAt(0)}
                      </div>
                    )}
                    <div>
                      <h3 className="font-semibold text-lg">{guild.name}</h3>
                      <p className="text-gray-400 text-sm">{guild.memberCount} عضو</p>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
