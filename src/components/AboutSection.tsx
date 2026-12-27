import { useEffect, useRef } from "react";
import { FaGithub, FaInstagram, FaLinkedin } from "react-icons/fa";
import { bindHighLineReveal } from "../animation/highLineReveal.ts";
import {
  bindSectionReveal,
  type RevealSpec,
} from "../animation/sectionReveal.ts";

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

function AboutSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const pieces: RevealSpec[] = [];
    const media = section.querySelector<HTMLElement>(".about-feature__media");
    const copy = section.querySelector<HTMLElement>(".about-feature__copy");
    if (media) pieces.push({ node: media, offset: 0, rise: 28, scale: 0.9 });

    const detailPieces: Array<[string, number, number]> = [
      [".about-feature__copy", 0, 24],
    ];
    detailPieces.forEach(([selector, offset, rise]) => {
      const node = section.querySelector<HTMLElement>(selector);
      if (node) pieces.push({ node, offset, rise });
    });

    const stopReveal = bindSectionReveal(section, pieces);
    const stopHighLine = bindHighLineReveal(section, {
      synchronized: true,
      duration: 0.75,
      trigger: copy ?? section,
    });

    return () => {
      stopReveal();
      stopHighLine();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="about"
      className="about-feature"
      aria-labelledby="about-title"
    >
      <div className="about-feature__media">
        <img
          src="/about.webp"
          alt="Luke Zhuang looking out over the city from a high window"
          width={1024}
          height={1024}
          decoding="async"
        />
      </div>
      <div className="about-feature__copy">
        <h2
          id="about-title"
          aria-label="Full stack engineer."
          data-high-line=""
        >
          <span className="high-line">
            <span className="about-feature__engineer">
              <span>FULL STACK</span>
              <span>ENGINEER.</span>
            </span>
            <span className="high-line-reveal" aria-hidden="true" />
          </span>
        </h2>
        <p className="about-feature__bio" data-high-line="">
          <span className="high-line">
            Passionate about building web and mobile applications.
            <span className="high-line-reveal" aria-hidden="true" />
          </span>
          <span className="high-line">
            Always eager to take on new challenges and grow my skills.
            <span className="high-line-reveal" aria-hidden="true" />
          </span>
        </p>
        <div className="about-feature__actions">
          <a
            className="about-feature__link resume-link high-line"
            href="/Luke_Zhuang_Resume_2026.pdf"
            target="_blank"
            rel="noopener noreferrer"
            data-high-line=""
          >
            Check out my resume
            <span className="high-line-reveal" aria-hidden="true" />
          </a>
          <ul className="about-feature__social">
            {socialLinks.map(({ href, label, Icon }) => (
              <li key={href}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="high-line"
                  data-high-line=""
                >
                  <Icon aria-hidden="true" />
                  <span className="high-line-reveal" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <p className="about-feature__contact" data-high-line="">
          <span className="high-line">
            Email:{" "}
            <a href="mailto:lukewzhuang@gmail.com">lukewzhuang@gmail.com</a>
            <span className="high-line-reveal" aria-hidden="true" />
          </span>
          <span className="high-line">
            Phone: <a href="tel:+14158378686">(415) 837-8686</a>
            <span className="high-line-reveal" aria-hidden="true" />
          </span>
        </p>
      </div>
    </section>
  );
}

export default AboutSection;
