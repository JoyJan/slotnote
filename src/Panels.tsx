import React, { useState, useRef, useEffect } from "react";
import {
  X,
  Sparkles,
  ArrowUp,
  Trash2,
  Clock,
  ShieldCheck,
  Building2,
} from "lucide-react";
import dayjs from "dayjs";
import {
  api,
  today,
  week,
  fmt,
  type Lesson,
  type Info,
  type User,
} from "./common";
export function Editor({
  initial,
  u,
  teacher,
  close,
  done,
}: {
  initial: Partial<Lesson>;
  u: User;
  teacher: string;
  close: () => void;
  done: (s: string, msg: string) => void;
}) {
  const org = u.role === "org",
    locked = org && !!initial.id;
  const [x, set] = useState({
    day: today(),
    title: "",
    kind: "lesson",
    place: "",
    org: null,
    repeat: 1,
    start_at: "09:00",
    end_at: "10:00",
    ...initial,
    teacher,
  });
  const [busy, wait] = useState(false),
    [err, warn] = useState("");
  function input(name: keyof typeof x, type = "text", required = true) {
    return (
      <input
        type={type}
        required={required}
        value={String(x[name] ?? "")}
        onChange={(e) => set({ ...x, [name]: e.target.value })}
        maxLength={name === "place" ? 100 : 80}
      />
    );
  }
  async function submit(cancel = false) {
    if (cancel && !confirm(`确认取消 ${initial.day} 的「${initial.title}」？`))
      return;
    wait(true);
    warn("");
    try {
      await api(
        cancel ? "decide" : "save",
        cancel
          ? { ...initial, action: "cancel" }
          : { ...x, org: x.kind === "private" ? null : x.org },
      );
      done(
        x.day,
        cancel
          ? "课程已取消"
          : org
            ? "预约已提交，等待老师确认"
            : `已保存 ${x.repeat} 条日程`,
      );
    } catch (e: any) {
      warn(e.message);
      wait(false);
    }
  }
  return (
    <div className="overlay">
      <form
        role="dialog"
        aria-modal="true"
        className="panel editor"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="row">
          <h2>
            {locked
              ? "课程详情"
              : org
                ? "申请预约"
                : initial.id
                  ? "调整日程"
                  : "新建日程"}
          </h2>
          <button type="button" onClick={close} aria-label="关闭">
            <X />
          </button>
        </div>
        <fieldset disabled={locked || busy}>
          {!org && (
            <div className="tabs">
              {["lesson", "private"].map((k, i) => (
                <button
                  key={k}
                  type="button"
                  className={x.kind === k ? "active" : ""}
                  onClick={() => set({ ...x, kind: k })}
                >
                  {i ? "私人占用" : "课程"}
                </button>
              ))}
            </div>
          )}
          <label>
            {x.kind === "private" ? "事项" : "课程名称"}
            {input("title")}
          </label>
          {!org && x.kind === "lesson" && (
            <label>
              所属机构
              <select
                value={x.org || ""}
                onChange={(e) => set({ ...x, org: e.target.value || null })}
              >
                <option value="">个人授课 · 不共享详情</option>
                {u.contacts.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
                {x.org && !u.contacts.some((o) => o.id === x.org) && (
                  <option value={x.org}>已解除授权，请重新选择</option>
                )}
              </select>
            </label>
          )}
          <label>日期{input("day", "date")}</label>
          <div className="pair">
            <label>开始时间{input("start_at", "time")}</label>
            <label>结束时间{input("end_at", "time")}</label>
          </div>
          <label>上课地点 / 备注（可选）{input("place", "text", false)}</label>
          {!org && !x.id && (
            <label>
              每周重复次数（含本次，最多 52 次）
              <input
                type="number"
                min={1}
                max={52}
                required
                value={x.repeat || ""}
                onChange={(e) => set({ ...x, repeat: +e.target.value })}
              />
              {x.repeat > 1 && (
                <small>
                  最后一次：{fmt(dayjs(x.day).add((x.repeat - 1) * 7, "day"))} ·
                  遇冲突整批不写入
                </small>
              )}
            </label>
          )}
        </fieldset>
        {err && <div className="error">{err}</div>}
        {!locked && (
          <div className="row">
            {x.id ? (
              <button
                className="danger"
                disabled={busy}
                type="button"
                onClick={() => submit(true)}
              >
                <Trash2 size={16} />
                取消本节
              </button>
            ) : (
              <small>北京时间</small>
            )}
            <button className="primary" disabled={busy}>
              {org ? "提交申请" : "确认保存"}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
export function Chat({
  teacher,
  ai,
  edit,
  close,
}: {
  teacher: string;
  ai: boolean;
  edit: (l: Lesson) => void;
  close: () => void;
}) {
  const [list, set] = useState<
      { role: string; content: string; plan?: Lesson; cancel?: Lesson }[]
    >([]),
    [text, type] = useState(""),
    [busy, wait] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [list, busy]);
  async function send(v: string) {
    if (!v.trim() || busy) return;
    wait(true);
    type("");
    set((a) => [...a, { role: "user", content: v }]);
    try {
      const r = await api("chat", {
        teacher,
        text: v,
        history: list
          .slice(-8)
          .map((x) => ({ role: x.role, content: x.content.slice(0, 2400) })),
      });
      set((a) => [
        ...a,
        {
          role: "assistant",
          content: r.answer,
          plan: r.plan,
          cancel: r.cancel,
        },
      ]);
    } catch (e: any) {
      set((a) => [...a, { role: "assistant", content: e.message }]);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="overlay drawer">
      <div className="chat">
        <div className="row">
          <div className="line">
            <span className="icon purple">
              <Sparkles />
            </span>
            <div>
              <h2>课序助手</h2>
              <small>
                {ai ? "DeepSeek · 已配置" : "本地查询 · 未配置密钥"}
              </small>
            </div>
          </div>
          <button aria-label="关闭" onClick={close}>
            <X />
          </button>
        </div>
        <div className="history" ref={ref}>
          <p>
            我可以帮你查课表、找空闲时段。
            {ai
              ? "调课与录课会先生成草案，由你确认提交。"
              : "配置 DeepSeek 后可以用自然语言录课、调课。"}
          </p>
          {list.map((m, i) => {
            const p = m.cancel || m.plan;
            return (
              <div key={i} className={"bubble " + m.role}>
                {m.content}
                {p && (
                  <div className="draft">
                    {p.title}
                    <br />
                    {p.day} · {p.start_at}–{p.end_at}
                    <button
                      className="primary"
                      onClick={() => {
                        edit(p);
                        close();
                      }}
                    >
                      {m.cancel ? "查看并选择取消本节" : "核对草案"}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
          {busy && <p>正在核对日程…</p>}
        </div>
        <div className="line wrap">
          {["今天的课表", "下周哪些时间空闲？"].map((s) => (
            <button
              disabled={busy}
              className="outline"
              key={s}
              onClick={() => send(s)}
            >
              {s}
            </button>
          ))}
        </div>
        <form
          className="field"
          onSubmit={(e) => {
            e.preventDefault();
            send(text);
          }}
        >
          <input
            value={text}
            placeholder="输入你的问题…"
            autoFocus
            maxLength={1500}
            onChange={(e) => type(e.target.value)}
          />
          <button
            aria-label="发送"
            className="primary"
            disabled={busy || !text.trim()}
          >
            <ArrowUp />
          </button>
        </form>
        <small>
          以实时课表为准。
          {ai
            ? "对话与相关课表信息会发送至 DeepSeek。"
            : "本地模式不会向模型发送数据。"}
        </small>
      </div>
    </div>
  );
}
export function Settings({
  data,
  u,
  run,
}: {
  data: Info;
  u: User;
  run: (p: string, b: object) => void;
}) {
  const t = data.teacher;
  const [days, set] = useState(t.weekdays);
  return (
    <div className="two">
      <section className="panel pad">
        <h2>
          <Clock /> 开放预约时间
        </h2>
        <p>机构只能在这些时段申请预约。录课和私人占用会自动扣除。</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run("hours", {
              ...Object.fromEntries(new FormData(e.currentTarget)),
              weekdays: days,
            });
          }}
        >
          <div className="line wrap">
            {week.map((w, i) => (
              <button
                type="button"
                className={days.includes(String(i + 1)) ? "primary" : "outline"}
                key={w}
                onClick={() =>
                  set(
                    days.includes(String(i + 1))
                      ? days.replace(String(i + 1), "")
                      : days + (i + 1),
                  )
                }
              >
                {w}
              </button>
            ))}
          </div>
          <div className="pair">
            <label>
              开放
              <input type="time" name="opens" required defaultValue={t.opens} />
            </label>
            <label>
              截止
              <input
                type="time"
                name="closes"
                required
                defaultValue={t.closes}
              />
            </label>
          </div>
          <button className="primary">保存开放时间</button>
        </form>
      </section>
      <section className="panel pad">
        <h2>
          <Building2 /> 合作机构
        </h2>
        <p>用已注册的机构邮箱授权。请先在线下核实对方身份。</p>
        {!u.demo ? (
          <form
            className="line"
            onSubmit={(e) => {
              e.preventDefault();
              const email = new FormData(e.currentTarget).get("email");
              if (
                confirm(
                  `确认授权 ${email} 查看开放时间及该机构课程并提交预约？`,
                )
              )
                run("link", { email });
            }}
          >
            <input
              type="email"
              name="email"
              placeholder="机构账号邮箱"
              required
            />
            <button className="primary">授权</button>
          </form>
        ) : (
          <p>演示账号不关联正式机构。</p>
        )}
        {u.contacts.map((o) => (
          <div key={o.id} className="row item">
            <div>
              {o.name}
              <small>{o.email}</small>
            </div>
            {!u.demo && (
              <button
                className="danger"
                onClick={() =>
                  confirm(
                    "解除授权后，该机构无法继续查询或预约，已有课程保留。",
                  ) && run("link", { remove: o.id })
                }
              >
                解除授权
              </button>
            )}
          </div>
        ))}
        <p className="line">
          <ShieldCheck /> 私人安排和其他机构课程详情不会共享。
        </p>
      </section>
    </div>
  );
}
