export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://mhgroup.com.pk").replace(/\/$/, "");

export const site = {
  name: "MHGroup",
  legalName: "MH Group",
  tagline: "Engineering Solutions with Expertise and Integrity",
  description:
    "MHGroup offers expert engineering consultancy, logistics, and marketing services across Pakistan and the Middle East.",
  logo: "/wp-content/uploads/2023/07/mh-logo-768x101.webp",
  logoLarge: "/wp-content/uploads/2023/07/mh-logo-1536x202.webp",
  schemaLogo: "/wp-content/uploads/2024/04/cropped-mh-logo-scaled-1-270x270.png",
  ogImage: "/wp-content/uploads/2023/08/1.webp",
  heroVideoId: "q65E7Dhp3RE",
  email: "info@mhgroup.com.pk",
  phones: [
    { label: "(+92) 213 4819992", href: "tel:+922134819992" },
    { label: "(+92) 213 4824018", href: "tel:+922134824018" },
  ],
  whatsapp: { number: "923420044447", href: "https://api.whatsapp.com/send?phone=923420044447" },
  offices: [
    {
      name: "Head Office",
      address: "Office # 301, Park View Building, Block 13-A Opp. Expo Center, Gulshan-e-Iqbal, Karachi, Pakistan.",
      mapUrl:
        "https://www.google.com/maps/place/Park+View+Building/@24.9045286,67.0771504,19z/data=!3m1!4b1!4m6!3m5!1s0x3eb33f2718798d89:0x9f93bb322994ed1b!8m2!3d24.9045274!4d67.0777941!16s%2Fg%2F11xckh39r?entry=ttu",
    },
    {
      name: "LAB – MH Engineering Pvt Ltd",
      address: "Office # C-9, 3rd Floor, Farah Center, Block 13-C, Gulshan-e-Iqbal, Karachi.",
      mapUrl: "https://www.google.com/maps/search/?api=1&query=Farah+Center+Block+13-C+Gulshan-e-Iqbal+Karachi",
    },
  ],
  mapEmbed: "https://maps.google.com/maps?q=Park%20View%20Building%2C%20Gulshan-e-Iqbal%2C%20Karachi&t=m&z=16&output=embed&iwloc=near",
  geo: { lat: 24.9045274, lng: 67.0777941 },
  social: {
    facebook: "https://www.facebook.com/profile.php?id=61567382966930",
    linkedin: "https://www.linkedin.com/company/mhgrouppakistan/",
  },
  hours: "The line is open 24/7, 365 days a year",
  yearsOfService: 19,
} as const;

export function absoluteUrl(path = "/") {
  if (/^https?:\/\//.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}
