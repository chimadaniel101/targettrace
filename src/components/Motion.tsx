"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// Motion, kept small and in sequence rather than everything at once:
//  - on the home page the headline block arrives line by line (data-hero), the photo swings in a beat later,
//    and the hand-drawn underline is drawn last (that part is CSS, see globals.css);
//  - elsewhere, things marked data-reveal rise a few pixels as they scroll into view, a little apart from each other.
// Nothing runs for visitors who ask for reduced motion, and everything is fully visible without JavaScript.
export default function Motion() {
  const path = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      const hero = gsap.utils.toArray<HTMLElement>("[data-hero]");
      if (hero.length) {
        gsap.set(hero, { opacity: 0, y: 22 });
        gsap.to(hero, { opacity: 1, y: 0, duration: 0.7, ease: "power3.out", stagger: 0.14, delay: 0.1, clearProps: "transform" });
      }
      const photo = document.querySelector<HTMLElement>("[data-hero-photo]");
      if (photo) {
        gsap.fromTo(photo, { opacity: 0, y: 36, rotate: 3.5 }, { opacity: 1, y: 0, rotate: 0, duration: 1, delay: 0.5, ease: "power3.out", clearProps: "transform" });
      }

      const items = gsap.utils.toArray<HTMLElement>("[data-reveal]");
      gsap.set(items, { opacity: 0, y: 16 });
      ScrollTrigger.batch(items, {
        start: "top 90%",
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, { opacity: 1, y: 0, duration: 0.65, ease: "power2.out", stagger: 0.12, overwrite: true, clearProps: "transform" }),
      });
    });

    return () => ctx.revert();
  }, [path]);

  return null;
}
