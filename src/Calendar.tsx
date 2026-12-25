import React from "react";
import dayjs from "dayjs";
import { type Lesson, type Slot, fmt, today, week, time, hm } from "./common";
export function Calendar({
  start,
  days,
  lessons,
  slots,
  edit,
  org,
  pick,
  month,
}: {
  start: dayjs.Dayjs;
  days: number;
  lessons: Lesson[];
  slots: Slot[];
  edit: (x: Partial<Lesson>) => void;
  org: boolean;
  pick: (s: string) => void;
  month: number;
}) {
  const dates = Array.from({ length: days }, (_, i) =>
    fmt(start.add(i, "day")),
  );
  const all = org ? [...lessons, ...slots] : lessons;
  const first = Math.min(
      8,
      ...all.map((x) => Math.floor(time(x.start_at) / 60)),
    ),
    last = Math.max(21, ...all.map((x) => Math.ceil(time(x.end_at) / 60)));
  const hours = Array.from({ length: last - first }, (_, i) => first + i);
  const color = (x: Lesson) =>
    x.kind === "private" ? "gray" : !x.org ? "purple" : "blue";
  if (days > 7)
    return (
      <div className="scroll">
        <div className="month">
          {week.map((d) => (
            <center key={d}>周{d}</center>
          ))}
          {dates.map((d) => (
            <button
              key={d}
              className={`${dayjs(d).month() !== month ? "fade" : ""} ${today() === d ? "current" : ""}`}
              onClick={() => pick(d)}
            >
              <strong>{Number(d.slice(-2))}</strong>
              {lessons
                .filter((x) => x.day === d)
                .slice(0, 3)
                .map((x) => (
                  <span className={color(x)} key={x.id}>
                    {x.start_at} {x.title}
                  </span>
                ))}
              {lessons.filter((x) => x.day === d).length > 3 && (
                <small>查看全部</small>
              )}
              {org && slots.some((x) => x.day === d) && (
                <small>有开放时段</small>
              )}
            </button>
          ))}
        </div>
      </div>
    );
  return (
    <div className="scroll">
      <div
        className={"grid " + (days === 1 ? "daily" : "")}
        style={{ gridTemplateColumns: `58px repeat(${days}, minmax(0,1fr))` }}
      >
        <div className="head">
          <small>GMT+8</small>
        </div>
        {dates.map((d) => (
          <button
            className={"head " + (today() === d ? "current" : "")}
            key={d}
            onClick={() => pick(d)}
          >
            周{week[(dayjs(d).day() + 6) % 7]} <b>{Number(d.slice(-2))}</b>
          </button>
        ))}
        <div>
          {hours.map((h) => (
            <div className="hour" key={h}>
              {hm(h * 60)}
            </div>
          ))}
        </div>
        {dates.map((d) => (
          <div key={d} className={"col " + (d === today() ? "current" : "")}>
            {hours.map((h) => (
              <button
                key={h}
                className="cell"
                title={org ? "仅开放时段可预约" : `${d} ${hm(h * 60)} 添加日程`}
                disabled={org}
                onClick={() =>
                  edit({
                    day: d,
                    start_at: hm(h * 60),
                    end_at: hm(Math.min(1439, h * 60 + 60)),
                  })
                }
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  const l = lessons.find(
                    (x) => x.id === e.dataTransfer.getData("text/plain"),
                  );
                  if (l && !org) {
                    const s = h * 60 + (time(l.start_at) % 60);
                    edit({
                      ...l,
                      day: d,
                      start_at: hm(s),
                      end_at: hm(
                        Math.min(1439, s + time(l.end_at) - time(l.start_at)),
                      ),
                    });
                  }
                }}
              />
            ))}
            {all
              .filter((x) => x.day === d)
              .map((x) => {
                const l = x as Lesson;
                const open = !l.id;
                const height = (time(x.end_at) - time(x.start_at)) * 0.98;
                return (
                  <button
                    key={l.id || x.start_at}
                    title={`${l.title || "开放"} ${x.start_at}–${x.end_at} ${l.place || ""}`}
                    draggable={!org}
                    onDragStart={(e) =>
                      e.dataTransfer.setData("text/plain", l.id)
                    }
                    className={"event " + (open ? "available" : color(l))}
                    style={{
                      top: time(x.start_at) - first * 60 + 1,
                      height: Math.max(4, height - 1),
                      padding: height < 40 ? "1px 5px" : "7px",
                    }}
                    onClick={() =>
                      edit(
                        open
                          ? {
                              ...x,
                              end_at: hm(
                                Math.min(time(x.end_at), time(x.start_at) + 60),
                              ),
                            }
                          : x,
                      )
                    }
                  >
                    <strong>{l.title || "可预约"}</strong>
                    {height > 37 && (
                      <small>
                        {x.start_at}–{x.end_at}
                      </small>
                    )}
                    {height > 70 && (
                      <small>{l.organization || l.place || ""}</small>
                    )}
                    {height > 94 && l.organization && <small>{l.place}</small>}
                  </button>
                );
              })}
          </div>
        ))}
      </div>
    </div>
  );
}
