export function initHigoInteractions(callbacks = {}) {
  (() => {
    const doc = document;
    const root = doc.documentElement;
    const href = '';
    const moving = root.classList.contains("motion");
    const all = (selector, scope) =>
      Array.prototype.slice.call((scope || doc).querySelectorAll(selector));
    const wait = (ms) => new Promise((done) => setTimeout(done, ms));

    let readied = false;
    const ready = () => {
      if (readied) return;
      readied = true;
      root.classList.add("is-ready");
    };
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(ready);
    setTimeout(ready, 900);

    const hero = doc.querySelector("[data-hero]");

    // Milestones: drag, swipe or tap to spin, then trigger registration.
    const status = doc.querySelector("[data-status]");
    const announce = (text) => {
      if (status) status.textContent = text;
    };
    const threshold = 80;
    let active = null;
    const setStone = (stone, x, y, angle, blur) => {
      const spin = stone.querySelector(".spin");
      spin.style.transform =
        "translate(" + x + "px, " + y + "px) rotateY(" + angle + "deg)";
      spin.style.filter = blur > 0 ? "blur(" + blur + "px)" : "";
    };
    const hintFor = (stone) =>
      stone.closest(".plant").parentElement.querySelector("[data-hint]");
    const hint = (stone, text) => {
      const label = hintFor(stone);
      if (label) label.textContent = text;
    };
    const resetStone = (stone) => {
      cancelAnimationFrame(stone.frame || 0);
      clearTimeout(stone.handoff || 0);
      stone.spinning = false;
      stone.classList.remove("is-pulling", "is-ready-to-go", "is-spinning");
      hint(stone, stone.dataset.hintText);
      setStone(stone, 0, 0, 0, 0);
    };
    const open = (stone) => {
      if (callbacks.onRegister) {
        callbacks.onRegister();
        return;
      }
      setTimeout(() => resetStone(stone), 2000);
    };
    const spin = (stone, pull) => {
      if (stone.spinning) return;
      stone.spinning = true;
      stone.classList.remove("is-pulling", "is-ready-to-go");
      stone.classList.add("is-spinning");
      hint(stone, "Welcome to voiceOK…");
      if (!moving) {
        open(stone);
        return;
      }
      let last = performance.now();
      let angle = (Math.min(pull, threshold) / threshold) * 60;
      let speed = 240;
      const step = (now) => {
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        speed = Math.min(speed * (1 + 2.6 * dt), 5400);
        angle += speed * dt;
        setStone(stone, 0, 0, angle, (speed - 1800) / 900);
        if (stone.spinning) stone.frame = requestAnimationFrame(step);
      };
      stone.frame = requestAnimationFrame(step);
      stone.handoff = setTimeout(() => open(stone), 1500);
    };
    all("[data-stone]").forEach((stone) => {
      stone.dataset.hintText = (
        (hintFor(stone) || {}).textContent || ""
      ).trim();
      stone.addEventListener("pointerdown", (event) => {
        if (stone.spinning) return;
        active = {
          dragged: false,
          pull: 0,
          x: event.clientX,
          y: event.clientY,
        };
        stone.setPointerCapture(event.pointerId);
      });
      stone.addEventListener("pointermove", (event) => {
        if (!active) return;
        const dx = event.clientX - active.x;
        const dy = event.clientY - active.y;
        active.pull = Math.hypot(dx, dy);
        if (active.pull > 6) active.dragged = true;
        const follow =
          active.pull > 0 ? Math.min(active.pull * 0.45, 110) / active.pull : 0;
        stone.classList.toggle("is-pulling", active.pull > 6);
        stone.classList.toggle("is-ready-to-go", active.pull >= threshold);
        hint(
          stone,
          active.pull >= threshold ? "Let go to say hi" : stone.dataset.hintText
        );
        setStone(
          stone,
          dx * follow,
          dy * follow,
          (Math.min(active.pull, threshold) / threshold) * 60,
          0
        );
      });
      const release = () => {
        if (!active) return;
        const done = active;
        active = null;
        stone.suppressClick = done.dragged;
        if (done.pull >= threshold) spin(stone, done.pull);
        else if (done.dragged) resetStone(stone);
      };
      stone.addEventListener("pointerup", release);
      stone.addEventListener("pointercancel", release);
      stone.addEventListener("click", () => {
        if (stone.suppressClick) {
          stone.suppressClick = false;
          return;
        }
        spin(stone, 0);
      });
    });
    addEventListener("pageshow", () => all("[data-stone]").forEach(resetStone));
    doc.addEventListener("visibilitychange", () => {
      if (doc.visibilityState === "visible") {
        setTimeout(() => all("[data-stone]").forEach(resetStone), 400);
      }
    });

    if (!("IntersectionObserver" in window)) return;

    // Odometer: km left to handsfree, counted down by the section in view.
    const odo = all("[data-odo]");
    let km = "7";
    const setKm = (next) => {
      if (next === km) return;
      km = next;
      odo.forEach((node) => {
        node.textContent = next;
        node.classList.remove("tick");
        void node.offsetWidth;
        node.classList.add("tick");
      });
      all("[data-odo-text]").forEach((node) => {
        node.textContent =
          next === "0" ? "Handsfree Ready!" : next + " km to handsfree";
      });
    };
    // Sections can overlap (the first chapter rides up over the hero), so
    // the odometer reads the deepest section crossing the middle band.
    const stretches = all("[data-km]");
    const live = new Set();
    const kmWatch = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) live.add(entry.target);
          else live.delete(entry.target);
        });
        const deepest = stretches.filter((node) => live.has(node)).pop();
        if (deepest) setKm(deepest.dataset.km);
      },
      { rootMargin: "-48% 0px -48% 0px" }
    );
    stretches.forEach((section) => kmWatch.observe(section));

    // Nav and the mobile call-to-action bar.
    const nav = doc.querySelector("[data-nav]");
    const ctas = all("[data-cta]").filter(
      (node) => !node.closest("[data-dock]")
    );
    const seen = new Set();
    let pastHero = false;
    const dock = () => {
      root.classList.toggle("dock-on", pastHero && seen.size === 0);
    };
    new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.target === hero) {
            pastHero = !entry.isIntersecting;
            if (nav) nav.classList.toggle("is-solid", pastHero);
          } else if (entry.isIntersecting) seen.add(entry.target);
          else seen.delete(entry.target);
        });
        dock();
      },
      { rootMargin: "-72px 0px -20% 0px" }
    ).observe(hero);
    const ctaWatch = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) seen.add(entry.target);
        else seen.delete(entry.target);
      });
      dock();
    });
    ctas
      .filter((node) => !node.closest("[data-nav]"))
      .forEach((node) => ctaWatch.observe(node));
    const top = doc.querySelector("[data-top]");
    if (nav && top) {
      new IntersectionObserver((entries) => {
        nav.classList.toggle("is-scrolled", !entries[0].isIntersecting);
      }).observe(top);
    }

    // Demos play once, the first time they come into view.
    const players = {
      chat: async (figure) => {
        const log = figure.querySelector(".chat-log");
        const typing = doc.createElement("li");
        typing.className = "typing";
        typing.setAttribute("aria-hidden", "true");
        typing.innerHTML = "<span></span><span></span><span></span>";
        for (const message of all(".msg", log)) {
          if (message.classList.contains("higo")) {
            message.appendChild(typing);
            await wait(900);
            typing.remove();
          } else {
            await wait(450);
          }
          message.classList.add("is-shown");
          await wait(message.querySelector(".jobs") ? 1100 : 350);
        }
      },
      check: async (figure) => {
        const booth = figure.querySelector(".booth");
        for (const row of all(".lead", figure)) {
          row.classList.add("is-scanning");
          booth.classList.remove("is-open");
          await wait(520);
          row.classList.remove("is-scanning");
          row.classList.add("is-checked");
          booth.classList.toggle(
            "is-open",
            row.classList.contains("is-passed")
          );
          await wait(560);
        }
        booth.classList.remove("is-open");
        figure.querySelector(".sign-windows").classList.add("is-lit");
      },
      draft: async (figure) => {
        const body = figure.querySelector("[data-draft-body]");
        const text = body.value;
        let stop = false;
        const skip = () => {
          stop = true;
        };
        body.addEventListener("focus", skip, { once: true });
        body.value = "";
        body.classList.add("is-typing");
        await wait(300);
        for (let index = 0; index <= text.length && !stop; index += 2) {
          body.value = text.slice(0, index);
          await wait(text[index] === "\n" ? 90 : 14);
        }
        body.value = text;
        body.classList.remove("is-typing");
      },
    };
    const playWatch = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          playWatch.unobserve(entry.target);
          entry.target.classList.add("is-playing");
          const play = players[entry.target.dataset.play];
          const finish = () => entry.target.classList.add("is-played");
          if (moving && play) play(entry.target).then(finish);
          else finish();
        });
      },
      { threshold: 0.35 }
    );
    all("[data-play]").forEach((figure) => playWatch.observe(figure));

    // Profile preview: the sign reads back what Higo would search for.
    const form = doc.querySelector("[data-profile]");
    const kindText = {
      both: "Internships or full-time",
      "full-time": "Full-time roles",
      internships: "Internships",
    };
    const whereText = {
      any: "Anywhere",
      hybrid: "Hybrid",
      "on-site": "On-site",
      remote: "Remote",
    };
    const years = (value) => {
      if (value === 0) return "Fresher";
      if (value === 10) return "10+ years";
      return value === 1 ? "1 year" : value + " years";
    };
    const readProfile = () => {
      const data = new FormData(form);
      const picked = data.getAll("role");
      const experience = years(Number(data.get("experience")));
      const set = (name, text) => {
        const node = doc.querySelector("[data-sign='" + name + "']");
        if (node.textContent === text) return;
        node.textContent = text;
        node.classList.remove("flip");
        void node.offsetWidth;
        node.classList.add("flip");
      };
      set("roles", picked.length ? picked.join(", ") : "Any role");
      set("kind", kindText[data.get("kind")]);
      set("where", whereText[data.get("where")]);
      set("experience", experience);
      doc.querySelector("[data-experience-label]").textContent = experience;
      const range = form.querySelector(".odometer-range");
      range.style.setProperty("--fill", (Number(range.value) / 10) * 100 + "%");
    };
    if (form) {
      form.addEventListener("input", readProfile);
      form.addEventListener("submit", (event) => event.preventDefault());
      readProfile();
    }

    // Draft demo: the copy and mail buttons really work.
    const draft = doc.querySelector("[data-draft]");
    if (draft) {
      const subject = draft.querySelector("#demo-subject");
      const body = draft.querySelector("[data-draft-body]");
      const mail = draft.querySelector("[data-mailto]");
      const copy = draft.querySelector("[data-copy]");
      const refresh = () => {
        mail.href =
          "mailto:" +
          encodeURIComponent(draft.querySelector("#demo-to").value) +
          "?subject=" +
          encodeURIComponent(subject.value) +
          "&body=" +
          encodeURIComponent(body.value);
      };
      draft.addEventListener("input", refresh);
      mail.addEventListener("focus", refresh);
      mail.addEventListener("pointerdown", refresh);
      copy.addEventListener("click", () => {
        const text = "Subject: " + subject.value + "\n\n" + body.value;
        const done = () => {
          copy.textContent = "Copied";
          setTimeout(() => {
            copy.textContent = "Copy email";
          }, 1800);
        };
        if (navigator.clipboard)
          navigator.clipboard.writeText(text).then(done, done);
      });
    }
  })();

}
