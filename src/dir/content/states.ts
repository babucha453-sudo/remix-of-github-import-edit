// Written separately for each state; nothing here is shared between them.
export type StateGuide = {
  title: string; description: string; lead: string;
  sections: { h2: string; body: string[] }[];
  faqs: { q: string; a: string }[];
};

export const STATE_GUIDES: Record<string, StateGuide> = {
  ca: {
    title: 'Dentists in California by City',
    description: 'Find California dental practices from the Bay Area to San Diego. Compare opening hours by city, see weekend openings and call the office directly.',
    lead: 'California stretches from the Bay Area through the Central Valley to the Los Angeles basin and San Diego, and getting to a dentist looks different in each. Start with your city, not the state.',
    sections: [
      {
        h2: 'Choose by commute, not just by distance',
        body: [
          'In much of Southern California, five miles can mean ten minutes or forty. If you book during the working week, a practice near your office or your child’s school is often easier to keep than one near home.',
          'In the Central Valley and inland areas, towns sit farther apart. It is worth calling ahead to ask whether two family members can be seen back to back, so one drive covers both visits.',
        ],
      },
      {
        h2: 'Medi-Cal Dental and private plans',
        body: [
          'Medi-Cal members get dental benefits through Medi-Cal Dental, and not every practice takes part. Ask the office directly, and ask whether it is accepting new Medi-Cal patients, which can differ from whether it accepts the program at all.',
          'With an employer plan, check the network name on your card. A practice may take one network from an insurer and not another.',
        ],
      },
      {
        h2: 'Checking a dentist’s license',
        body: ['Dentists in California are licensed by the Dental Board of California. You can look up a license, including any public disciplinary action, through the state’s DCA license search before your first visit.'],
      },
    ],
    faqs: [
      { q: 'Does a California dentist have to speak my language?', a: 'No. Many practices serve patients in Spanish, Chinese, Vietnamese, Tagalog and other languages, but you should confirm when you call, and ask whether the dentist or only the front desk speaks it.' },
      { q: 'Can I see a hygienist without seeing a dentist first?', a: 'Practices usually want a dentist’s exam before or with a first cleaning. Ask when booking so the visit is long enough for both.' },
    ],
  },
  ma: {
    title: 'Dentists in Massachusetts by Town',
    description: 'Search dental practices across Massachusetts towns and cities. See which offices open early, late or on Saturdays, with addresses and phone numbers.',
    lead: 'From Boston’s neighborhoods to Worcester, Springfield and the towns in between, Massachusetts has many small, long-running practices. Hours and parking often matter as much as distance.',
    sections: [
      {
        h2: 'Around Boston: think about the T and parking',
        body: [
          'In Boston, Cambridge and Somerville, check whether the office is walkable from a subway or commuter rail stop. Where street parking is limited, ask if the building has a lot or validates a garage.',
          'Winter storms close offices at short notice. Ask how the practice tells patients about cancellations.',
        ],
      },
      {
        h2: 'MassHealth dental coverage',
        body: [
          'MassHealth includes dental benefits for children and adults, with limits that depend on the member’s age and coverage type. Participation varies by practice, so confirm both that the office takes MassHealth and that it has room for new members.',
          'The Health Safety Net and community health centers can be options for people without coverage.',
        ],
      },
      {
        h2: 'Licensing',
        body: ['The Massachusetts Board of Registration in Dentistry licenses dentists and hygienists. The state’s online license lookup shows current status.'],
      },
    ],
    faqs: [
      { q: 'Do college students in Massachusetts need a local dentist?', a: 'Not necessarily, but student health plans often cover little dental care. If you study here, find a nearby practice before you need urgent help.' },
      { q: 'How far ahead should I book a cleaning?', a: 'It differs by office. Late-afternoon and Saturday slots tend to fill first, so ask about a cancellation list if you need those times.' },
    ],
  },
  ct: {
    title: 'Dentists in Connecticut by Town',
    description: 'Browse Connecticut dental practices from Fairfield County to Hartford and the shoreline. Check opening hours and contact the office directly.',
    lead: 'Connecticut is compact, so the next town over is often a realistic choice. Compare practices along your usual route on I-95, I-91, I-84 or the Merritt Parkway.',
    sections: [
      {
        h2: 'Fairfield County, Greater Hartford and the shoreline',
        body: [
          'Many Fairfield County residents work toward New York, which makes early-morning, evening or Saturday hours worth checking first.',
          'Around Hartford and New Haven, larger group practices and dental school or hospital clinics sit alongside single-dentist offices. Ask who you will see and whether you can keep the same dentist.',
        ],
      },
      {
        h2: 'HUSKY Health dental benefits',
        body: [
          'HUSKY Health members have dental coverage through the Connecticut Dental Health Partnership, which can help members find a participating dentist and book. Confirm with the office as well.',
          'Private plans differ widely on waiting periods for crowns and other major work, so read yours before planning treatment.',
        ],
      },
      {
        h2: 'Licensing',
        body: ['Dentists are licensed through the Connecticut Department of Public Health, with the Connecticut State Dental Commission overseeing practice. The state’s eLicense lookup shows license status.'],
      },
    ],
    faqs: [
      { q: 'Is it worth going to a dentist in another Connecticut town?', a: 'Often, yes. If a town has few practices or short hours, a neighbor ten to fifteen minutes away may offer evening or Saturday times.' },
      { q: 'What should I bring to a first visit?', a: 'Photo ID, your insurance card, a list of medicines and the name of your previous dentist so X-rays can be requested.' },
    ],
  },
  nj: {
    title: 'Dentists in New Jersey by City',
    description: 'Find New Jersey dental practices in North, Central and South Jersey. Compare office hours, including evenings and weekends, and call to book.',
    lead: 'New Jersey packs many towns into a small space, so you may have dozens of practices within a short drive. Narrowing by hours and the kind of care you need saves the most time.',
    sections: [
      {
        h2: 'Fitting visits around a commute',
        body: [
          'If you travel to New York or Philadelphia for work, look for offices open before 8am, after 6pm or on Saturdays near your home station or along your drive.',
          'In denser Hudson and Essex County neighborhoods, ask about parking or whether the office is close to PATH, light rail or NJ Transit.',
        ],
      },
      {
        h2: 'NJ FamilyCare and private insurance',
        body: [
          'NJ FamilyCare includes dental care, delivered through the member’s health plan. Your plan can name participating dentists; the office can tell you whether it is taking new patients.',
          'Ask for a written estimate before major treatment so you know what your plan is expected to pay and what you will owe.',
        ],
      },
      {
        h2: 'Licensing',
        body: ['The New Jersey State Board of Dentistry licenses dentists and registered hygienists. License status can be checked through the Division of Consumer Affairs website.'],
      },
    ],
    faqs: [
      { q: 'Can a general dentist treat my child in New Jersey?', a: 'Many family practices see children. A pediatric dentist has extra training and may suit very young children, anxious children or those with special health needs.' },
      { q: 'What if I have a toothache on a Sunday?', a: 'Call your own dentist first for their after-hours line. For swelling that affects breathing or swallowing, or a fever with facial swelling, go to an emergency room.' },
    ],
  },
};
