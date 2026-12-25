import React, { useState } from "react";
import {
  ArrowRight,
  GraduationCap,
  Building2,
  CalendarCheck2,
  LockKeyhole,
  Mail,
  UserRound,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
dayjs.extend(utc);
export const today = () => dayjs.utc().utcOffset(480).format("YYYY-MM-DD");
export const fmt = (d: dayjs.Dayjs) => d.format("YYYY-MM-DD");
export const mon = (d: dayjs.Dayjs) => d.subtract((d.day() + 6) % 7, "day");
export const week = "一二三四五六日".split("");
export const time = (v: string) =>
  Number(v.slice(0, 2)) * 60 + Number(v.slice(-2));
export const hm = (n: number) =>
  String(Math.floor(n / 60)).padStart(2, "0") +
  ":" +
  String(n % 60).padStart(2, "0");
export type Person = { id: string; name: string; email: string };
export type User = Person & {
  role: "teacher" | "org";
  demo: boolean;
  contacts: Person[];
};
export type Slot = { day: string; start_at: string; end_at: string };
export type Lesson = Slot & {
  title: string;
  org: string | null;
  organization?: string;
  id: string;
  version: number;
  teacher: string;
  kind: "lesson" | "private";
  place: string;
  status: string;
  repeat?: number;
};
export type Info = {
  lessons: Lesson[];
  slots: Slot[];
  requests: Lesson[];
  teacher: Person & { opens: string; closes: string; weekdays: string };
};
export const API = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
const KEY = "slotnote-token";
export const getToken = () => (API ? sessionStorage.getItem(KEY) : null);
export const setToken = (v: string | null) =>
  v ? sessionStorage.setItem(KEY, v) : sessionStorage.removeItem(KEY);
export async function api(path: string, data?: unknown) {
  const cross = !!API;
  const auth = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "X-Slot": "1",
    ...(auth ? { Authorization: "Bearer " + auth } : {}),
  };
  const r = await fetch(
    API + "/api/" + path,
    data
      ? { method: "POST", credentials: "include", headers, body: JSON.stringify(data) }
      : { credentials: "include", ...(auth ? { headers } : {}) },
  );
  const v = await r.json();
  if (!r.ok) {
    if (r.status === 401 && !["me", "auth"].includes(path)) location.reload();
    throw Error(v.message || "服务不可用");
  }
  return v;
}
export function Brand() {
  return (
    <div className="brand">
      <span>
        <CalendarCheck2 size={23} />
      </span>
      课序 <small>Slotnote</small>
    </div>
  );
}
export function Login({ demo }: { demo: boolean }) {
  const [signup, reg] = useState(false),
    [role, set] = useState("teacher"),
    [err, warn] = useState(""),
    [busy, wait] = useState(false);
  async function enter(body: object) {
    wait(true);
    warn("");
    try {
      const res = await api("auth", body);
      if (res.token) setToken(res.token);
      location.reload();
    } catch (e: any) {
      warn(e.message);
      wait(false);
    }
  }
  return (
    <div className="login">
      <section className="cover">
        <Brand />
        <div>
          <div className="kicker">
            <span /> TEACHING WORKSPACE
          </div>
          <h1>
            一张课表，
            <br />
            <em>连起每个课堂。</em>
          </h1>
          <p>统一管理授课日程，只向合作机构开放可约时间。</p>
          <div className="sample">
            <div className="row">
              <strong>本周课程</strong>
              <small>周视图</small>
            </div>
            <div className="example">
              {week.map((v, i) => (
                <div key={i}>
                  {v}
                  {[
                    [0, 2, 1],
                    [1, 1, 2],
                    [2, 3, 1],
                    [3, 2, 2],
                    [4, 1, 1],
                    [5, 3, 2],
                    [0, 4, 2],
                    [4, 4, 2],
                  ]
                    .filter((a) => a[0] === i)
                    .map((a) => (
                      <b
                        key={a[1]}
                        style={{
                          top: 26 + a[1] * 23,
                          height: a[2] * 19,
                          background: ["#57a3ff", "#47d8c2", "#b29aff"][
                            (a[0] + a[1]) % 3
                          ],
                        }}
                      />
                    ))}
                </div>
              ))}
            </div>
            <div className="float">
              <Sparkles size={17} /> 已找到 3 个可约时段
            </div>
          </div>
        </div>
        <small>教师工作台　 /　 机构协作</small>
      </section>
      <section className="sign">
        <div>
          <div className="mobile">
            <Brand />
          </div>
          <h1>{signup ? "创建账号" : "欢迎回来"}</h1>
          <p>
            {signup
              ? "选择你的身份，建立独立的工作空间。"
              : "登录课序，查看课程与预约安排。"}
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              enter({
                ...Object.fromEntries(new FormData(e.currentTarget)),
                register: signup,
                role,
              });
            }}
          >
            {signup && (
              <>
                <div className="tabs">
                  {["teacher", "org"].map((v, i) => (
                    <button
                      type="button"
                      key={v}
                      className={role === v ? "active" : ""}
                      onClick={() => set(v)}
                    >
                      {i ? "教培机构" : "授课老师"}
                    </button>
                  ))}
                </div>
                <label>
                  {role === "org" ? "机构名称" : "姓名"}
                  <div className="field">
                    <UserRound />
                    <input
                      required
                      name="name"
                      maxLength={36}
                      placeholder="请输入名称"
                    />
                  </div>
                </label>
              </>
            )}
            <label>
              邮箱
              <div className="field">
                <Mail />
                <input
                  name="email"
                  type="email"
                  placeholder="name@example.com"
                  required
                  autoComplete="email"
                />
              </div>
            </label>
            <label>
              密码
              <div className="field">
                <LockKeyhole />
                <input
                  name="password"
                  type="password"
                  minLength={8}
                  maxLength={128}
                  placeholder="至少 8 位字符"
                  autoComplete={signup ? "new-password" : "current-password"}
                  required
                />
              </div>
            </label>
            {err && <div className="error">{err}</div>}
            <button disabled={busy} className="primary big">
              {busy ? "正在进入…" : signup ? "注册并进入" : "登录"}
              <ArrowRight size={17} />
            </button>
          </form>
          <center>
            {signup ? "已有账号？" : "还没有账号？"}
            <button
              className="text"
              onClick={() => {
                reg(!signup);
                warn("");
              }}
            >
              {signup ? "返回登录" : "立即注册"}
            </button>
          </center>
          {demo && !signup && (
            <>
              <div className="sep">本地演示 · 无需注册</div>
              <div className="quick">
                {[GraduationCap, Building2].map((Icon, i) => (
                  <button
                    key={i}
                    disabled={busy}
                    onClick={() => enter({ demo: i ? "org" : "teacher" })}
                  >
                    <span>
                      <Icon size={21} />
                    </span>
                    <div>
                      {i ? "机构体验" : "老师体验"}
                      <small>{i ? "查课与预约" : "录入与调课"}</small>
                    </div>
                    <ChevronRight size={15} />
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
