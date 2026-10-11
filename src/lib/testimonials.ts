// Real testimonials only. The home page shows a "What people say" section when this list has entries, and shows
// nothing when it is empty, so there is never an invented quote.
//
// To add one, get the person's permission and paste their words exactly as they said them:
//   { quote: "…", name: "First Last", city: "San Diego", job: "Bathroom re-plumb" },
export type Testimonial = { quote: string; name: string; city: string; job: string };

export const testimonials: Testimonial[] = [];
