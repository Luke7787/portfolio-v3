import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type SVGProps,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  FaFolderOpen,
  FaGithub,
  FaHome,
  FaInstagram,
  FaLinkedin,
  FaRegClipboard,
  FaUser,
} from "react-icons/fa";
import { pageScrollTop } from "../animation/pageScroll.ts";
import { bindHighLineReveal } from "../animation/highLineReveal.ts";
import {
  bindSectionReveal,
  type RevealSpec,
} from "../animation/sectionReveal.ts";
import { scrollToTarget } from "../animation/smoothScroll.ts";
import { allSkills } from "../data/skills.ts";
import CtaArrow from "./CtaArrow.tsx";
import SkillGlyph, { usesContainedGlyph } from "./SkillGlyph.tsx";

function ActivityIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" {...props}>
      <path
        d="M4 20V4M4 20H20"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M4 4L1.8 6.2M4 4L6.2 6.2M20 20L17.8 17.8M20 20L17.8 22.2"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7 16L11 12L14 14L19 8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const contactSkills = allSkills.filter(
  (skill) => skill.name !== "C#" && skill.name !== "C" && skill.name !== "C++",
);
const emailAddress = "lukewzhuang@gmail.com";
const phoneNumber = "(415) 837-8686";
const ctaLabel = "Get in touch";
const ctaChars = [...ctaLabel];

const pageLinks = [
  { id: "home", label: "Home", Icon: FaHome },
  { id: "about", label: "About", Icon: FaUser },
  { id: "projects", label: "Projects", Icon: FaFolderOpen },
  { id: "activity", label: "Activity", Icon: ActivityIcon },
  // { id: 'skills', label: 'Skills' },
] as const;

const socialLinks = [
  { href: "https://github.com/Luke7787", label: "GitHub", Icon: FaGithub },
  {
    href: "https://www.linkedin.com/in/zhuangluke/",
    label: "LinkedIn",
    Icon: FaLinkedin,
  },
  {
    href: "https://www.instagram.com/lukez7787/",
    label: "Instagram",
    Icon: FaInstagram,
  },
];

function n(value: number) {
  return Math.round(value * 100) / 100;
}

function footerMask(
  width: number,
  height: number,
  band: number,
  leftCut: number,
  rightCut: number,
  topR: number,
  span: number,
  tabRise: number,
) {
  const shelf = height - band;
  const outerR = Math.min(band, 34, width / 2 - 1);
  const topShelf = tabRise;
  const topEdge = topShelf + topR;
  const narrow = tabRise === 22;

  // Center raised tab — proportions from Lando's footer mask
  const tabTopW = narrow
    ? Math.min(width * 0.18, Math.max(72, width * 0.16))
    : Math.min(width * 0.12, Math.max(96, width * 0.11));
  const tabBaseW = narrow
    ? Math.min(width * 0.36, tabTopW + 64)
    : Math.min(width * 0.28, Math.max(tabTopW + 72, width * 0.246));
  const cx = width / 2;
  const tabTopLeft = cx - tabTopW / 2;
  const tabTopRight = cx + tabTopW / 2;
  const tabBaseLeft = cx - tabBaseW / 2;
  const tabBaseRight = cx + tabBaseW / 2;
  const leftIn = tabTopLeft - tabBaseLeft;
  const rightIn = tabBaseRight - tabTopRight;
  const tx = (base: number, delta: number, u: number) => n(base + u * delta);
  const ty = (u: number) => n(topShelf * (1 - u));

  const stemLeft = leftCut;
  const leftSpan = Math.min(span, Math.max(16, leftCut - outerR - 6));
  const leftEnd = stemLeft - leftSpan;
  const lx = (u: number) => n(leftEnd + u * leftSpan);
  const ly = (v: number) => n(shelf + v * band);
  const leftCurve = [
    `H ${n(stemLeft)}`,
    `C ${lx(0.87)} ${ly(1)} ${lx(0.745)} ${ly(0.91)} ${lx(0.648)} ${ly(0.749)}`,
    `L ${lx(0.352)} ${ly(0.251)}`,
    `C ${lx(0.255)} ${ly(0.09)} ${lx(0.13)} ${ly(0)} ${lx(0)} ${ly(0)}`,
    `H ${n(outerR)}`,
    `Q 0 ${n(shelf)} 0 ${n(shelf - outerR)}`,
    `V ${n(topEdge)}`,
    "Z",
  ];

  let rightSide: string[];
  if (rightCut < 1) {
    rightSide = [
      `V ${n(height - outerR)}`,
      `Q ${n(width)} ${n(height)} ${n(width - outerR)} ${n(height)}`,
    ];
  } else {
    const stemRight = width - rightCut;
    const rightSpan = Math.min(span, Math.max(16, rightCut - outerR - 6));
    const rightStart = stemRight + rightSpan;
    const rx = (u: number) => n(rightStart - u * rightSpan);
    const ry = (v: number) => n(shelf + v * band);
    rightSide = [
      `V ${n(shelf - outerR)}`,
      `Q ${n(width)} ${n(shelf)} ${n(width - outerR)} ${n(shelf)}`,
      `H ${n(rightStart)}`,
      `C ${rx(0.13)} ${ry(0)} ${rx(0.255)} ${ry(0.09)} ${rx(0.352)} ${ry(0.251)}`,
      `L ${rx(0.648)} ${ry(0.749)}`,
      `C ${rx(0.745)} ${ry(0.91)} ${rx(0.87)} ${ry(1)} ${rx(1)} ${ry(1)}`,
    ];
  }

  const d = [
    `M 0 ${n(topEdge)}`,
    `Q 0 ${n(topShelf)} ${n(topR)} ${n(topShelf)}`,
    `H ${n(tabBaseLeft)}`,
    `C ${tx(tabBaseLeft, leftIn, 0.221)} ${n(topShelf)} ${tx(tabBaseLeft, leftIn, 0.433)} ${ty(0.212)} ${tx(tabBaseLeft, leftIn, 0.594)} ${ty(0.594)}`,
    `C ${tx(tabBaseLeft, leftIn, 0.703)} ${ty(0.855)} ${tx(tabBaseLeft, leftIn, 0.849)} 0 ${n(tabTopLeft)} 0`,
    `H ${n(tabTopRight)}`,
    `C ${tx(tabTopRight, rightIn, 0.151)} 0 ${tx(tabTopRight, rightIn, 0.297)} ${ty(0.855)} ${tx(tabTopRight, rightIn, 0.406)} ${ty(0.594)}`,
    `C ${tx(tabTopRight, rightIn, 0.567)} ${ty(0.212)} ${tx(tabTopRight, rightIn, 0.779)} ${n(topShelf)} ${n(tabBaseRight)} ${n(topShelf)}`,
    `H ${n(width - topR)}`,
    `Q ${n(width)} ${n(topShelf)} ${n(width)} ${n(topEdge)}`,
    ...rightSide,
    ...leftCurve,
  ].join(" ");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none"><path fill="#fff" d="${d}"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

function goToSection(id: string) {
  if (id === "home") {
    scrollToTarget(0);
    return;
  }
  const node = document.getElementById(id);
  if (!node) return;
  scrollToTarget(node.getBoundingClientRect().top + pageScrollTop());
}

function ContactSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();
  const [copiedField, setCopiedField] = useState<"email" | "phone" | null>(
    null,
  );
  const [ctaHovered, setCtaHovered] = useState(false);
  const copyTimer = useRef(0);

  useEffect(() => {
    return () => window.clearTimeout(copyTimer.current);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const stage = section.querySelector<HTMLElement>(".contact-stage");
    const leftText = section.querySelector<HTMLElement>(
      ".contact-section__colophon p",
    );
    const rightText = section.querySelector<HTMLElement>(
      ".contact-section__colophon a",
    );
    if (!stage || !leftText || !rightText) return;

    const syncCuts = () => {
      const narrow = window.matchMedia("(max-width: 560px)").matches;
      const shell = stage.querySelector<HTMLElement>(".contact-shell");
      if (!shell) return;
      const width = shell.clientWidth;
      const height = shell.clientHeight;
      if (width < 2 || height < 2) return;

      const shellBox = shell.getBoundingClientRect();
      const leftTextEnd =
        leftText.getBoundingClientRect().right - shellBox.left;
      const gap = narrow ? 10 : 16;
      const minStem = narrow ? 24 : 96;
      const idealSpan = narrow ? 36 : 64;
      let span: number;
      let leftCut: number;
      let rightCut: number;
      if (narrow) {
        const roomForCurve = width - leftTextEnd - gap - minStem;
        span = Math.max(12, Math.min(idealSpan, roomForCurve));
        leftCut = Math.ceil(leftTextEnd + gap + span);
        rightCut = 0;
      } else {
        const rightTextStart =
          rightText.getBoundingClientRect().left - shellBox.left;
        const roomForCurves = rightTextStart - leftTextEnd - gap * 2 - minStem;
        span = Math.max(12, Math.min(idealSpan, roomForCurves / 2));
        leftCut = Math.ceil(leftTextEnd + gap + span);
        rightCut = Math.ceil(width - (rightTextStart - gap - span));
      }
      stage.style.setProperty("--left-cut", `${leftCut}px`);
      stage.style.setProperty("--right-cut", `${rightCut}px`);

      const band =
        Number.parseFloat(getComputedStyle(stage).getPropertyValue("--band")) ||
        (narrow ? 20 : 32);
      const topR = narrow ? 22 : 32;
      const tabRise = narrow ? 22 : 40;
      stage.style.setProperty("--tab-rise", `${tabRise}px`);
      const mask = footerMask(
        width,
        height,
        band,
        leftCut,
        rightCut,
        topR,
        span,
        tabRise,
      );
      shell.style.maskImage = mask;
      shell.style.webkitMaskImage = mask;
    };

    syncCuts();
    const observer = new ResizeObserver(syncCuts);
    observer.observe(stage);
    observer.observe(leftText);
    observer.observe(rightText);
    const narrowQuery = window.matchMedia("(max-width: 560px)");
    narrowQuery.addEventListener("change", syncCuts);
    let cancelled = false;
    void document.fonts.ready.then(() => {
      if (!cancelled) syncCuts();
    });

    return () => {
      cancelled = true;
      observer.disconnect();
      narrowQuery.removeEventListener("change", syncCuts);
    };
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const pieces: RevealSpec[] = [];
    const backdrop =
      section.querySelector<HTMLElement>(".contact-section__backdrop");
    const stage = section.querySelector<HTMLElement>(".contact-stage");
    if (backdrop)
      pieces.push({ node: backdrop, offset: 0, rise: 0 });
    if (stage) pieces.push({ node: stage, offset: 0, rise: 20, scale: 0.99 });

    const stopReveal = bindSectionReveal(section, pieces);
    const stopHighLine = bindHighLineReveal(section);
    const observer = new IntersectionObserver(
      ([entry]) => {
        section.classList.toggle("is-inview", entry.isIntersecting);
      },
      { rootMargin: "120px 0px" },
    );
    observer.observe(section);

    return () => {
      stopReveal();
      stopHighLine();
      observer.disconnect();
      section.classList.remove("is-inview");
    };
  }, []);

  async function copyValue(value: string, field: "email" | "phone") {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const input = document.createElement("textarea");
      input.value = value;
      input.setAttribute("readonly", "");
      input.style.position = "fixed";
      input.style.left = "-9999px";
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      input.remove();
    }

    setCopiedField(field);
    window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopiedField(null), 1600);
  }

  return (
    <section
      ref={sectionRef}
      id="contact"
      className="contact-section"
      aria-labelledby="contact-title"
    >
      <div className="contact-section__backdrop" aria-hidden="true" />
      <div className="contact-stage">
        <div className="contact-shell">
          <div className="contact-panel__pattern" aria-hidden="true">
            <img src="/contact-panel-pattern.svg" alt="" draggable={false} />
          </div>
          <div className="contact-panel">
            <p className="contact-section__signature" aria-hidden="true">
              <img src="/luke-zhuang-signature.png" alt="" draggable={false} />
            </p>
            <h2
              id="contact-title"
              className="contact-section__title"
              aria-label="Always pushing the limits."
              data-high-line=""
            >
              <span className="high-line">
                Always{" "}
                <span className="contact-section__title-accent">pushing</span>
                <span className="high-line-reveal" aria-hidden="true" />
              </span>
              <span className="high-line">
                the{" "}
                <span className="contact-section__title-accent">limits.</span>
                <span className="high-line-reveal" aria-hidden="true" />
              </span>
            </h2>

            <div className="contact-section__board">
              <nav className="contact-section__pages" aria-label="Sections">
                <p>Pages</p>
                {pageLinks.map(({ id, label /*, Icon */ }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => goToSection(id)}
                  >
                    <span className="high-line" data-high-line="">
                      <span className="contact-section__roll">
                        <span>{label}</span>
                        <span aria-hidden="true">{label}</span>
                      </span>
                      <span className="high-line-reveal" aria-hidden="true" />
                    </span>
                    {/* <Icon aria-hidden="true" /> */}
                  </button>
                ))}
              </nav>

              <div className="contact-section__action">
                <a
                  className="contact-section__cta"
                  href={`mailto:${emailAddress}`}
                  onMouseEnter={() => setCtaHovered(true)}
                  onMouseLeave={() => setCtaHovered(false)}
                  onFocus={() => setCtaHovered(true)}
                  onBlur={() => setCtaHovered(false)}
                >
                  <span className="contact-section__cta-text">
                    <span className="visually-hidden">Get in touch</span>
                    <span
                      className="contact-section__cta-label"
                      aria-hidden="true"
                    >
                      {ctaChars.map((char, i) => (
                        <span
                          key={`${char}-${i}`}
                          className="contact-section__cta-char"
                          style={{ ["--cta-i" as string]: i } as CSSProperties}
                        >
                          {char === " " ? "\u00A0" : char}
                        </span>
                      ))}
                    </span>
                  </span>
                  <span
                    className="contact-section__cta-icon"
                    aria-hidden="true"
                  >
                    <CtaArrow
                      hovered={ctaHovered}
                      reducedMotion={reducedMotion}
                    />
                  </span>
                </a>
                <div className="contact-section__details">
                  {(
                    [
                      ["email", emailAddress, "contact-section__email"],
                      ["phone", phoneNumber, "contact-section__phone"],
                    ] as const
                  ).map(([field, value, className]) => (
                    <div key={field} className="contact-section__detail">
                      <button
                        type="button"
                        className={className}
                        onClick={() => copyValue(value, field)}
                      >
                        <span
                          className="high-line high-line--detail"
                          data-high-line=""
                        >
                          {value}
                          <span
                            className="high-line-reveal"
                            aria-hidden="true"
                          />
                        </span>
                      </button>
                      <AnimatePresence>
                        {copiedField === field ? (
                          <motion.span
                            className="contact-section__copied"
                            role="status"
                            initial={
                              reducedMotion
                                ? false
                                : { opacity: 0, y: 8, x: "-50%", scale: 0.92 }
                            }
                            animate={{ opacity: 1, y: 0, x: "-50%", scale: 1 }}
                            exit={
                              reducedMotion
                                ? undefined
                                : { opacity: 0, y: -4, x: "-50%", scale: 0.98 }
                            }
                            transition={
                              reducedMotion
                                ? { duration: 0 }
                                : {
                                    type: "spring",
                                    stiffness: 320,
                                    damping: 24,
                                    mass: 0.75,
                                  }
                            }
                          >
                            <FaRegClipboard aria-hidden="true" />
                            Copied to Clipboard
                          </motion.span>
                        ) : null}
                      </AnimatePresence>
                    </div>
                  ))}
                </div>
              </div>

              <nav className="contact-section__follow" aria-label="Profiles">
                <p>Follow on</p>
                {socialLinks.map(({ href, label, Icon }) => (
                  <a
                    key={href}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span
                      className="high-line high-line--follow"
                      data-high-line=""
                    >
                      <span className="contact-section__roll">
                        <span>{label}</span>
                        <span aria-hidden="true">{label}</span>
                      </span>
                      <Icon aria-hidden="true" />
                      <span className="high-line-reveal" aria-hidden="true" />
                    </span>
                  </a>
                ))}
              </nav>
            </div>

            <div className="contact-section__marks">
              <ul
                className="contact-section__marks-track"
                aria-label="Technical skills"
              >
                {[0, 1].map((copy) => (
                  <li
                    key={copy}
                    className="contact-section__marks-set"
                    aria-hidden={copy === 1}
                  >
                    {contactSkills.map((skill) => (
                      <span
                        key={`${copy}-${skill.name}`}
                        className="contact-mark"
                      >
                        <SkillGlyph
                          icon={skill.Icon}
                          contained={usesContainedGlyph(skill.name)}
                        />
                        <span className="contact-mark__name">{skill.name}</span>
                      </span>
                    ))}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="contact-base" aria-hidden="true" />
        </div>
        <div className="contact-section__colophon">
          <p>
            <span>© {new Date().getFullYear()} Luke Zhuang.</span> All rights
            reserved
          </p>
          <a
            href="https://github.com/Luke7787"
            target="_blank"
            rel="noopener noreferrer"
          >
            Luke Zhuang
          </a>
        </div>
      </div>
    </section>
  );
}

export default ContactSection;
