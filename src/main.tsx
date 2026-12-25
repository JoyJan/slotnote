import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import dayjs from "dayjs";
import {
  CalendarDays,
  CalendarClock,
  Clock3,
  ClipboardCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Settings2,
  Sparkles,
  ArrowUpRight,
  Download,
  RefreshCw,
  BookOpen,
  ChartColumn,
  Menu,
  X,
  Search,
} from "lucide-react";
import "@fontsource-variable/inter";
import "./style.css";
import {
  api,
  setToken,
  Brand,
  Login,
  today,
  fmt,
  mon,
  time,
  week,
  type User,
  type Info,
  type Lesson,
} from "./common";
import { Calendar } from "./Calendar";
import { Editor, Chat, Settings } from "./Panels";
const hours = (a: Lesson[]) =>
  +(a.reduce((s, x) => s + time(x.end_at) - time(x.start_at), 0) / 60).toFixed(
    2,
  );
function exportFile(a: Lesson[]) {
  const rows = [
    ["日期", "开始", "结束", "课程", "机构", "地点"],
    ...a.map((x) => [
      x.day,
      x.start_at,
      x.end_at,
      x.title,
      x.organization || "",
      x.place,
    ]),
  ];
  const csv = rows
    .map((r) =>
      r
        .map(
          (s) =>
            '"' +
            (/^[\s=+@-]/.test(s) ? "'" : "") +
            s.replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
  );
  link.download = "课序-" + today() + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
function Workspace({ user, ai }: { user: User; ai: boolean }) {
  const [u, setUser] = useState(user),
    org = u.role === "org";
  const [teacher, select] = useState(org ? u.contacts[0]?.id : u.id),
    [page, go] = useState(0),
    [mini, shrink] = useState(false),
    [menu, toggle] = useState(false),
    [chat, ask] = useState(false),
    [edit, open] = useState<Partial<Lesson> | null>(null),
    [msg, notify] = useState(""),
    [data, set] = useState<Info | null>(null),
    [version, reload] = useState(0),
    [err, warn] = useState(""),
    [filter, search] = useState("");
  const [focus, move] = useState(today()),
    [view, mode] = useState(innerWidth < 680 ? 1 : 7);
  const cursor = dayjs(focus);
  const days = page === 2 ? 42 : view;
  const start =
    days === 42
      ? mon(cursor.startOf("month"))
      : days === 7
        ? mon(cursor)
        : cursor;
  const from = fmt(start),
    to = fmt(start.add(days - 1, "day"));
  const refresh = () => reload((x) => x + 1);
  useEffect(() => {
    if (!teacher) return;
    let active = true;
    warn("");
    api(`agenda?teacher=${teacher}&from=${from}&to=${to}`)
      .then((v) => {
        if (active) set(v);
      })
      .catch((e) => {
        if (active) {
          set(null);
          warn(e.message);
        }
      });
    return () => {
      active = false;
    };
  }, [teacher, from, to, version]);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => notify(""), 3500);
    return () => clearTimeout(t);
  }, [msg]);
  useEffect(() => {
    function close(e: KeyboardEvent) {
      if (e.key === "Escape") {
        open(null);
        ask(false);
        toggle(false);
      }
    }
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);
  const run = async (path: string, b: object) => {
    try {
      await api(path, b);
      if (path === "link") setUser(await api("me"));
      refresh();
      notify("已更新");
    } catch (e: any) {
      notify(e.message);
    }
  };
  const nav = org
    ? ["老师课表", "预约记录", "课时统计"]
    : ["我的课表", "预约管理", "课时统计", "机构与时段"];
  const icons = [CalendarDays, ClipboardCheck, ChartColumn, Settings2];
  const pending =
    data?.requests.filter((x) => x.status === "pending").length || 0;
  const lessons = (data?.lessons || []).filter(
    (l) =>
      (days !== 42 || l.day.slice(0, 7) === focus.slice(0, 7)) &&
      [l.title, l.organization, l.place]
        .join(" ")
        .toLowerCase()
        .includes(filter.trim().toLowerCase()),
  );
  const courses = lessons.filter((l) => l.kind === "lesson");
  const next = dayjs.utc().utcOffset(480).add(1, "minute");
  const slots = (data?.slots || [])
    .filter(
      (l) =>
        (days !== 42 || l.day.slice(0, 7) === focus.slice(0, 7)) &&
        l.day + " " + l.end_at > next.format("YYYY-MM-DD HH:mm"),
    )
    .map((l) =>
      l.day === fmt(next) && l.start_at < next.format("HH:mm")
        ? { ...l, start_at: next.format("HH:mm") }
        : l,
    );
  const step = (n: number) =>
    move(
      fmt(days === 42 ? cursor.add(n, "month") : cursor.add(n * days, "day")),
    );
  const pick = (s: string) => {
    mode(1);
    move(s);
    go(0);
  };
  const period = days === 42 ? "本月" : days === 7 ? "本周" : "当日";
  const title =
    days === 42
      ? cursor.format("YYYY 年 M 月")
      : days === 1
        ? cursor.format("M 月 D 日") + " 周" + week[(cursor.day() + 6) % 7]
        : start.format("M 月 D 日") +
          " – " +
          start.add(6, "day").format("M 月 D 日");
  const bar = (
    <div className="row toolbar">
      <div className="line wrap">
        <div className="line arrows">
          <button aria-label="上一期" onClick={() => step(-1)}>
            <ChevronLeft />
          </button>
          <button aria-label="下一期" onClick={() => step(1)}>
            <ChevronRight />
          </button>
        </div>
        <h2>{title}</h2>
        <button className="outline" onClick={() => move(today())}>
          今天
        </button>
      </div>
      <div className="line wrap">
        <input
          className="date"
          type="date"
          aria-label="跳至日期"
          value={focus}
          onChange={(e) => {
            if (e.target.value) move(e.target.value);
          }}
        />
        {page === 0 && (
          <div className="tabs">
            {[1, 7, 42].map((v, i) => (
              <button
                key={v}
                className={days === v ? "active" : ""}
                onClick={() => mode(v)}
              >
                {["日", "周", "月"][i]}
              </button>
            ))}
          </div>
        )}
        <button
          title="导出当前视图 CSV"
          aria-label="导出"
          onClick={() => exportFile(lessons)}
        >
          <Download />
        </button>
      </div>
    </div>
  );
  return (
    <div className={"shell " + (mini ? "mini " : "") + (menu ? "menu" : "")}>
      {menu && <div className="scrim" onClick={() => toggle(false)} />}
      <aside>
        <div className="row">
          <Brand />
          <button
            title="折叠侧栏"
            className="desktop"
            onClick={() => shrink(!mini)}
          >
            {mini ? <PanelLeftOpen /> : <PanelLeftClose />}
          </button>
          <button className="mobile" onClick={() => toggle(false)}>
            <X />
          </button>
        </div>
        <div className="profile line">
          <span className="avatar">{u.name[0]}</span>
          <div>
            <strong>{u.name}</strong>
            <small>
              {org ? "机构工作台" : "教师工作台"}
              {u.demo ? " · 演示" : ""}
            </small>
          </div>
        </div>
        <small className="navlabel">工作空间</small>
        <nav>
          {nav.map((n, i) => {
            const Icon = icons[i];
            return (
              <button
                key={n}
                title={n}
                className={page === i ? "selected" : ""}
                onClick={() => {
                  go(i);
                  toggle(false);
                  search("");
                  refresh();
                }}
              >
                <Icon />
                <span>{n}</span>
                {i === 1 && pending > 0 && <b>{pending}</b>}
              </button>
            );
          })}
        </nav>
        <div className="grow" />
        <button
          className="assistant"
          disabled={!teacher}
          title="课序助手"
          onClick={() => {
            toggle(false);
            ask(true);
          }}
        >
          <Sparkles />
          <span>
            课序助手<small>{ai ? "DeepSeek" : "本地查询模式"}</small>
          </span>
          <ArrowUpRight size={16} />
        </button>
        <button
          className="logout"
          title="退出登录"
          onClick={async () => {
            await api("logout", {});
            setToken(null);
            location.reload();
          }}
        >
          <LogOut />
          <span>退出登录</span>
        </button>
      </aside>
      <main>
        <header className="row">
          <div className="line">
            <button className="mobile" onClick={() => toggle(true)}>
              <Menu />
            </button>
            <div>
              <h1>{nav[page]}</h1>
              <small>
                {org
                  ? "仅展示当前机构的课程和老师开放的时段。"
                  : page === 0
                    ? "管理授课日程与私人时间。所有时间均为北京时间。"
                    : u.name + " · 教师工作台"}
              </small>
            </div>
          </div>
          <div className="line wrap">
            {org && u.contacts.length > 0 && (
              <select
                value={teacher}
                onChange={(e) => {
                  set(null);
                  select(e.target.value);
                }}
              >
                {u.contacts.map((c) => (
                  <option value={c.id} key={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
            <button
              className="outline"
              title="刷新"
              onClick={() => location.reload()}
            >
              <RefreshCw size={16} />
            </button>
            <button
              className="outline ai"
              disabled={!teacher}
              onClick={() => ask(true)}
            >
              <Sparkles size={17} />
              问助手
            </button>
            <button
              className="primary"
              disabled={!teacher}
              onClick={() => open({ day: focus })}
            >
              <Plus size={18} />
              {org ? "申请预约" : "新建日程"}
            </button>
          </div>
        </header>
        {!teacher ? (
          <section className="panel pad">
            <h2>等待老师授权</h2>
            <p>
              请将机构账号 {u.email}{" "}
              发给老师，让老师在「机构与时段」中完成授权，然后刷新页面。
            </p>
          </section>
        ) : err ? (
          <div className="error">{err}</div>
        ) : !data ? (
          <p>正在读取课表…</p>
        ) : (
          <>
            {page === 0 && (
              <>
                <div className="metrics">
                  {[BookOpen, Clock3, CalendarClock, ClipboardCheck].map(
                    (Icon, i) => (
                      <button
                        className="panel metric"
                        key={i}
                        onClick={() => {
                          if (i === 3) go(1);
                          else if (i === 2) {
                            if (org) ask(true);
                            else go(3);
                          } else go(2);
                        }}
                      >
                        <span
                          className={
                            "icon " + ["blue", "purple", "teal", "gold"][i]
                          }
                        >
                          <Icon />
                        </span>
                        <div>
                          <small>
                            {
                              [
                                period + "课程",
                                period + "授课时长",
                                "开放时段",
                                "待确认预约",
                              ][i]
                            }
                          </small>
                          <b>
                            {
                              [
                                courses.length,
                                hours(courses),
                                slots.length,
                                pending,
                              ][i]
                            }
                          </b>{" "}
                          <small>{["节", "小时", "段", "条"][i]}</small>
                        </div>
                      </button>
                    ),
                  )}
                </div>
                <section className="panel calendar">
                  {bar}
                  <div className="row legend">
                    <div className="line wrap">
                      {org ? (
                        <>
                          <span className="dot blue" />
                          机构课程
                          <span className="dot teal" />
                          可预约
                        </>
                      ) : (
                        <>
                          <span className="dot blue" />
                          机构授课
                          <span className="dot purple" />
                          个人授课
                          <span className="dot gray" />
                          私人占用
                        </>
                      )}
                    </div>
                    <div className="line search">
                      <Search size={14} />
                      <input
                        value={filter}
                        placeholder="搜索当前课表"
                        onChange={(e) => search(e.target.value)}
                      />
                    </div>
                  </div>
                  <Calendar
                    start={start}
                    days={days}
                    month={cursor.month()}
                    lessons={lessons}
                    slots={slots}
                    edit={open}
                    org={org}
                    pick={pick}
                  />
                </section>
                <p>
                  {org
                    ? "点击开放时段提交预约，须经老师确认后生效。"
                    : "点击空白时段录入，点击课程编辑，或将课程拖至空白时段后确认。"}
                </p>
              </>
            )}
            {page === 1 && (
              <section className="panel pad">
                <h2>预约记录</h2>
                <p>待确认的预约不会占用课表。确认时将再次检查冲突。</p>
                {!data.requests.length && <p>暂无预约</p>}
                {data.requests.map((l) => (
                  <div className="row item" key={l.id}>
                    <div>
                      <strong>
                        {l.title} · {l.organization}
                      </strong>
                      <small>
                        {l.day}　{l.start_at}–{l.end_at}　{l.place}
                      </small>
                    </div>
                    {l.status === "pending" && !org ? (
                      <div className="line">
                        <button
                          className="outline"
                          onClick={() =>
                            run("decide", { ...l, action: "decline" })
                          }
                        >
                          拒绝
                        </button>
                        <button
                          className="primary"
                          onClick={() =>
                            run("decide", { ...l, action: "approve" })
                          }
                        >
                          确认排课
                        </button>
                      </div>
                    ) : (
                      <span>
                        {l.status === "active"
                          ? "已确认"
                          : l.status === "declined"
                            ? "未通过"
                            : "待确认"}
                      </span>
                    )}
                  </div>
                ))}
              </section>
            )}
            {page === 2 && (
              <section className="panel pad">
                {bar}
                <h2>
                  {courses.length} 节课程 · {hours(courses)} 小时
                </h2>
                <p>按排课时长计算，含未来课程，不计私人占用。</p>
                {[
                  ...new Set(courses.map((l) => l.organization || "个人授课")),
                ].map((n) => {
                  const a = courses.filter(
                    (l) => (l.organization || "个人授课") === n,
                  );
                  return (
                    <div key={n} className="item">
                      <div className="row">
                        <strong>{n}</strong>
                        {a.length} 节 · {hours(a)} 小时
                      </div>
                      <progress max={hours(courses)} value={hours(a)} />
                    </div>
                  );
                })}
                {courses.map((l) => (
                  <button
                    className="row item"
                    key={l.id}
                    onClick={() => open(l)}
                  >
                    <span>
                      {l.day}　{l.title}
                    </span>
                    {l.start_at}–{l.end_at}
                  </button>
                ))}
              </section>
            )}
            {page === 3 && <Settings u={u} data={data} run={run} />}
          </>
        )}
      </main>
      {chat && (
        <Chat ai={ai} teacher={teacher} edit={open} close={() => ask(false)} />
      )}
      {edit && (
        <Editor
          u={u}
          teacher={teacher}
          initial={edit}
          close={() => open(null)}
          done={(d, m) => {
            open(null);
            move(d);
            search("");
            refresh();
            notify(m);
          }}
        />
      )}
      {msg && (
        <div role="status" className="toast">
          {msg}
        </div>
      )}
    </div>
  );
}
const root = createRoot(document.getElementById("root")!);
Promise.all([api("health"), api("me").catch(() => null)])
  .then(([health, user]) =>
    root.render(
      user ? (
        <Workspace user={user} ai={health.ai} />
      ) : (
        <Login demo={health.demo} />
      ),
    ),
  )
  .catch(() => root.render(<p>连接失败，请检查后端服务并刷新。</p>));
