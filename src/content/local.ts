/**
 * Facts about one town that the pages display: who to call in an
 * emergency, where to find official safety guidance, how to reach the people running the
 * site.
 *
 * site-config.ts holds names; this holds facts, which no config can
 * translate. A fork replaces every value here with its own town's, checked
 * against an official source. The emergency numbers matter most: a wrong
 * one is the worst bug this site can have. `npm run doctor` fails on a fork
 * while they are still Dahanu's.
 *
 * The page layout and styling stay in the pages
 * (src/app/emergency/page.tsx, src/app/contact/page.tsx); this file is
 * data only.
 */

const emergencySources = {
  unified: { label: 'Maharashtra SDMA', url: 'https://sdma.maharashtra.gov.in/en/faqs/' },
  national: { label: 'Government of India helplines', url: 'https://www.india.gov.in/directory/helpline' },
  district: { label: 'Palghar District helplines', url: 'https://palghar.gov.in/en/helpline/' },
  disaster: { label: 'Palghar District disaster management', url: 'https://palghar.gov.in/en/disaster-management/' },
  police: { label: 'Palghar Police station directory', url: 'https://palgharpolice.gov.in/en/about/jurisdiction-map' },
  power: { label: 'MSEDCL customer care', url: 'https://www.mahadiscom.in/centralized-customer-care/' },
} as const

export const emergency = {
  // This date records a review of published sources, not a test call or a
  // guarantee of real-time availability. Update it when checking the sources.
  sourcesCheckedOn: '2026-12-23',

  /** One-tap emergency and district helplines. */
  national: [
    { name: 'Police, fire and medical emergencies', number: '112', icon: '🆘', source: emergencySources.unified },
    { name: 'Ambulance', number: '108', icon: '🚑', source: emergencySources.district },
    { name: 'Fire Brigade', number: '101', icon: '🚒', source: emergencySources.national },
    { name: 'Rescue & Relief (Palghar)', number: '1077', icon: '🌧️', source: emergencySources.disaster },
    { name: 'Women Helpline', number: '1091', icon: '👩', source: emergencySources.district },
    { name: 'Child Helpline', number: '1098', icon: '👶', source: emergencySources.district },
  ],

  /** Official local/district directory contacts; not substitutes for 112. */
  local: [
    { name: 'Dahanu Police Station', number: '8669604052', address: 'Dahanu', source: emergencySources.police },
    { name: 'Gholwad Police Station', number: '8669604054', address: 'Dahanu division', source: emergencySources.police },
    { name: 'Palghar District Disaster Control Room', number: '02525-297474', address: 'Palghar district', source: emergencySources.disaster },
    { name: 'MSEDCL (Power Outage)', number: '1912', address: '24-hour electricity customer care', source: emergencySources.power },
  ],

  /** Live alerts are published by authorities, not inferred by OurDahanu. */
  officialAlerts: [
    { label: 'NDMA SACHET — official disaster alerts', url: 'https://sachet.ndma.gov.in/' },
    emergencySources.disaster,
  ],
  preparedness: [
    { label: 'Maharashtra SDMA — disaster safety guidance', url: 'https://sdma.maharashtra.gov.in/en/dos-and-donts/' },
    { label: 'NDMA SACHET — hazard preparedness', url: 'https://sachet.ndma.gov.in/DosDont' },
    emergencySources.disaster,
  ],
  firstAid: { label: 'Indian Red Cross Society — first-aid training and guidance', url: 'https://www.indianredcross.org/ircs/program/firstaid/' },
} as const

/** How to reach the people running the site, shown on the contact page. */
export const contact = {
  /** Country calling code, without the +. */
  whatsappCountryCode: '91',
  /** WhatsApp number without the country code. Messages only. */
  whatsapp: '8149314106',
  /** Instagram handle, without the @. */
  instagram: 'ourdahanu',
} as const

/**
 * The people running the site, shown on the home page and /about. The first
 * entry is the founder. `photo` is optional: a square image path under
 * public/ (e.g. '/team/soham.jpg'); without one, initials are shown.
 */
export const team: ReadonlyArray<{ name: string; role: string; detail: string; photo?: string }> = [
  { name: 'Soham Railkar', role: 'Founder', detail: 'Started OurDahanu as a local Facebook, Instagram and WhatsApp community.' },
  { name: 'Ankit Thakkar', role: 'Core group', detail: 'Helps manage community conversations and local coordination.' },
  { name: 'Khushboo Kapadia', role: 'Core group', detail: 'Part of the team shaping useful community spaces for Dahanu.' },
  { name: 'Ajay Bari', role: 'Core group', detail: 'Supports group management and day-to-day community operations.' },
  { name: 'Nupur Mestry', role: 'Core group', detail: 'Helps keep OurDahanu active, helpful and locally relevant.' },
  { name: 'Khushbu Bari', role: 'Content & media', detail: 'Supports the community with content, media and storytelling.' },
]

/** People who advise the team, shown on /about. */
export const advisors: ReadonlyArray<{ name: string; focus: string; photo?: string }> = [
  { name: 'Mayur Vayeda', focus: 'Community guidance' },
  { name: 'Mayuresh Patil', focus: 'Local network' },
  { name: 'Ketan Patil', focus: 'Strategic support' },
  { name: 'Tanvi Nayak', focus: 'Community perspective' },
]
