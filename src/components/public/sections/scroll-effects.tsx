"use client";

import { useEffect } from "react";

export default function ScrollEffects() {
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("lux-js");

    // ── Intersection Observer for reveal animations ──
    const revealElements = document.querySelectorAll("[data-lux-reveal]");

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
          }
        });
      },
      { threshold: 0.15 }
    );

    revealElements.forEach((el) => observer.observe(el));

    // ── Optional parallax on scroll ──
    const parallaxElements = document.querySelectorAll("[data-lux-parallax]");

    function handleScroll() {
      const scrollY = window.scrollY;

      parallaxElements.forEach((el) => {
        const speed = parseFloat(
          (el as HTMLElement).dataset.luxParallax || "0.1"
        );
        const rect = el.getBoundingClientRect();
        const offset = (rect.top + scrollY - window.innerHeight / 2) * speed;
        (el as HTMLElement).style.transform = `translateY(${offset}px)`;
      });
    }

    if (parallaxElements.length > 0) {
      window.addEventListener("scroll", handleScroll, { passive: true });
    }

    // ── Cleanup ──
    return () => {
      html.classList.remove("lux-js");
      observer.disconnect();
      if (parallaxElements.length > 0) {
        window.removeEventListener("scroll", handleScroll);
      }
    };
  }, []);

  return null;
}
