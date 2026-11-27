/*
 * MRI self-scheduling — editable demo data
 * ---------------------------------------------------------------
 * Everything in this file is FICTIONAL. No real patients, providers,
 * locations, protocols or prices. Edit freely; the app reads this
 * object on page load and nothing is ever saved or sent anywhere.
 *
 * Sections:
 *   1. site        – names and labels shown in the interface
 *   2. referrals   – fictional referrals, found by requisition number + date of birth,
 *                    or by last name (+ optional first name) + date of birth
 *   3. uploadSample – the explicitly labelled sample loaded after a simulated upload
 *   4. protocols   – small library of SAMPLE MRI protocols
 *   5. protocolRules – explicit matching rules (modality + body region)
 *   6. availability – fictional schedule settings used to build the calendar
 *   7. preparation – exam instructions linked to protocols (adapted from RadiologyInfo.org)
 *   8. screening   – MRI safety questions that personalise the instructions
 *   9. checklist   – "Before your visit" items
 *  10. faqs        – FAQ entries used by the page and the question guide
 */
window.MRI_DATA = {
  site: {
    name: "MRI self-scheduling",
    location: {
      name: "Demo Imaging Centre",
      address: "100 Example Street, Level 2 (fictional)",
      phoneLabel: "Contact details are provided with your booking (demo)"
    },
    prototypeNotice: "Learning prototype: clinical review required before patient use.",
    simulationNotice: "Bookings and uploads are simulations and reset on reload.",
    // Shown when a scan can't be booked online (no protocol rule matches).
    bookingPhone: "the phone number on your referral letter (demo: no real number)"
  },

  /* 2. Fictional referrals. `dob` is YYYY-MM-DD. `bodyRegion` is what the
   *    booking rules read (never shown to patients). */
  referrals: [
    {
      id: "DEMO-024",
      dob: "1985-03-14",
      patient: "Alex Morgan",
      patientFirstName: "Alex",
      mobilePhone: "(555) 555-0142",   // fictional (555-01xx range)
      patientLastName: "Morgan",
      referredBy: "Dr. Taylor Chen",
      referringClinic: "Northside Family Practice (fictional)",
      requestedExam: "MRI lumbar spine",
      modality: "MRI",
      bodyRegion: "lumbar spine",
      laterality: "Not applicable",
      priority: "Routine",
      dateReferred: "2026-11-18",
      note: "Sample referral note for demonstration only."
    },
    {
      id: "DEMO-031",
      dob: "1972-07-02",
      patient: "Jordan Lee",
      patientFirstName: "Jordan",
      mobilePhone: "(555) 555-0187",   // fictional (555-01xx range)
      patientLastName: "Lee",
      referredBy: "Dr. Priya Natarajan",
      referringClinic: "Riverside Neurology (fictional)",
      requestedExam: "MRI brain",
      modality: "MRI",
      bodyRegion: "brain",
      laterality: "Not applicable",
      priority: "Routine",
      dateReferred: "2026-11-20",
      note: "Sample referral note for demonstration only."
    },
    {
      id: "DEMO-047",
      dob: "1990-11-23",
      patient: "Sam Rivera",
      patientFirstName: "Sam",
      mobilePhone: "(555) 555-0123",   // fictional (555-01xx range)
      patientLastName: "Rivera",
      referredBy: "Dr. Morgan Blake",
      referringClinic: "Harbour Sports Medicine (fictional)",
      requestedExam: "MRI right knee",
      modality: "MRI",
      bodyRegion: "knee",
      laterality: "Right",
      priority: "Routine",
      dateReferred: "2026-11-21",
      note: "Sample referral note for demonstration only."
    },
    {
      id: "DEMO-058",
      dob: "1968-05-30",
      patient: "Casey Nguyen",
      patientFirstName: "Casey",
      mobilePhone: "(555) 555-0164",   // fictional (555-01xx range)
      patientLastName: "Nguyen",
      referredBy: "Dr. Taylor Chen",
      referringClinic: "Northside Family Practice (fictional)",
      requestedExam: "MRI left shoulder",
      modality: "MRI",
      bodyRegion: "shoulder",
      laterality: "Left",
      priority: "Routine",
      dateReferred: "2026-11-22",
      note: "Sample referral note for demonstration only."
    },
    {
      // Intentionally has NO matching rule → patient is asked to call to book
      id: "DEMO-063",
      dob: "1979-09-08",
      patient: "Riley Patel",
      patientFirstName: "Riley",
      mobilePhone: "(555) 555-0119",   // fictional (555-01xx range)
      patientLastName: "Patel",
      referredBy: "Dr. Avery Brooks",
      referringClinic: "Eastgate Clinic (fictional)",
      requestedExam: "MRI pelvis",
      modality: "MRI",
      bodyRegion: "pelvis",
      laterality: "Not applicable",
      priority: "Routine",
      dateReferred: "2026-11-23",
      note: "Demo referral that cannot be booked online."
    },
    {
      // No body region → no rule → patient is asked to call to book
      id: "DEMO-072",
      dob: "1995-01-17",
      patient: "Drew Okafor",
      patientFirstName: "Drew",
      mobilePhone: "(555) 555-0175",   // fictional (555-01xx range)
      patientLastName: "Okafor",
      referredBy: "Dr. Jamie Ellis",
      referringClinic: "Westview Health (fictional)",
      requestedExam: "MRI (region to be confirmed)",
      modality: "MRI",
      bodyRegion: "",
      laterality: "Not specified",
      priority: "Routine",
      dateReferred: "2026-11-24",
      note: "Demo referral without a body region; cannot be booked online."
    }
  ],

  /* 3. Loaded only when the person chooses it after a simulated upload. */
  uploadSample: {
    id: "SAMPLE-UPLOAD-001",
    dob: "1980-01-01",
    isUploadSample: true,
    patient: "Jamie Sample",
    patientFirstName: "Jamie",
      mobilePhone: "(555) 555-0100",   // fictional (555-01xx range)
    patientLastName: "Sample",
    referredBy: "Dr. Robin Example",
    referringClinic: "Sample Clinic (fictional)",
    requestedExam: "MRI cervical spine",
    modality: "MRI",
    bodyRegion: "cervical spine",
    laterality: "Not applicable",
    priority: "Routine",
    dateReferred: "2026-11-25",
    note:
      "Sample referral. These details were NOT extracted from your file; the demo cannot read uploaded documents."
  },

  /* 4. SAMPLE protocol library. Not clinical protocols. Used only behind the
   *    scenes to decide whether a scan can be booked online, the appointment
   *    length and which preparation text to show. Never displayed. */
  protocolLibrary: {
    name: "Demo Sample Protocol Library",
    version: "0.3-demo",
    updated: "2026-09-01",
    note: "Fictional scheduling templates for a learning prototype."
  },
  protocols: [
    {
      id: "SP-LSP-01",
      name: "Lumbar spine — routine (sample)",
      bodyRegion: "Lumbar spine",
      slotMinutes: 45,
      version: "1.2-sample",
      preparationId: "prep-spine"
    },
    {
      id: "SP-CSP-01",
      name: "Cervical spine — routine (sample)",
      bodyRegion: "Cervical spine",
      slotMinutes: 45,
      version: "1.1-sample",
      preparationId: "prep-spine"
    },
    {
      id: "SP-BRN-01",
      name: "Brain — routine (sample)",
      bodyRegion: "Brain",
      slotMinutes: 45,
      version: "2.0-sample",
      preparationId: "prep-head"
    },
    {
      id: "SP-KNE-01",
      name: "Knee — routine (sample)",
      bodyRegion: "Knee",
      slotMinutes: 30,
      version: "1.0-sample",
      preparationId: "prep-joint"
    },
    {
      id: "SP-SHO-01",
      name: "Shoulder — routine (sample)",
      bodyRegion: "Shoulder",
      slotMinutes: 45,
      version: "1.0-sample",
      preparationId: "prep-joint"
    },
    {
      id: "SP-PEL-01",
      name: "Pelvis — general (sample)",
      bodyRegion: "Pelvis",
      slotMinutes: 45,
      version: "0.9-sample",
      preparationId: "prep-general",
      // Not referenced by any rule, so pelvis scans must be booked by phone.
    }
  ],

  /* 5. Explicit rules. A rule matches when the referral's modality equals
   *    `modality` AND its bodyRegion (lower-cased, trimmed) is one of `regions`.
   *    First matching rule wins. No match → the scan can't be booked online.
   *    Matching is a scheduling aid only; it does not decide clinical questions. */
  protocolRules: [
    { id: "R-01", modality: "MRI", regions: ["lumbar spine", "l-spine", "lumbosacral spine"], protocolId: "SP-LSP-01" },
    { id: "R-02", modality: "MRI", regions: ["cervical spine", "c-spine"], protocolId: "SP-CSP-01" },
    { id: "R-03", modality: "MRI", regions: ["brain", "head"], protocolId: "SP-BRN-01" },
    { id: "R-04", modality: "MRI", regions: ["knee"], protocolId: "SP-KNE-01" },
    { id: "R-05", modality: "MRI", regions: ["shoulder"], protocolId: "SP-SHO-01" }
  ],

  /* 6. Fictional availability. The calendar is generated from these settings,
   *    so it always shows real calendar dates relative to today. */
  availability: {
    leadDays: 2,            // first bookable day = today + leadDays
    horizonDays: 75,        // last bookable day  = today + horizonDays
    closedWeekdays: [0, 6], // 0 = Sunday … 6 = Saturday (shown gray)
    limitedThreshold: 2,    // 1–2 open times = "limited"
    slotTemplate: ["08:00", "09:00", "10:30", "12:00", "13:30", "14:00", "15:30"],
    // Dates with no appointments at all (shown grey / unavailable).
    closures: {
      "2026-12-24": "Centre closed (fictional)",
      "2026-12-25": "Centre closed (fictional)",
      "2026-12-31": "Centre closed (fictional)",
      "2027-01-01": "Centre closed (fictional)"
    },
    // Optional fixed times for specific dates (overrides the generator).
    dateOverrides: {
      "2026-12-10": ["09:00", "10:30", "14:00"]
    }
  },

  /* 7. Preparation instructions for the (fictional) Demo Imaging Centre.
   *    Adapted from RadiologyInfo.org (ACR/RSNA) patient pages:
   *      https://www.radiologyinfo.org/en/info/how-to-prepare-for-mri-exam
   *      https://www.radiologyinfo.org/en/info/spinemr
   *    All demo referrals are for scans WITHOUT contrast dye.
   *    `groups` are shown as columns; a body-region entry `extends` the
   *    general one and appends items to groups with the same key. */
  preparation: {
    "prep-general": {
      title: "Your MRI instructions",
      intro: "Your scan is booked without contrast dye, so there is no injection and no need to fast.",
      groups: [
        {
          key: "before",
          heading: "Before the day",
          items: [
            "Eat, drink and take your usual medicines as normal, unless your doctor has told you otherwise.",
            "If small spaces make you anxious, talk to the doctor who referred you a few days before your scan. They may prescribe a mild sedative. If you take one, you'll need someone to drive you home.",
            "If anything about your health or implants changes before your appointment, let us know."
          ]
        },
        {
          key: "day",
          heading: "On the day",
          items: [
            "Arrive 30 minutes before your appointment time to check in and change.",
            "Bring photo ID, your referral form and a list of the medicines you take.",
            "Leave jewellery, watches and valuables at home.",
            "Come without makeup, as some makeup contains metal.",
            "Wear comfortable clothes with no metal zips, studs or underwire. You may be asked to change into a gown.",
            "Before the scan you'll remove anything metal or electronic: hairpins, glasses, hearing aids, removable dental work, your phone and bank cards. A locker is provided."
          ]
        },
        {
          key: "during",
          heading: "During the scan",
          items: [
            "The scanner makes loud knocking and buzzing sounds. You'll be given earplugs or headphones.",
            "Keep as still as you can. Moving blurs the pictures and some may need to be taken again.",
            "The technologist can see and hear you throughout, and you'll hold a call button."
          ]
        },
        {
          key: "after",
          heading: "After your scan",
          items: [
            "You can go back to your usual activities and diet straight away, unless you took a sedative.",
            "A radiologist reviews your images and sends a report to the doctor who referred you. Your doctor will go through the results with you."
          ]
        }
      ]
    },
    "prep-spine": {
      extends: "prep-general",
      title: "Your spine MRI instructions",
      add: {
        during: [
          "You'll lie on your back on the scanner table. A cushion under your knees can make this more comfortable.",
          "Scanning takes about 30 to 45 minutes. Plan for about an hour in total, including changing."
        ]
      }
    },
    "prep-head": {
      extends: "prep-general",
      title: "Your brain MRI instructions",
      add: {
        day: ["Don't use hair spray or hair products, and leave out any hair clips or hairpieces with metal."],
        during: [
          "You'll lie on your back with your head in a padded frame that helps you keep still. Your head goes into the centre of the scanner.",
          "Scanning takes about 30 to 45 minutes. Plan for about an hour in total, including changing."
        ]
      }
    },
    "prep-joint": {
      extends: "prep-general",
      title: "Your joint MRI instructions",
      add: {
        during: [
          "Only the joint being scanned needs to be in the centre of the scanner. For a knee scan you usually go in feet first, and your head may stay outside. For a shoulder scan your upper body goes in.",
          "Supports and padding hold the joint in place to help you keep still.",
          "Scanning takes about 30 to 45 minutes. Plan for about an hour in total, including changing."
        ]
      }
    }
  },

  /* 8. MRI pre-screen form, adapted from the common items on hospital MRI
   *    screening forms. Answering "Yes" or "Not sure":
   *      - shows a free-text box (when `details` is set) whose note goes to
   *        the care team (demo: nothing is sent),
   *      - adds `instruction` to the patient's instructions,
   *      - with `urgent: true`, means the care team calls the patient before
   *        the appointment.
   *    Answers stay in memory only. */
  screeningSections: [
    { id: "devices", title: "Devices and implants" },
    { id: "health", title: "Your health" },
    { id: "comfort", title: "On the day" }
  ],
  screening: [
    {
      id: "pacemaker", section: "devices", urgent: true,
      question: "Do you have a pacemaker, defibrillator (ICD) or loop recorder, or wires left from one?",
      details: "Which device do you have? Include the make and model if you know it.",
      instruction: "Your heart device: we'll check it's safe in the scanner. Have the make and model ready, and bring your device card.",
      checklist: "Bring your heart device card"
    },
    {
      id: "stimulator", section: "devices", urgent: true,
      question: "Do you have a nerve, spinal cord or brain stimulator, or an implanted medicine pump?",
      details: "Which device do you have, and where is it?",
      instruction: "Your stimulator or pump: we'll check it's safe in the scanner. Bring your device card and any remote control.",
      checklist: "Bring your stimulator or pump card and remote"
    },
    {
      id: "ear", section: "devices", urgent: true,
      question: "Do you have a cochlear implant or other implanted hearing device?",
      details: "Which hearing implant do you have?",
      instruction: "Your hearing implant: some aren't safe in the scanner, so we'll check the device details first.",
      checklist: "Bring your hearing implant card"
    },
    {
      id: "clip", section: "devices", urgent: true,
      question: "Have you had a brain aneurysm clip or other surgical clip in your head?",
      details: "When and where was the surgery?",
      instruction: "Your surgical clip: we'll check the details of your surgery before you're scanned.",
      checklist: null
    },
    {
      id: "implant", section: "devices",
      question: "Do you have any other implants or metal in your body?",
      hint: "For example a joint replacement, plates, screws, rods, a stent, a shunt, breast implants, or shrapnel.",
      details: "What is it, where is it, and roughly when was it placed?",
      instruction: "Bring your implant card or the details of your operation if you have them. Most joint replacements, plates and screws are safe for MRI.",
      checklist: "Bring your implant card or operation details"
    },
    {
      id: "eye", section: "health", urgent: true,
      question: "Have you ever had metal in your eye, or worked with metal (welding, grinding)?",
      details: "Tell us what happened, and whether a doctor checked it.",
      instruction: "Metal and your eyes: tiny fragments can be harmful in the scanner, so you may need an X-ray of your eyes first.",
      checklist: null
    },
    {
      id: "surgery", section: "health", urgent: true,
      question: "Have you had surgery in the last 6 weeks?",
      details: "What surgery did you have, and when?",
      instruction: "Your recent surgery: we'll go through what was done, including any implants that were placed.",
      checklist: null
    },
    {
      id: "pregnant", section: "health", urgent: true,
      question: "Are you pregnant, or could you be?",
      details: "How many weeks, if you know?",
      instruction: "Your pregnancy: MRI without contrast is not known to harm a baby, but your doctor may prefer to change the timing of your scan.",
      checklist: null
    },
    {
      id: "patch", section: "health",
      question: "Do you wear a medicine patch?",
      hint: "For example nicotine, pain relief or hormone patches.",
      details: "Which patch do you use?",
      instruction: "Some patches contain metal and must come off before the scan. Ask the doctor who prescribed it whether it's OK to remove it, and bring a spare to put on afterwards.",
      checklist: "Bring a spare medicine patch"
    },
    {
      id: "piercing", section: "comfort",
      question: "Do you have body piercings?",
      instruction: "Take out all piercings at home before you come. If one can't be removed, tell us when you arrive.",
      checklist: "Remove all piercings"
    },
    {
      id: "tattoo", section: "comfort",
      question: "Do you have tattoos or permanent makeup?",
      instruction: "Some tattoo inks contain iron and can feel warm during the scan. This is usually harmless, but press your call button if a tattoo feels hot.",
      checklist: null
    },
    {
      id: "space", section: "comfort",
      question: "Do you feel anxious in small or enclosed spaces?",
      instruction: "Talk to the doctor who referred you about a mild sedative before your scan. If you take one, arrange for someone to drive you home. You can also bring someone to stay in the waiting room.",
      checklist: "Arrange a lift home if you'll take a sedative"
    },
    {
      id: "still", section: "comfort",
      question: "Would it be hard to lie flat and still for about 45 minutes?",
      hint: "For example because of pain, breathing problems or a tremor.",
      details: "What makes it hard? This helps us get you comfortable.",
      instruction: "Take your usual pain relief as normal before you come, and tell the technologist when you arrive. Cushions and supports can help you stay comfortable.",
      checklist: null
    }
  ],

  /* 9. Checklist shown after booking (ticks are session-only).
   *    Pre-screen answers add their own items to the end of this list. */
  checklist: [
    "Plan to arrive 30 minutes early",
    "Bring photo ID, your referral and a list of your medicines",
    "Leave jewellery and valuables at home",
    "Wear clothes without metal, and no makeup"
  ],

  /* 10. FAQs. `keywords` drive the question guide's simple keyword matching.
   *    `suggested: true` shows the entry as a quick-question button. */
    faqs: [
    {
      id: "faq-feel",
      question: "What does an MRI feel like?",
      chip: "Sounds & sensations",
      suggested: true,
      keywords: ["feel", "feels", "sensation", "sensations", "loud", "noise", "noisy", "sound", "sounds", "hurt", "painful", "pain", "warm", "still", "earplugs", "headphones", "music"],
      answer:
        "An MRI scan is painless. The scanner makes loud knocking and buzzing sounds while it takes pictures, so you are usually offered ear protection. You will be asked to lie still, and some people notice the area being scanned feels slightly warm. Your MRI team can explain what to expect for your scan."
    },
    {
      id: "faq-anxious",
      question: "What if I feel anxious or don't like small spaces?",
      chip: "Feeling anxious",
      suggested: true,
      keywords: ["anxious", "anxiety", "nervous", "scared", "afraid", "worried", "claustrophobic", "claustrophobia", "small", "spaces", "panic", "enclosed"],
      answer:
        "Feeling anxious is common. Let your MRI team know before your appointment so they can talk you through the scan and the options available to you. During the scan, the team can see and hear you, and you can usually hold a call button to get their attention."
    },
    {
      id: "faq-speak",
      question: "Can I speak to the team during the scan?",
      chip: "Talking to the team",
      suggested: false,
      keywords: ["speak", "talk", "talking", "intercom", "call", "button", "contact", "communicate", "radiographer", "technologist"],
      answer:
        "Yes. The team stays nearby in the control room and can usually talk with you through an intercom between scans. You are typically given a call button to press if you need them."
    },
    {
      id: "faq-results",
      question: "When will I get my results?",
      chip: "Results",
      suggested: true,
      keywords: ["result", "results", "report", "findings", "radiologist", "outcome", "images"],
      answer:
        "Your images are reviewed by a specialist doctor, who sends a report to the provider who referred you. Your referring provider will share the results with you. Ask your MRI team how long reports usually take at your centre."
    },
    {
      id: "faq-duration",
      question: "How long will my appointment take?",
      chip: "How long it takes",
      suggested: true,
      keywords: ["long", "duration", "minutes", "hours", "take", "length", "wait", "arrive", "arrival", "early"],
      answer:
        "Scanning usually takes about 30 to 45 minutes. Please arrive 30 minutes before your appointment time to check in and change, and plan for about an hour in total."
    },
    {
      id: "faq-implants",
      question: "Is MRI safe if I have an implant or metal in my body?",
      chip: "Implants & metal",
      suggested: false,
      keywords: ["implant", "implants", "device", "devices", "pacemaker", "metal", "surgery", "screws", "plate", "piercing", "tattoo", "safe", "safety"],
      answer:
        "MRI uses a strong magnet. Most joint replacements, plates and screws are safe, but some devices such as pacemakers, stimulators, cochlear implants and some aneurysm clips need to be checked first. Fill in the pre-screen form on your booking page. If anything needs checking, one of our team will call you before your appointment."
    },
    {
      id: "faq-wear",
      question: "What should I wear?",
      chip: "What to wear",
      suggested: false,
      keywords: ["wear", "clothes", "clothing", "gown", "jewellery", "jewelry", "watch", "bra", "zip", "zipper", "changing"],
      answer:
        "Wear comfortable clothes with no metal zips, studs or underwire, and leave jewellery at home. Come without makeup, as some makeup contains metal. You may be asked to change into a gown."
    },
    {
      id: "faq-prepare",
      question: "Do I need to do anything special before my scan?",
      chip: "Preparing",
      suggested: false,
      keywords: ["prepare", "preparation", "eat", "drink", "food", "fasting", "fast", "medication", "medicine", "contrast", "dye", "injection", "sedation", "sedative", "instructions"],
      answer:
        "Your scan doesn't use contrast dye, so you can eat, drink and take your usual medicines as normal unless your doctor tells you otherwise. Arrive 30 minutes early, leave jewellery at home and come without makeup. Your full instructions appear on your booking page after you send your pre-screen form."
    }
  ]
};
