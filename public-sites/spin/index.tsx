// Spin adapts QuinntyneBrown/ride-one • MIT License • Copyright (c) 2026 Quinntyne Brown
// Independent project, not affiliated with or endorsed by Echelon Fitness or GCN.
import React, { useEffect, useRef, useState } from "react";
import {
  Activity,
  Bluetooth,
  Bike,
  Play,
  Pause,
  Flag,
  Mountain,
  Video,
  Trophy,
  ArrowRight,
} from "lucide-react";
import { Coast } from "../../frontend/projects/components/spin/Coast";
import {
  plan,
  duration,
  title,
  estimate,
  scale,
  pair,
  records,
  save,
  type Sample,
} from "../../frontend/projects/components/spin/ride";
export {
  plan,
  estimate,
  scale,
  mapLevel,
  decode,
} from "../../frontend/projects/components/spin/ride";
export const pages = {
  home: "home",
  class: "class",
  ride: "ride",
  done: "done",
};
const license = `MIT License

Copyright (c) 2026 Quinntyne Brown

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`;
const names = ["Connect Bike", "The Class", "Class Ride", "Class Done"];
const clock = (seconds: number) =>
  [Math.floor(seconds / 60), seconds % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
const label = (kind: string) => kind[0].toUpperCase() + kind.slice(1);
function interval(second: number) {
  return plan.find((s) => s.end > second) ?? plan[plan.length - 1];
}
const blank = { seconds: 0, joules: 0, meters: 0, on: 0 };
function Profile({ second }: { second: number }) {
  return (
    <div className="profile" aria-label="Class resistance profile" role="img">
      {plan.map((s) => (
        <i
          key={s.end}
          style={{ flex: s.duration, height: s.level * 4 + "%" }}
          data-kind={s.kind}
          aria-current={interval(second) === s}
        />
      ))}
    </div>
  );
}
function metrics(
  sample: Sample,
  sim: boolean,
  seconds: number,
  intensity: number,
) {
  const segment = interval(seconds);
  const level = scale(segment.level, intensity);
  const rpm = sim
    ? segment.rpm + Math.round(3 * Math.sin(seconds / 4))
    : (sample.cadence ?? 0);
  const speed = sim ? rpm * 0.32 : (sample.speed ?? 0);
  const power = sim
    ? estimate(rpm, level)
    : (sample.power ?? estimate(rpm, level));
  const target = estimate(segment.rpm, level);
  return {
    level,
    rpm,
    speed,
    power,
    target,
    on: Math.abs(power - target) <= target * 0.1,
  };
}

export default function App({ start = "home" }) {
  // A route never starts hardware or creates a result without rider action.
  const [screen, show] = useState(
    start === "class" ? 1 : start === "done" ? 3 : 0,
  );
  const [status, setStatus] = useState("ready");
  const [sim, simulate] = useState(true);
  const [course, setCourse] = useState(false);
  const [intensity, adjust] = useState(5);
  const [ride, update] = useState(blank);
  const [sample, read] = useState<Sample>({});
  const [record, remember] = useState<ReturnType<typeof records>>();
  const [warning, warn] = useState("");
  const [media, setMedia] = useState("");
  const [still, reduce] = useState(true);
  const player = useRef<HTMLMediaElement | null>(null);
  const bike = useRef<Awaited<ReturnType<typeof pair>> | null>(null);
  const device = useRef<any>();
  const active = useRef(false);
  const mounted = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const timer = useRef(0);
  const previous = useRef(0);
  const started = useRef(false);
  const carry = useRef(0);
  const live = useRef(blank);
  const latest = useRef<Sample>({});
  const value = useRef(5);
  const riding = status === "running",
    lost = status === "lost",
    busy = status === "pairing" || status === "finishing";
  const segment = interval(ride.seconds),
    index = plan.indexOf(segment),
    next = plan[index + 1];
  const m = metrics(sample, sim, ride.seconds, intensity);
  const output = Number((ride.joules / 1000).toFixed(2));

  useEffect(() => {
    mounted.current = true;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const changed = () => reduce(motion.matches);
    changed();
    motion.addEventListener("change", changed);
    try {
      remember(records());
    } catch {}
    if (
      new URLSearchParams(location.search).has("simulate") ||
      start === "ride"
    )
      show(1);
    const leave = () => {
      stop();
      void bike.current?.release();
      bike.current = null;
    };
    const exit = () => {
      leave();
      setMedia("");
      setStatus("ready");
      show(0);
      live.current = blank;
      update(blank);
      carry.current = 0;
      device.current = null;
      simulate(true);
    };
    window.addEventListener("pagehide", exit);
    return () => {
      mounted.current = false;
      leave();
      motion.removeEventListener("change", changed);
      window.removeEventListener("pagehide", exit);
    };
  }, []);
  useEffect(() => {
    heading.current?.focus();
  }, [screen]);
  useEffect(
    () => () => {
      if (media) URL.revokeObjectURL(media);
    },
    [media],
  );
  useEffect(() => {
    const el = player.current;
    if (!el || screen !== 2) return;
    if (!riding) {
      el.pause();
      return;
    }
    el.currentTime = live.current.seconds + carry.current / 1000;
    el.play().catch(() => {
      if (active.current) {
        setMedia("");
        warn("Media unavailable. Continue with the coach or course.");
      }
    });
  }, [riding, screen, media]);
  function stop() {
    if (active.current) carry.current += performance.now() - previous.current;
    active.current = false;
    clearInterval(timer.current);
    player.current?.pause();
    bike.current?.cancel();
  }
  function pause() {
    stop();
    setStatus("paused");
  }
  function run(usingSim = sim) {
    warn("");
    active.current = true;
    setStatus("running");
    const target = () =>
      bike.current?.target(
        scale(interval(live.current.seconds).level, value.current),
      );
    target();
    previous.current = performance.now();
    started.current = true;
    timer.current = window.setInterval(() => {
      if (!active.current) return;
      const now = performance.now();
      carry.current += now - previous.current;
      previous.current = now;
      const before = interval(live.current.seconds);
      while (carry.current >= 1000 && live.current.seconds < duration) {
        carry.current -= 1000;
        const { seconds, joules, meters, on } = live.current;
        const tick = metrics(latest.current, usingSim, seconds, value.current);
        live.current = {
          seconds: seconds + 1,
          joules: joules + Math.max(0, tick.power),
          meters: meters + tick.speed / 3.6,
          on: on + Number(tick.on),
        };
      }
      update(live.current);
      read(latest.current);
      if (live.current.seconds === duration) {
        void finish(false, usingSim);
        return;
      }
      if (interval(live.current.seconds) !== before) target();
      const el = player.current;
      if (
        el &&
        !el.paused &&
        Math.abs(el.currentTime - live.current.seconds) > 1.5
      )
        el.currentTime = live.current.seconds;
    }, 250);
  }
  function useSimulator() {
    latest.current = {};
    read({});
    simulate(true);
    warn("");
    device.current = null;
    if (screen === 2) run(true);
    else {
      setStatus("ready");
      show(1);
    }
  }
  async function connect() {
    setStatus("pairing");
    warn("");
    try {
      latest.current = {};
      const link = await pair(
        (s) => {
          latest.current = s;
        },
        () => {
          stop();
          bike.current = null;
          setStatus("lost");
          warn("Bike disconnected. Check resistance manually.");
        },
        device.current,
      );
      if (!mounted.current) {
        void link.release();
        return;
      }
      bike.current = link;
      device.current = link.device;
      simulate(false);
      read(latest.current);
      if (screen === 2) run(false);
      else {
        show(1);
        setStatus("ready");
      }
    } catch (e) {
      setStatus(screen === 0 ? "ready" : "lost");
      warn(
        e instanceof Error && e.message.startsWith("Web Bluetooth")
          ? e.message
          : "Pairing failed or cancelled. Check your bike and try again.",
      );
    }
  }
  async function finish(discard = false, simulated = sim) {
    stop();
    setStatus("finishing");
    setMedia("");
    const link = bike.current;
    bike.current = null;
    device.current = null;
    const released = link ? await link.release() : simulated || screen === 3;
    let note = released ? "" : "Bike offline. Check resistance manually.";
    if (!discard) {
      try {
        remember(save(Number((live.current.joules / 1000).toFixed(2))));
      } catch {
        note += " Result could not be saved locally";
      }
    }
    warn(note.trim());
    setStatus("ready");
    show(discard ? 0 : 3);
    if (discard) {
      started.current = false;
      live.current = blank;
      update(blank);
      carry.current = 0;
      adjust(5);
      value.current = 5;
      simulate(true);
      read({});
      latest.current = {};
    }
  }
  const intensityControl = (
    <label className="slider">
      Intensity{" "}
      <input
        type="range"
        min="0"
        max="10"
        value={intensity}
        disabled={busy || lost}
        onChange={(e) => {
          const v = Number(e.target.value);
          adjust(v);
          value.current = v;
          if (active.current)
            bike.current?.target(
              scale(interval(live.current.seconds).level, v),
            );
        }}
      />
      <b>{intensity} / 10</b>
    </label>
  );
  const recover = (
    <>
      <button className="primary" onClick={connect}>
        Reconnect
      </button>
      <button onClick={useSimulator}>Switch to simulator</button>
    </>
  );
  const art = (
    <div className="poster">
      <Coast still />
      <span>38°58′ N &nbsp; / &nbsp; IBIZA</span>
    </div>
  );
  return (
    <main className="spin" id="main">
      <header>
        <strong>
          <Activity aria-hidden /> SPIN
        </strong>
        <small>
          {screen === 1 || screen === 2
            ? sim
              ? "Simulator"
              : lost
                ? "Offline"
                : "Bluetooth FTMS"
            : "Indoor cycling"}
        </small>
      </header>
      <div className="step">
        <small>0{screen + 1} / 04</small>
        <h1 ref={heading} tabIndex={-1}>
          {names[screen]}
        </h1>
      </div>
      {warning && <p role="alert">{warning}</p>}
      {busy && (
        <p role="status">
          {status === "pairing"
            ? "Connecting…"
            : "Finishing · easing resistance…"}
        </p>
      )}
      {bike.current?.manual && (
        <p role="status">
          Manual resistance · set the displayed level on your bike.
        </p>
      )}
      {screen === 0 && (
        <section className="split">
          <div>
            <h2>
              Ride into <em>sunset.</em>
            </h2>
            <p>
              One {duration / 60}-minute class.{" "}
              {plan.filter((s) => s.kind === "work").length} efforts. Follow the
              coach or climb the coast of Ibiza.
            </p>
            <div className="actions">
              <button disabled={busy} className="primary" onClick={connect}>
                <Bluetooth />
                Pair bike
              </button>
              <button disabled={busy} onClick={useSimulator}>
                <Bike />
                Use simulator
              </button>
            </div>
            <p className="hint">
              Pairing requires Web Bluetooth over HTTPS or localhost. FTMS
              support and resistance control depend on your browser and bike
              firmware. No compatibility or certification is guaranteed.
            </p>
            {!!record?.rides && (
              <p>
                Last {record.last} kJ · Personal best {record.best} kJ
              </p>
            )}
          </div>
          {art}
        </section>
      )}
      {screen === 1 && (
        <section className="split">
          <div>
            <h2>{title}</h2>
            <p>
              {clock(duration)} · {plan.length} intervals ·{" "}
              {plan.filter((s) => s.kind === "work").length} efforts
            </p>
            <Profile second={0} />
            <div className="actions">
              {["Class Video", "Ibiza Sunset Strip"].map((name, i) => (
                <button
                  key={name}
                  aria-pressed={course === !!i}
                  onClick={() => {
                    setCourse(!!i);
                    setMedia("");
                  }}
                >
                  {i ? <Mountain /> : <Video />}
                  {name}
                </button>
              ))}
            </div>
            <label className="file">
              Optional local {course ? "audio" : "video"}
              <input
                key={String(course)}
                type="file"
                accept={course ? "audio/*" : "video/*"}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  setMedia(f ? URL.createObjectURL(f) : "");
                }}
              />
            </label>
            {intensityControl}
            <div className="actions">
              {!busy &&
                (lost ? (
                  recover
                ) : (
                  <button
                    className="primary"
                    onClick={() => {
                      show(2);
                      run();
                    }}
                  >
                    <Play />
                    Start ride
                  </button>
                ))}
              <button disabled={busy} onClick={() => finish(true)}>
                Back
              </button>
            </div>
          </div>
          {art}
        </section>
      )}
      {screen === 2 && (
        <section>
          <div className="stage">
            {course ? (
              <>
                <Coast
                  still={still}
                  moving={riding}
                  speed={m.speed || m.rpm * 0.32}
                  distance={ride.meters}
                  rise={
                    ((next?.level ?? segment.level) - segment.level) *
                    Math.max(0, 1 - (segment.end - ride.seconds) / 20)
                  }
                />
                {media && (
                  <audio
                    src={media}
                    ref={(el) => {
                      player.current = el;
                    }}
                  />
                )}
              </>
            ) : media ? (
              <video
                ref={(el) => {
                  player.current = el;
                }}
                playsInline
                src={media}
              />
            ) : (
              <div className="coach">
                <Activity size={60} />
                <strong>{segment.rpm} rpm</strong>
                <span>{m.target} W target</span>
              </div>
            )}
            <div className="cue">
              <small>
                {index + 1} / {plan.length}
              </small>
              <b>{label(segment.kind)}</b>
              {clock(segment.end - ride.seconds)} · L{m.level} · {segment.rpm}{" "}
              rpm
            </div>
            <time>
              {clock(ride.seconds)} / {clock(duration)}
            </time>
          </div>
          <Profile second={ride.seconds} />
          <div className="metrics">
            {[
              [m.power, !sim && sample.power == null ? "Est. W" : "Watts"],
              [m.rpm, "rpm"],
              [m.speed.toFixed(1), "km/h"],
              [output, "kJ"],
            ].map(([n, u]) => (
              <div key={u}>
                <b>{n}</b> {u}
              </div>
            ))}
          </div>
          <p>
            {m.on
              ? "On target"
              : m.power < m.target
                ? "Below target"
                : "Above target"}{" "}
            · Aim for {m.target} W{" "}
            {next &&
              " · Next " +
                label(next.kind) +
                " L" +
                scale(next.level, intensity)}
          </p>
          <div className="controls">
            {intensityControl}
            <div className="actions">
              {!busy &&
                (lost ? (
                  recover
                ) : riding ? (
                  <button onClick={pause}>
                    <Pause />
                    Pause
                  </button>
                ) : (
                  <button className="primary" onClick={() => run()}>
                    <Play />
                    Resume
                  </button>
                ))}
              <button disabled={busy} onClick={() => finish()}>
                <Flag />
                Finish
              </button>
              <button disabled={busy} onClick={() => finish(true)}>
                Leave
              </button>
            </div>
          </div>
        </section>
      )}
      {screen === 3 && (
        <section className="split">
          <div>
            <Trophy size={40} />
            <h2>{started.current ? output : (record?.last ?? output)} kJ</h2>
            {!!ride.seconds && (
              <p>
                {clock(ride.seconds)} ridden · {(ride.meters / 1000).toFixed(2)}{" "}
                km · {clock(ride.on)} on target
              </p>
            )}
            <p>
              Personal best {record?.best ?? "—"} kJ · {record?.rides ?? 0}{" "}
              rides
            </p>
            <button className="primary" onClick={() => finish(true)}>
              Ride again
              <ArrowRight />
            </button>
          </div>
          {art}
        </section>
      )}
      <footer>
        Independent adaptation of Telo Ride 1 · Not affiliated with or endorsed
        by Echelon Fitness or GCN.
        <details>
          <summary>MIT License · Copyright (c) 2026 Quinntyne Brown</summary>
          {license}
        </details>
      </footer>
    </main>
  );
}
