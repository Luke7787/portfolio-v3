import { useEffect, useRef, useState, type MouseEvent } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { bindHighLineReveal } from "../animation/highLineReveal.ts";
import {
  bindSectionReveal,
  type RevealSpec,
} from "../animation/sectionReveal.ts";

const projects = [
  {
    category: "Product / Scheduling",
    title: "Showroom Booking",
    description:
      "Book a private showroom visit, choose open times, and manage every appointment from the admin dashboard.",
    image: "/projects/showroom-booking.webp",
    position: "center top",
    liveUrl: "https://showroom-appointment-scheduler.onrender.com/",
    githubUrl: "https://github.com/Luke7787/showroom-appointment-scheduler",
  },
  {
    category: "Product / Inventory",
    title: "Inventory Platform",
    description:
      "View, add, and edit inventory items through a responsive app built with React, Node.js, and MongoDB.",
    image: "/projects/inventory-platform.webp",
    liveUrl: "https://delightful-wave-0026bfa0f.7.azurestaticapps.net",
    githubUrl: "https://github.com/Luke7787/ImmaculateInventors",
  },
  {
    category: "Product / Messaging",
    title: "Real-Time Chat",
    description:
      "Live messaging with accounts, online status, image sharing, and conversation history that persists across sessions.",
    image: "/projects/real-time-chat.webp",
    liveUrl: "https://chat-app-7v3r.onrender.com/login",
    githubUrl: "https://github.com/Luke7787/chat-app",
  },
  {
    category: "Systems / Network",
    title: "Server & Client",
    description:
      "A concurrent web server in C that implements a subset of HTTP and handles multiple clients at once.",
    image: "/projects/server-client.webp",
    githubUrl: "https://github.com/Luke7787/Server-and-Client",
  },
  {
    category: "Web / Event",
    title: "Wedding Site",
    description:
      "A wedding site where guests can follow the story and RSVP with their email, with responses saved to the database.",
    image: "/projects/wedding-site.webp",
    position: "center top",
    liveUrl: "https://luke-and-gizelle-wedding.onrender.com/",
    githubUrl: "https://github.com/Luke7787/wedding-website",
  },
  {
    category: "Game / Interface",
    title: "Blackjack",
    description:
      "A JavaScript blackjack game with traditional rules, split and double-down options, accurate payouts, and a responsive interface.",
    image: "/projects/blackjack.webp",
    liveUrl: "https://luke7787.github.io/Blackjack/",
    githubUrl: "https://github.com/Luke7787/Blackjack",
  },
  {
    category: "In Development",
    title: "Coming Soon",
    description: "A new project is in progress. Check back soon.",
  },
] as const;

const slideEase = [0.16, 1, 0.3, 1] as const;

const photoVariants = {
  enter: (direction: number) => ({ x: direction > 0 ? "100%" : "-100%" }),
  center: { x: "0%" },
  exit: (direction: number) => ({ x: direction > 0 ? "-100%" : "100%" }),
};

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function MacBookFrame() {
  return (
    <svg
      className="macbook__frame"
      viewBox="0 0 1000 650"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient
          id="macbook-edge"
          x1="64"
          y1="6"
          x2="936"
          y2="586"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.6" />
          <stop offset="0.13" stopColor="#FFFFFF" stopOpacity="0.13" />
          <stop offset="0.45" stopColor="#FFFFFF" stopOpacity="0.04" />
          <stop offset="0.8" stopColor="#000000" stopOpacity="0.3" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0.3" />
        </linearGradient>
        <linearGradient
          id="macbook-bezel"
          x1="500"
          y1="11"
          x2="500"
          y2="581"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.045" />
          <stop offset="0.15" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="0.94" stopColor="#000000" stopOpacity="0" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0.035" />
        </linearGradient>
        <linearGradient
          id="macbook-base"
          x1="500"
          y1="582"
          x2="500"
          y2="630"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.13" />
          <stop offset="0.33" stopColor="#FFFFFF" stopOpacity="0.025" />
          <stop offset="0.38" stopColor="#FFFFFF" stopOpacity="0.21" />
          <stop offset="0.48" stopColor="#FFFFFF" stopOpacity="0.075" />
          <stop offset="0.68" stopColor="#000000" stopOpacity="0.15" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.66" />
        </linearGradient>
        <linearGradient
          id="macbook-front"
          x1="6"
          y1="607"
          x2="994"
          y2="607"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#000000" stopOpacity="0.65" />
          <stop offset="0.045" stopColor="#FFFFFF" stopOpacity="0.24" />
          <stop offset="0.14" stopColor="#FFFFFF" stopOpacity="0.02" />
          <stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.1" />
          <stop offset="0.86" stopColor="#FFFFFF" stopOpacity="0.02" />
          <stop offset="0.955" stopColor="#FFFFFF" stopOpacity="0.24" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.65" />
        </linearGradient>
        <linearGradient
          id="macbook-scoop"
          x1="500"
          y1="600"
          x2="500"
          y2="612"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#000000" stopOpacity="0.72" />
          <stop offset="0.5" stopColor="#000000" stopOpacity="0.32" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0.08" />
        </linearGradient>
        <linearGradient
          id="macbook-glass"
          x1="100"
          y1="24"
          x2="780"
          y2="567"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.72" />
          <stop offset="0.42" stopColor="#FFFFFF" stopOpacity="0.1" />
          <stop offset="0.63" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="macbook-lens">
          <stop offset="0" stopColor="#234555" />
          <stop offset="0.48" stopColor="#10212C" />
          <stop offset="0.8" stopColor="#05080D" />
          <stop offset="1" stopColor="#1B1E24" />
        </radialGradient>
      </defs>
      <path
        d="M87 6H913Q936 6 936 29V574Q936 586 924 586H76Q64 586 64 574V29Q64 6 87 6Z M92 24H908Q918 24 918 34V557Q918 567 908 567H92Q82 567 82 557V34Q82 24 92 24Z"
        fill="rgb(41, 42, 45)"
        fillRule="evenodd"
      />
      <path
        d="M87 6H913Q936 6 936 29V574Q936 586 924 586H76Q64 586 64 574V29Q64 6 87 6Z M92 24H908Q918 24 918 34V557Q918 567 908 567H92Q82 567 82 557V34Q82 24 92 24Z"
        fill="url(#macbook-edge)"
        fillRule="evenodd"
      />
      <path
        d="M88 11H912Q931 11 931 30V575Q931 581 925 581H75Q69 581 69 575V30Q69 11 88 11Z M92 24H908Q918 24 918 34V557Q918 567 908 567H92Q82 567 82 557V34Q82 24 92 24Z"
        fill="rgb(8, 9, 11)"
        fillRule="evenodd"
      />
      <path
        d="M88 11H912Q931 11 931 30V575Q931 581 925 581H75Q69 581 69 575V30Q69 11 88 11Z M92 24H908Q918 24 918 34V557Q918 567 908 567H92Q82 567 82 557V34Q82 24 92 24Z"
        fill="url(#macbook-bezel)"
        fillRule="evenodd"
      />
      <path
        d="M65 572V29Q65 7 87 7H913Q935 7 935 29V572"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.22"
        strokeWidth="0.8"
      />
      <path
        d="M70 571V30Q70 12 88 12H912Q930 12 930 30V571"
        fill="none"
        stroke="#000000"
        strokeOpacity="0.8"
        strokeWidth="1.2"
      />
      <rect
        x="81.6"
        y="23.6"
        width="836.8"
        height="543.8"
        rx="10.4"
        fill="none"
        stroke="#000000"
        strokeOpacity="0.9"
        strokeWidth="0.8"
      />
      <rect
        x="82"
        y="24"
        width="836"
        height="543"
        rx="10"
        fill="url(#macbook-glass)"
        opacity="0.06"
      />
      <path
        d="M448 23H552V35Q552 44 543 44H457Q448 44 448 35Z"
        fill="rgb(8, 9, 11)"
      />
      <circle cx="500" cy="31.5" r="3.6" fill="#030405" />
      <circle cx="500" cy="31.5" r="2.5" fill="url(#macbook-lens)" />
      <circle cx="499.4" cy="30.8" r="0.55" fill="#91ACBA" opacity="0.4" />
      <path
        d="M64 582H936L990 596Q994 597 994 602V608Q975 628 943 630H57Q25 628 6 608V602Q6 597 10 596Z"
        fill="rgb(41, 42, 45)"
      />
      <path
        d="M64 582H936L990 596Q994 597 994 602V608Q975 628 943 630H57Q25 628 6 608V602Q6 597 10 596Z"
        fill="url(#macbook-base)"
      />
      <path d="M75 582H925L941 587H59Z" fill="#000000" opacity="0.4" />
      <path
        d="M72 584H928"
        stroke="#FFFFFF"
        strokeOpacity="0.075"
        strokeWidth="0.7"
      />
      <path
        d="M6 602H994V608Q975 628 943 630H57Q25 628 6 608Z"
        fill="url(#macbook-front)"
      />
      <path
        d="M11 600H428M572 600H989"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.23"
        strokeWidth="0.9"
      />
      <path
        d="M428 600H572L567 606Q565 612 556 612H444Q435 612 433 606Z"
        fill="url(#macbook-scoop)"
      />
      <path
        d="M434 607Q436 612 444 612H556Q564 612 566 607"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.17"
        strokeWidth="0.7"
      />
      <path
        d="M34 621Q47 627 60 628H940Q953 627 966 621"
        fill="none"
        stroke="#000000"
        strokeOpacity="0.55"
        strokeWidth="1.2"
      />
    </svg>
  );
}

function ArrowIcon({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      style={flip ? { transform: "rotate(180deg)" } : undefined}
    >
      <path
        d="M4 12H20M14 6L20 12L14 18"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ExternalLinkIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M9 3H13V7M13 3L7 9"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M11 9V12.25C11 12.6642 10.6642 13 10.25 13H3.75C3.33579 13 3 12.6642 3 12.25V5.75C3 5.33579 3.33579 5 3.75 5H7"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ArrowUpRightIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4.5 11.5L11.5 4.5M11.5 4.5H5.5M11.5 4.5V10.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function GithubMarkIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
    </svg>
  );
}

/**
 * LIVE SITE — Magnetic pull + cursor-tracking radial spotlight + diagonal arrow lift
 */
function LiveSiteButton({
  href,
  reducedMotion,
}: {
  href: string;
  reducedMotion: boolean | null;
}) {
  const ref = useRef<HTMLAnchorElement>(null);
  const [hovered, setHovered] = useState(false);
  const [spot, setSpot] = useState({ x: 50, y: 50 });

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 260, damping: 18, mass: 0.5 });
  const springY = useSpring(y, { stiffness: 260, damping: 18, mass: 0.5 });

  function handleMouseMove(e: MouseEvent<HTMLAnchorElement>) {
    if (reducedMotion || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    const relY = e.clientY - rect.top;
    x.set((relX - rect.width / 2) * 0.22);
    y.set((relY - rect.height / 2) * 0.28);
    setSpot({ x: (relX / rect.width) * 100, y: (relY / rect.height) * 100 });
  }

  function handleMouseLeave() {
    setHovered(false);
    x.set(0);
    y.set(0);
  }

  return (
    <motion.a
      ref={ref}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      style={{
        x: reducedMotion ? 0 : springX,
        y: reducedMotion ? 0 : springY,
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        gap: "8px",
        padding: "10px 18px",
        borderRadius: "999px",
        overflow: "hidden",
        background: "#ffffff",
        color: "#0b0b0c",
        fontSize: "0.875rem",
        fontWeight: 600,
        textDecoration: "none",
        letterSpacing: "-0.01em",
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onFocus={() => setHovered(true)}
      onBlur={handleMouseLeave}
      whileTap={reducedMotion ? undefined : { scale: 0.96 }}
    >
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          opacity: hovered ? 1 : 0,
          transition: "opacity 220ms ease",
          background: `radial-gradient(circle at ${spot.x}% ${spot.y}%, rgba(10, 102, 194, 0.28), transparent 65%)`,
        }}
      />
      <span style={{ position: "relative", zIndex: 1 }}>Live site</span>
      <span
        style={{
          position: "relative",
          zIndex: 1,
          display: "inline-flex",
          width: 14,
          height: 14,
          overflow: "hidden",
        }}
      >
        <motion.span
          style={{ display: "inline-flex" }}
          animate={
            hovered && !reducedMotion
              ? { x: 14, y: -14, opacity: 0 }
              : { x: 0, y: 0, opacity: 1 }
          }
          transition={{ duration: 0.22, ease: slideEase }}
        >
          <ArrowUpRightIcon />
        </motion.span>
        <motion.span
          style={{ position: "absolute", inset: 0, display: "inline-flex" }}
          initial={{ x: -14, y: 14, opacity: 0 }}
          animate={
            hovered && !reducedMotion
              ? { x: 0, y: 0, opacity: 1 }
              : { x: -14, y: 14, opacity: 0 }
          }
          transition={{ duration: 0.22, ease: slideEase }}
        >
          <ArrowUpRightIcon />
        </motion.span>
      </span>
    </motion.a>
  );
}

/**
 * GITHUB — Magnetic pull + cursor-tracking radial spotlight
 */
function GithubButton({
  href,
  reducedMotion,
}: {
  href: string;
  reducedMotion: boolean | null;
}) {
  const ref = useRef<HTMLAnchorElement>(null);
  const [hovered, setHovered] = useState(false);
  const [spot, setSpot] = useState({ x: 50, y: 50 });

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 260, damping: 18, mass: 0.5 });
  const springY = useSpring(y, { stiffness: 260, damping: 18, mass: 0.5 });

  function handleMouseMove(e: MouseEvent<HTMLAnchorElement>) {
    if (reducedMotion || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    const relY = e.clientY - rect.top;
    x.set((relX - rect.width / 2) * 0.22);
    y.set((relY - rect.height / 2) * 0.28);
    setSpot({ x: (relX / rect.width) * 100, y: (relY / rect.height) * 100 });
  }

  function handleMouseLeave() {
    setHovered(false);
    x.set(0);
    y.set(0);
  }

  return (
    <motion.a
      ref={ref}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      style={{
        x: reducedMotion ? 0 : springX,
        y: reducedMotion ? 0 : springY,
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        gap: "8px",
        padding: "10px 18px",
        borderRadius: "999px",
        overflow: "hidden",
        background: "#ffffff",
        color: "#0b0b0c",
        fontSize: "0.875rem",
        fontWeight: 600,
        textDecoration: "none",
        letterSpacing: "-0.01em",
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onFocus={() => setHovered(true)}
      onBlur={handleMouseLeave}
      whileTap={reducedMotion ? undefined : { scale: 0.96 }}
    >
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          opacity: hovered ? 1 : 0,
          transition: "opacity 220ms ease",
          background: `radial-gradient(circle at ${spot.x}% ${spot.y}%, rgba(10, 102, 194, 0.28), transparent 65%)`,
        }}
      />
      <span style={{ position: "relative", zIndex: 1 }}>GitHub</span>
      <span
        style={{
          position: "relative",
          zIndex: 1,
          display: "inline-flex",
          alignItems: "center",
        }}
      >
        <GithubMarkIcon />
      </span>
    </motion.a>
  );
}

/**
 * ARROW BUTTON — Matches the white pill buttons with subtle spotlight & nudge
 */
function ProjectArrowButton({
  direction,
  onClick,
  reducedMotion,
}: {
  direction: "prev" | "next";
  onClick: () => void;
  reducedMotion: boolean | null;
}) {
  const [hovered, setHovered] = useState(false);
  const isPrev = direction === "prev";

  return (
    <motion.button
      type="button"
      aria-label={isPrev ? "Previous project" : "Next project"}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      whileTap={reducedMotion ? undefined : { scale: 0.92 }}
      style={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: 42,
        height: 42,
        borderRadius: "999px",
        border: "none",
        background: "#ffffff",
        color: "#0b0b0c",
        cursor: "pointer",
        overflow: "hidden",
        padding: 0,
      }}
    >
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          opacity: hovered ? 1 : 0,
          transition: "opacity 220ms ease",
          background:
            "radial-gradient(circle at center, rgba(10, 102, 194, 0.28), transparent 70%)",
          pointerEvents: "none",
        }}
      />
      <motion.span
        style={{ position: "relative", zIndex: 1, display: "inline-flex" }}
        animate={hovered && !reducedMotion ? { x: isPrev ? -3 : 3 } : { x: 0 }}
        transition={{ duration: 0.2, ease: slideEase }}
      >
        <ArrowIcon flip={isPrev} />
      </motion.span>
    </motion.button>
  );
}

function ProjectsSection() {
  const reducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const macbookRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const highLineCleanups = useRef<Array<() => void>>([]);
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const project = projects[index];
  const projectScreenLink =
    "liveUrl" in project
      ? { href: project.liveUrl, label: "Open live site" }
      : "githubUrl" in project
        ? { href: project.githubUrl, label: "View on GitHub" }
        : undefined;
  const count = projects.length;
  const motionDuration = reducedMotion ? 0 : 0.85;

  function show(next: number, travel: number) {
    const normalized = (next + count) % count;
    if (normalized === index) return;
    setDirection(travel);
    setIndex(normalized);
  }

  function step(travel: number) {
    show(index + travel, travel);
  }

  function choose(next: number) {
    if (next === index) return;
    const forward = (next - index + count) % count;
    const backward = (index - next + count) % count;
    show(next, forward <= backward ? 1 : -1);
  }

  useEffect(() => {
    const section = sectionRef.current;
    const macbook = macbookRef.current;
    if (!section || !macbook) return;

    const pieces: RevealSpec[] = [];
    const header = section.querySelector<HTMLElement>(
      ".project-showcase__header",
    );
    const stage = section.querySelector<HTMLElement>(
      ".project-showcase__stage",
    );
    if (header) pieces.push({ node: header, offset: 0, rise: 18 });
    if (stage)
      pieces.push({ node: stage, offset: 0.08, rise: 24, scale: 0.98 });
    if (!pieces.length)
      pieces.push({ node: macbook, offset: 0, rise: 28, scale: 0.9 });

    return bindSectionReveal(section, pieces);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    highLineCleanups.current.push(bindHighLineReveal(section));
  }, [index]);

  useEffect(() => {
    return () => {
      highLineCleanups.current.forEach((cleanup) => cleanup());
      highLineCleanups.current = [];
    };
  }, []);

  useEffect(() => {
    const rail = railRef.current;
    const button = rail?.querySelector<HTMLButtonElement>(
      '[aria-current="true"]',
    );
    if (!rail || !button) return;
    const railRect = rail.getBoundingClientRect();
    const buttonRect = button.getBoundingClientRect();
    if (buttonRect.left < railRect.left) {
      rail.scrollBy({
        left: buttonRect.left - railRect.left,
        behavior: reducedMotion ? "auto" : "smooth",
      });
    } else if (buttonRect.right > railRect.right) {
      rail.scrollBy({
        left: buttonRect.right - railRect.right,
        behavior: reducedMotion ? "auto" : "smooth",
      });
    }
  }, [index, reducedMotion]);

  return (
    <section
      ref={sectionRef}
      id="projects"
      className="project-showcase"
      aria-roledescription="carousel"
      aria-labelledby="projects-title"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") {
          event.preventDefault();
          step(1);
        } else if (event.key === "ArrowLeft") {
          event.preventDefault();
          step(-1);
        }
      }}
    >
      <div className="project-showcase__layout">
        <header className="project-showcase__header">
          <h2
            id="projects-title"
            className="project-showcase__title"
            aria-label="Designed. Developed. Deployed."
            data-high-line=""
          >
            <span className="high-line project-showcase__title-line project-showcase__title-line--designed">
              Designed.
              <span className="high-line-reveal" aria-hidden="true" />
            </span>
            <span className="high-line project-showcase__title-line project-showcase__title-line--developed">
              Developed.
              <span className="high-line-reveal" aria-hidden="true" />
            </span>
            <span className="high-line project-showcase__title-line project-showcase__title-line--deployed">
              <span className="project-showcase__title-accent">Deployed.</span>
              <span className="high-line-reveal" aria-hidden="true" />
            </span>
          </h2>
        </header>
        <div className="project-showcase__stage">
          <div className="macbook" ref={macbookRef}>
            <div className="macbook__shadow" aria-hidden="true" />
            <div className="macbook__screen">
              <AnimatePresence initial={false} custom={direction}>
                {"image" in project ? (
                  <motion.div
                    key={project.title}
                    className={`macbook__photo-frame${
                      project.title === "Showroom Booking"
                        ? " macbook__photo-frame--zoomed"
                        : project.title === "Inventory Platform"
                          ? " macbook__photo-frame--inventory"
                          : project.title === "Real-Time Chat"
                            ? " macbook__photo-frame--chat"
                            : project.title === "Wedding Site" ||
                                project.title === "Blackjack"
                              ? " macbook__photo-frame--wedding"
                              : ""
                    }`}
                    custom={direction}
                    variants={photoVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: motionDuration, ease: slideEase }}
                  >
                    {projectScreenLink ? (
                      <a
                        className="macbook__live-link"
                        href={projectScreenLink.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${projectScreenLink.label}: ${project.title} (opens in a new tab)`}
                      >
                        <img
                          className="macbook__photo"
                          src={project.image}
                          alt=""
                          draggable={false}
                          style={{
                            objectPosition:
                              "position" in project
                                ? project.position
                                : "center",
                          }}
                        />
                        <span className="macbook__link-hint" aria-hidden="true">
                          <span>{projectScreenLink.label}</span>
                          <ExternalLinkIcon />
                        </span>
                      </a>
                    ) : (
                      <img
                        className="macbook__photo"
                        src={project.image}
                        alt=""
                        draggable={false}
                        style={{
                          objectPosition:
                            "position" in project ? project.position : "center",
                        }}
                      />
                    )}
                  </motion.div>
                ) : (
                  <motion.div
                    key={project.title}
                    className="macbook__placeholder"
                    custom={direction}
                    variants={photoVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: motionDuration, ease: slideEase }}
                  >
                    <span>IN DEVELOPMENT</span>
                    <strong>A new project is taking shape.</strong>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <MacBookFrame />
          </div>

          <div className="project-detail">
            <div className="project-copy">
              <p className="project-copy__category">
                <span className="high-line" data-high-line="">
                  {project.category}
                  <span className="high-line-reveal" aria-hidden="true" />
                </span>
              </p>
              <p className="project-copy__title">
                <span className="high-line" data-high-line="">
                  {project.title}
                  <span className="high-line-reveal" aria-hidden="true" />
                </span>
              </p>
              <p className="project-copy__description">
                <span className="high-line" data-high-line="">
                  {project.description}
                  <span className="high-line-reveal" aria-hidden="true" />
                </span>
              </p>
              {("liveUrl" in project || "githubUrl" in project) && (
                <div
                  className="project-copy__links"
                  style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}
                >
                  {"liveUrl" in project && (
                    <LiveSiteButton
                      href={project.liveUrl}
                      reducedMotion={reducedMotion}
                    />
                  )}
                  {"githubUrl" in project && (
                    <GithubButton
                      href={project.githubUrl}
                      reducedMotion={reducedMotion}
                    />
                  )}
                </div>
              )}
            </div>

            <div
              className="project-controls"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
              }}
            >
              <div
                className="project-controls__arrows"
                style={{ display: "inline-flex", gap: "8px" }}
              >
                <ProjectArrowButton
                  direction="prev"
                  onClick={() => step(-1)}
                  reducedMotion={reducedMotion}
                />
                <ProjectArrowButton
                  direction="next"
                  onClick={() => step(1)}
                  reducedMotion={reducedMotion}
                />
              </div>
              <p
                className="project-count"
                aria-hidden="true"
                style={{
                  margin: 0,
                  fontVariantNumeric: "tabular-nums",
                  letterSpacing: "0.04em",
                  fontSize: "0.875rem",
                  fontWeight: 600,
                }}
              >
                <span className="high-line" data-high-line="">
                  <span className="project-count__current">
                    {pad(index + 1)}
                  </span>
                  <span
                    className="project-count__slash"
                    style={{ margin: "0 4px", opacity: 0.4 }}
                  >
                    /
                  </span>
                  <span
                    className="project-count__total"
                    style={{ opacity: 0.5 }}
                  >
                    {pad(count)}
                  </span>
                  <span className="high-line-reveal" aria-hidden="true" />
                </span>
              </p>
            </div>
            <div className="project-progress" aria-hidden="true">
              <span
                className="project-progress__fill"
                style={{ transform: `scaleX(${(index + 1) / count})` }}
              />
            </div>
          </div>

          <div
            className="project-rail"
            ref={railRef}
            data-thumbnail-rail
            data-high-line=""
          >
            {projects.map((item, itemIndex) => {
              const selected = itemIndex === index;
              return (
                <motion.button
                  key={item.title}
                  type="button"
                  className="project-thumb"
                  aria-label={`Show project ${itemIndex + 1}: ${item.title}`}
                  aria-current={selected ? "true" : undefined}
                  onClick={() => choose(itemIndex)}
                  whileHover={reducedMotion ? undefined : { y: -2 }}
                  whileTap={reducedMotion ? undefined : { scale: 0.98 }}
                  transition={{ duration: 0.2, ease: slideEase }}
                  style={{
                    opacity: selected ? 1 : 0.52,
                    transition: "opacity 240ms cubic-bezier(0.16, 1, 0.3, 1)",
                    background: "transparent",
                    border: "none",
                    padding: 0,
                    cursor: "pointer",
                    textAlign: "left",
                  }}
                >
                  <span
                    className="project-thumb__media"
                    style={{
                      display: "block",
                      borderRadius: "10px",
                      overflow: "hidden",
                      outline: selected
                        ? "1.5px solid var(--deployed-color, #0A66C2)"
                        : "1px solid rgba(11, 11, 12, 0.1)",
                      outlineOffset: "0px",
                      transition: "outline-color 240ms ease",
                    }}
                  >
                    {"image" in item ? (
                      <img
                        src={item.image}
                        alt=""
                        draggable={false}
                        style={{
                          objectPosition:
                            "position" in item ? item.position : "center",
                          display: "block",
                        }}
                      />
                    ) : (
                      <span
                        className="project-thumb__placeholder"
                        style={{
                          fontSize: "0.7rem",
                          fontWeight: 600,
                          letterSpacing: "0.08em",
                        }}
                      >
                        IN PROGRESS
                      </span>
                    )}
                  </span>
                  <span
                    className="project-thumb__meta high-line"
                    style={{
                      display: "flex",
                      alignItems: "baseline",
                      gap: "6px",
                      marginTop: "8px",
                    }}
                  >
                    <span
                      className="project-thumb__index"
                      style={{
                        fontVariantNumeric: "tabular-nums",
                        fontSize: "0.75rem",
                        fontWeight: 600,
                        letterSpacing: "0.04em",
                        color: selected
                          ? "var(--deployed-color, #0A66C2)"
                          : "inherit",
                        opacity: selected ? 1 : 0.45,
                        transition: "color 220ms ease, opacity 220ms ease",
                      }}
                    >
                      {pad(itemIndex + 1)}
                    </span>
                    <span
                      className="project-thumb__name"
                      style={{
                        fontSize: "0.8125rem",
                        fontWeight: 600,
                        letterSpacing: "-0.01em",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {item.title}
                    </span>
                    <span className="high-line-reveal" aria-hidden="true" />
                  </span>
                  <span
                    className="project-thumb__track"
                    style={{
                      display: "block",
                      height: "2px",
                      marginTop: "6px",
                      borderRadius: "999px",
                      overflow: "hidden",
                      background: "rgba(11, 11, 12, 0.08)",
                    }}
                  >
                    <span
                      className="project-thumb__fill"
                      style={{
                        display: "block",
                        height: "100%",
                        background: "var(--deployed-color, #0A66C2)",
                        transform: selected ? "scaleX(1)" : "scaleX(0)",
                        transformOrigin: "left center",
                        transition:
                          "transform 320ms cubic-bezier(0.16, 1, 0.3, 1)",
                      }}
                    />
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
      <p className="project-showcase__status" aria-live="polite">
        {index + 1} of {count}. {project.title}
      </p>
    </section>
  );
}

export default ProjectsSection;
