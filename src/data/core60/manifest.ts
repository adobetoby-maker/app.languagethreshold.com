// Built by TAC — 2026-10-19
// The Core 60 stage manifest: which trades have a data-driven Foundation and/or Master, written by
// the stage generator (docs/core60-architecture.md) alongside each stage file in
// src/data/core60/<langCode>/<stage>-<base>.json. An entry here is all it takes to register a
// stage: its catalog entry (MODULES), its step on the Core 60 path and its lazy-loaded curriculum.
// A stage that is not listed shows "Coming soon" on its trade's path.
// Roofing is not listed: its stages are hand-written (foundation-/master-roofing-curriculum.ts).
// master-electrician and master-nursing are listed: the Opus-generated files (20 lessons each)
// replaced the earlier Sonnet pilot, which had known Spanish errors.
// (npm run validate:core60 expects no unlisted stage files.)
// Check with: npm run validate:core60

import type { Core60ManifestEntry } from "../../lib/core60-stage-core.ts";

export const CORE60_MANIFEST: readonly Core60ManifestEntry[] = [
  {
    base: "accounting",
    language: "Spanish",
    nativeLanguage: "English",
    tradeLabel: "Accounting & Financial Services · Spanish",
    foundation: { blurb: "Ten guided lessons for first money conversations." },
    master: {
      blurb:
        "Twenty advanced conversations with changed information, clarification and practical closure.",
    },
  },
  {
    base: "accounting-english",
    language: "English",
    nativeLanguage: "Spanish",
    tradeLabel: "Accounting & Financial Services · English",
    foundation: { blurb: "Ten guided lessons for first money conversations." },
    master: {
      blurb:
        "Twenty advanced conversations with changed information, clarification and practical closure.",
    },
  },
  {
    base: "personal-money",
    language: "Spanish",
    nativeLanguage: "English",
    tradeLabel: "Personal Money & Banking · Spanish",
    foundation: { blurb: "Ten guided lessons for first money conversations." },
    master: {
      blurb:
        "Twenty advanced conversations with changed information, clarification and practical closure.",
    },
  },
  {
    base: "personal-money-english",
    language: "English",
    nativeLanguage: "Spanish",
    tradeLabel: "Personal Money & Banking · English",
    foundation: { blurb: "Ten guided lessons for first money conversations." },
    master: {
      blurb:
        "Twenty advanced conversations with changed information, clarification and practical closure.",
    },
  },
  {
    base: "travel-money",
    language: "Spanish",
    nativeLanguage: "English",
    tradeLabel: "Travel Money & Payments · Spanish",
    foundation: { blurb: "Ten guided lessons for first money conversations." },
    master: {
      blurb:
        "Twenty advanced conversations with changed information, clarification and practical closure.",
    },
  },
  {
    base: "travel-money-english",
    language: "English",
    nativeLanguage: "Spanish",
    tradeLabel: "Travel Money & Payments · English",
    foundation: { blurb: "Ten guided lessons for first money conversations." },
    master: {
      blurb:
        "Twenty advanced conversations with changed information, clarification and practical closure.",
    },
  },

  {
    base: "dance-team",
    language: "Spanish",
    nativeLanguage: "English",
    tradeLabel: "Dance Team",
    foundation: { blurb: "Ten beginner dance-team Spanish lessons." },
    master: { blurb: "Twenty rehearsal, teamwork and performance conversations." },
  },
  {
    base: "cosmetology",
    language: "Spanish",
    nativeLanguage: "English",
    tradeLabel: "Cosmetology: Hair & Nails",
    foundation: { blurb: "Ten beginner Spanish lessons with hair and nails from day one." },
    master: {
      blurb: "Twenty client consultations, design decisions and complete salon conversations.",
    },
  },
  {
    base: "or-cleaning",
    language: "Spanish",
    nativeLanguage: "English",
    tradeLabel: "OR Cleaning Crew · Spanish",
    foundation: { blurb: "Ten beginner Spanish lessons for OR cleaning teams." },
    master: {
      blurb: "Twenty Spanish lessons for training, reporting and difficult OR cleaning shifts.",
    },
  },
  {
    base: "place-directions",
    language: "Spanish",
    tradeLabel: "Place & Directions",
    foundation: { blurb: "Ten guided lessons: under, inside, beside, pick it up and place it." },
    master: {
      blurb:
        "Twenty applications: viewpoint, chained instructions, route changes, and clarification.",
    },
  },
  {
    base: "sound-like-a-native",
    language: "Spanish",
    tradeLabel: "Sound Like a Native",
    foundation: {
      blurb:
        "Ten guided sound lessons: physical mouth cues, consonant-linked vowel patter, clear words, and short conversations.",
    },
    master: {
      blurb:
        "Twenty transfer lessons: phrase rhythm, shadowing, clarification, and spontaneous conversation. Regional audio review is tracked separately.",
    },
  },
  {
    base: "spanish-cognates",
    language: "Spanish",
    tradeLabel: "Spanish Cognates",
    foundation: {
      blurb:
        "Ten guided lessons recognizing cognates, pronunciation and gender with English explanations.",
    },
    master: {
      blurb:
        "Twenty longer application and false-friend repair cases. Human review pending; practice is not certification.",
    },
  },
  {
    base: "spanish-usage-verbs",
    language: "Spanish",
    tradeLabel: "Spanish Usage-First Verbs",
    foundation: {
      blurb: "Ten initial lessons with English explanations and guided Spanish practice.",
    },
    master: {
      blurb:
        "Twenty applications with longer bilingual readings and independent practice. Human teaching review pending.",
    },
  },
  {
    base: "spanish-common-patterns",
    language: "Spanish",
    tradeLabel: "Spanish Common Grammar Patterns",
    foundation: {
      blurb: "Ten initial lessons with English explanations and guided Spanish practice.",
    },
    master: {
      blurb:
        "Twenty applications with longer bilingual readings and independent practice. Human teaching review pending.",
    },
  },
  {
    base: "spanish-102",
    language: "Spanish",
    tradeLabel: "Spanish 102",
    foundation: {
      blurb: "Ten guided lessons introducing the course focus. Spanish with English explanations.",
    },
    master: {
      blurb:
        "Twenty applications with longer readings and independent practice. Human language review pending; practice is not proficiency certification.",
    },
  },
  {
    base: "spanish-frequent-verbs",
    language: "Spanish",
    tradeLabel: "Spanish Frequent Verbs",
    foundation: {
      blurb: "Ten guided lessons introducing the course focus. Spanish with English explanations.",
    },
    master: {
      blurb:
        "Twenty applications with longer readings and independent practice. Human language review pending; practice is not proficiency certification.",
    },
  },
  {
    base: "spanish-conjugation-patterns",
    language: "Spanish",
    tradeLabel: "Spanish Conjugation Patterns",
    foundation: {
      blurb: "Ten guided lessons introducing the course focus. Spanish with English explanations.",
    },
    master: {
      blurb:
        "Twenty applications with longer readings and independent practice. Human language review pending; practice is not proficiency certification.",
    },
  },
  {
    base: "spanish-basics",
    language: "Spanish",
    tradeLabel: "Spanish 101",
    foundation: {
      blurb:
        "Start from zero: greetings, articles, plurals, pronouns, ser, estar, hay, numbers and questions.",
    },
    master: {
      userRole: "A Spanish 101 learner applying familiar grammar independently",
      blurb:
        "Twenty guided applications of beginner grammar. Revisit mistakes and build independence; this is practice, not proficiency certification.",
    },
  },
  {
    base: "japanese-basics",
    language: "Japanese",
    tradeLabel: "Japanese 101",
    foundation: {
      blurb:
        "Ten beginner lessons on kana, greetings, quantities, people, location, and asking for help. Draft awaiting fluent review.",
    },
    master: {
      userRole: "A Japanese 101 learner applying familiar language in everyday situations",
      blurb:
        "Twenty applied beginner situations with longer readings. Draft awaiting fluent review; this is practice, not certification.",
    },
  },

  {
    base: "military",
    language: "English",
    tradeLabel: "Military English",
    foundation: {
      blurb:
        "Ten beginner lessons: introductions, small-unit names, numbers, schedules, radio equipment, weapons vocabulary, and clarification in English with Spanish support.",
    },
    master: {
      blurb:
        "Twenty applied communication lessons: explain technical terms, clarify ambiguous radio messages, compare publications, brief accurately, and write clear handoffs in English.",
    },
  },
  {
    base: "american-football",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with football words like balón, casco and yarda before American Football Lesson 1.",
      userRole: "Beginner football player or fan learning Spanish",
      challengePrompts: [
        "Greet your new coach, say your name and position, and ask how to say a piece of gear in Spanish.",
        "Tell a teammate what time practice starts, your jersey number and how much you weigh.",
        "Tell the equipment manager what gear you need, like a mouthguard, gloves or another ball.",
        "Ask a fan at the stadium where your seat is, when the game starts and how much a ticket costs.",
        "Tell the coach that a teammate is hurt and politely ask for help.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: teach a new long snapper, say no to a full-pads practice in the heat, clear the field for lightning, answer a state auditor, and write the post-game report in Spanish.",
      userRole: "Head football coach leading a team in Spanish",
      challengePrompts: [
        "Teach a new long snapper his technique and have him teach it back to you in Spanish.",
        "Explain to a worried mother why her son is benched this Friday and answer her objection.",
        "Walk a state association auditor through your emergency action plan and how you protect concussion records.",
        "Talk through a near miss with the blocking sled with your assistant coach and agree on a fix without blame.",
        "Dictate the post-game report: score, injuries, ejections, and next week's plan.",
      ],
    },
  },
  {
    base: "auto-mechanic",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with shop words like carro, llanta and llave before Auto Mechanic Lesson 1.",
      userRole: "Beginner auto technician learning Spanish",
      challengePrompts: [
        "Greet a customer at the counter, say your name, and welcome them to the shop.",
        "Tell a coworker what time the appointment is and how many quarts of oil the manual lists.",
        "Ask the shop foreman where the jack, the gloves and the safety glasses are.",
        "Tell a customer their car is not ready yet and what time they can pick it up.",
        "Tell a coworker you don't understand, ask them to repeat slowly, and ask for help with a tool.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a new tech on lift safety, explain a snapped bolt to a waiting customer, refuse an improper request, walk an inspector through waste storage, and write the repair story in Spanish.",
      userRole: "Lead automotive technician running a shop floor in Spanish",
      challengePrompts: [
        "Train a new tech on lift-point placement and have them teach it back to you in Spanish, checking each point in the manufacturer's guide.",
        "Explain to a waiting customer why a seized bolt broke during the repair and propose two options with their cost and time.",
        "Answer an environmental inspector's questions about how your shop stores and labels used oil, coolant and filters.",
        "Talk a near miss through with the crew without blame and agree on the key-and-tag rule that changes starting today.",
        "Dictate the day's report: vehicles finished, parts substituted, problems found, and the plan for tomorrow.",
      ],
    },
  },
  {
    base: "baseball",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with baseball words like bate, guante and casco before Baseball / Béisbol Lesson 1.",
      userRole: "Beginner ballplayer or fan learning Spanish",
      challengePrompts: [
        "Greet your new teammates, say your name and jersey number, and ask how to say a piece of gear in Spanish.",
        "Tell your coach what time practice starts and how many buckets of balls you need.",
        "Tell a teammate if you are ready, tired or hurt, and say where the manager is.",
        "Ask a stadium worker where your seat, the restroom and gate 3 are.",
        "Ask a teammate to help you find your helmet and batting gloves before you bat.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: teach a relay system, tell a father his son can't pitch again, answer a scout, call a lightning stop, and write the series report in Spanish.",
      userRole: "Baseball manager leading a team in Spanish",
      challengePrompts: [
        "Teach a transfer player your cutoff and relay system and have him teach it back to you in Spanish.",
        "Explain to a worried parent why her son will not pitch today and what he can do instead to help the team.",
        "Answer a scout's rapid questions about your shortstop's season numbers and politely decline to share his medical history.",
        "Talk through a near miss in the batting cage with your staff without blame and agree on what changes tomorrow.",
        "Stop the game for lightning over the radio and hold firm when the opposing coach wants to keep playing.",
        "Dictate the day's report: results, pitchers used, injuries reported, roster needs, and tomorrow's plan.",
      ],
    },
  },
  {
    base: "bowling",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with bowling words like la bola, la pista and los pinos before Bowling Lesson 1.",
      userRole: "Beginner bowler learning Spanish",
      challengePrompts: [
        "Greet your league teammates, say your name, and ask how to say a bowling word in Spanish.",
        "Tell the front desk how many players you have and what time your reservation is.",
        "Ask a staff member where the restrooms, the bar and the parking lot are.",
        "Tell a teammate how much your ball weighs and whether it is heavy or light for you.",
        "Politely ask the staff for help when the machine on your lane stops working.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a new teammate, sort out a pinsetter breakdown with the mechanic, settle a lineup conflict, report a fall on the approach, and write the league report in Spanish.",
      userRole: "League team captain leading a bowling team in Spanish",
      challengePrompts: [
        "Teach a new teammate how handicap evens a league match and have them explain it back to you in Spanish.",
        "Explain to the mechanic and the rival captain exactly what happened when the pinsetter failed mid-frame, with the frame and pin count.",
        "Answer a league auditor's questions about how you record averages, handle prize money and protect members' personal data.",
        "Talk through a near miss at the ball return with a parent and a staff member without blaming anyone, and agree on what changes.",
        "Write the league night report: scores, the substitute, the protested frame, and what changes next week.",
      ],
    },
  },
  {
    base: "cardiology",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with words for the heart, the chest and the clinic before Cardiology Lesson 1.",
      userRole: "Beginner cardiology clinician learning Spanish",
      challengePrompts: [
        "Greet a patient in the exam room, say your name, and ask how they are today.",
        "Tell a patient their pulse, their weight and the time of their next appointment.",
        "Ask a patient if they have chest pain or shortness of breath and if they need a blanket.",
        "Ask a nurse where the patient's room is and when the blood test is.",
        "Tell a patient you speak a little Spanish and ask them to repeat more slowly.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a new telemetry tech, explain an unexpected cath finding to the family, report a post-cath bleed, answer an accreditation surveyor, and write the day's report in Spanish.",
      userRole: "Cardiologist leading a cardiology team in Spanish",
      challengePrompts: [
        "Teach a new telemetry tech to tell artifact from a real arrhythmia, then have them teach it back to you in Spanish.",
        "Explain to a patient's daughter why the cath showed more disease than expected and what the heart team proposes next.",
        "Talk a nurse through a near-miss heparin mix-up between two patients with the same last name, without blame.",
        "Answer an accreditation surveyor's questions about crash cart checks and the cath lab time-out in formal Spanish.",
        "Call back a patient after a remote ICD shock alert and confirm who you are speaking with before you share any details.",
        "Dictate the day's service report: procedures done, one incident, pending results, and tomorrow's plan.",
      ],
    },
  },
  {
    base: "catholic-ministry",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, greetings, numbers, ser and estar, questions and polite requests, taught with parish and sacrament words before Catholic Ministry Lesson 1.",
      userRole: "Beginner parish minister learning Spanish",
      challengePrompts: [
        "Greet a family at the church door, say your name, and welcome them to Mass.",
        "Tell a parent what time the baptism class starts and how many minutes it lasts.",
        "Tell a godparent which documents they need for the baptism and what they have to fill out.",
        "Ask a volunteer where the candles and the hymnals are and who has the key.",
        "Ask a parishioner to speak more slowly and repeat their name and phone number.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a new catechist, explain a missing baptism record to a family, handle a medical emergency at Mass, walk a fire inspector through the hall, and report to the pastor in Spanish.",
      userRole: "Deacon or parish coordinator leading ministry in Spanish",
      challengePrompts: [
        "Train a new catechist on how a class runs and have her teach it back to you in Spanish.",
        "Explain to a mother that her son's baptism record is missing and propose how to get it before Confirmation.",
        "Tell a youth volunteer he can't drive teens without permission forms, and offer a safe alternative.",
        "Talk through a near miss with a processional candle with the altar servers without blaming anyone, and agree on what changes.",
        "Walk a fire inspector through the parish hall before the festival and answer her questions about exits and extension cords.",
        "Write the report to the pastor after the confirmation retreat: attendance, problems, costs, and next steps.",
      ],
    },
  },
  {
    base: "construction-foreman",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers and feet and inches, ser and estar, questions and polite requests, taught with jobsite words before Construction Foreman Lesson 1.",
      userRole: "Beginner construction foreman learning Spanish",
      challengePrompts: [
        "Greet a new crew member, say your name and your role, and ask how to say a tool in Spanish.",
        "Tell a laborer what time the crew starts and how many boards and bags of cement you need.",
        "Ask a crew member where the ladder, the drill and the tape measure are.",
        "Tell a coworker whether the wall is level and the concrete is dry, and who the carpenter is.",
        "Tell a coworker you speak a little Spanish, ask them to repeat slowly, and ask for help with a beam.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a new laborer, explain a hidden footing problem to the owner, refuse an unsafe shortcut, walk a safety officer along the scaffold, and write the daily log in Spanish.",
      userRole: "Construction foreman leading a crew in Spanish",
      challengePrompts: [
        "Teach a new laborer to inspect a harness before use and have them teach the check back to you in Spanish.",
        "Explain to a homeowner why an old buried tank stops the footing work, and propose two options with their cost and time.",
        "Refuse an owner's request to remove a guardrail to save time, and offer a safe way to keep the schedule.",
        "Talk through a near miss with a slipping rebar bundle with the rigger and the laborer, without blame, and agree on what changes.",
        "Answer a safety officer's questions about how the scaffold is inspected, how often according to your plan, and who signs the tags.",
        "Write the daily log: work done, lost hours and their cause, who was notified, and tomorrow's plan.",
      ],
    },
  },
  {
    base: "construction-safety",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions, polite requests and getting help, taught with job-site safety words before Construction Safety Lesson 1.",
      userRole: "Beginner safety supervisor learning Spanish",
      challengePrompts: [
        "Greet a new crew member, say your name, and ask how to say a piece of safety gear in Spanish.",
        "Tell the crew what time the shift starts and when the break and lunch are.",
        "Ask a worker where the first-aid kit is and who is in charge today.",
        "Tell a crew member you need more water and another pair of gloves.",
        "Ask a coworker to repeat more slowly, then say there is an emergency and ask for help.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a new worker to inspect a harness, refuse an unsafe shortcut, talk through a near miss without blame, answer an owner's auditor, and write the weekly safety report in Spanish.",
      userRole: "Site safety officer leading crews in Spanish",
      challengePrompts: [
        "Teach a new laborer to inspect a harness and have them teach the steps back to you in Spanish.",
        "Explain to a building owner why you closed a work zone after finding a live conduit, and answer their concern about the schedule.",
        "Answer an owner's safety auditor who asks how your crew would rescue a worker hanging in a harness.",
        "Talk through a dropped-wrench near miss with the worker involved, without blame, and agree on one change for tomorrow.",
        "Say no to a foreman who wants to remove a guardrail for a delivery, and offer a safe alternative.",
        "Dictate the weekly safety report: observations, corrective actions, open items, and next week's focus.",
      ],
    },
  },
  {
    base: "dairy-farmer",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with dairy words like cow, milk, barn and parlor before Dairy Farmer Lesson 1.",
      userRole: "Beginner dairy worker learning Spanish",
      challengePrompts: [
        "Greet the milking crew, say your name, and ask how to say a farm word in Spanish.",
        "Tell your shift leader what time you start and how many pounds of milk a cow gives.",
        "Tell a coworker that the floor is slippery or a cow is sick, and say where she is.",
        "Ask a new coworker where the gloves and towels are and who is in charge.",
        "Ask a coworker for help moving cows to the barn and ask them to speak more slowly.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a new calf feeder, refuse to ship a treated cow, walk a welfare auditor through the barn, report a parlor injury, and write the week's herd report in Spanish.",
      userRole: "Herd manager leading a dairy crew in Spanish",
      challengePrompts: [
        "Train a new calf feeder to tube-feed colostrum and have them teach the steps back to you in Spanish.",
        "Explain to a cattle dealer why a treated cow can't leave until the label's withdrawal time is over, and hold your ground politely.",
        "Walk an animal welfare auditor through the transition barn and answer questions about your treatment and training records.",
        "Talk through a near miss at the manure pit with the crew without blaming anyone, and agree on what changes tomorrow.",
        "Settle an argument between the day and night milkers about parlor cleanup and get both to agree on a handover checklist.",
        "Write the week's herd report for the vet and owner: fresh cows, treatments, culls and next week's plan.",
      ],
    },
  },
  {
    base: "drywall",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with drywall words like mud, tape and trowel before Drywall Finisher Lesson 1.",
      userRole: "Beginner drywall finisher learning Spanish",
      challengePrompts: [
        "Greet the crew, say your name, and ask how to say trowel and mud pan in Spanish.",
        "Tell the foreman what time you start and how many sheets and buckets of mud you need.",
        "Tell a crew member whether the mud on the wall is wet, dry or ready to sand.",
        "Ask a new coworker where the ladder, the sandpaper and the screws are.",
        "Tell the foreman you don't understand and ask for help with a problem in a room.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a new taper, propose a change order for bowed studs, refuse an unsafe request, walk an inspector along a rated wall, and write the day's report in Spanish.",
      userRole: "Drywall finishing foreman leading a crew in Spanish",
      challengePrompts: [
        "Train a new helper to run the automatic taper and have them teach it back to you in Spanish.",
        "Explain to a homeowner why bowed studs must be fixed before hanging and propose a change order.",
        "Refuse a homeowner's request to scrape an untested popcorn ceiling and explain what must happen first.",
        "Talk through a near miss on a rolling scaffold with your crew without blaming anyone, and agree on a fix.",
        "Answer a building inspector's questions about screw spacing on a rated wall, citing the plans.",
        "Write the day's report: work done, rework, materials used, problems found, and tomorrow's plan.",
      ],
    },
  },
  {
    base: "electrician",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers and measurements, ser and estar, questions and polite requests, taught with electrician words like tools, wire and outlets before Electrician Lesson 1.",
      userRole: "Beginner electrician learning Spanish",
      challengePrompts: [
        "Greet the homeowner, say your name, and ask how to say a tool in Spanish.",
        "Tell your helper what time you start and how many rolls of wire you need.",
        "Ask the homeowner where the basement is and if you can go in.",
        "Tell a coworker the wire may be live and ask for the voltage tester.",
        "Tell a coworker you don't understand, ask them to speak slowly, and ask for help.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a helper on lockout, explain hidden old wiring to a homeowner, refuse an unsafe breaker swap, report a near miss, and write the day's report in Spanish.",
      userRole: "Licensed electrician leading a crew in Spanish",
      challengePrompts: [
        "Teach a new helper how to verify that a circuit is dead before touching it, and have them teach the steps back to you in Spanish.",
        "Explain to a homeowner why the old wiring found behind the wall needs a change order, and answer their objection about the cost.",
        "Walk a safety auditor through your lockout procedure and answer their questions about the log and who holds each lock.",
        "Talk through a near miss on a shared neutral with your crew without blame, and agree on what changes tomorrow.",
        "Dictate the day's report: circuits completed, materials used, problems found, and tomorrow's plan.",
      ],
    },
  },
  {
    base: "emergency-medicine",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers and vital signs, ser and estar, questions and polite commands, taught with ER words before Emergency Medicine Lesson 1.",
      userRole: "Beginner emergency physician learning Spanish",
      challengePrompts: [
        "Greet a patient in the ER, say your name, and ask how to say a body part in Spanish.",
        "Tell a nurse what time it is and read a patient's pulse and blood pressure aloud.",
        "Tell a nurse you need a wheelchair and another blanket for your patient.",
        "Ask a new nurse where the lab, the restroom and the waiting room are.",
        "Tell a nurse you don't understand the patient and ask for an interpreter.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a new resident, call back a patient after an X-ray overread, refuse an unsafe discharge, talk through a near miss, and write the transfer note in Spanish.",
      userRole: "Emergency physician leading an ER shift in Spanish",
      challengePrompts: [
        "Teach a new resident how patients flow from triage to disposition and have them teach it back to you in Spanish.",
        "Call back a patient whose X-ray overread found a fracture and explain why they need to return today.",
        "Tell a patient after sedation why you don't recommend that he drive home, and answer his objection.",
        "Talk through a mislabeled blood tube with the lab tech and the nurse, without blame, and agree on what changes.",
        "Answer a health-ministry auditor's questions about how verbal orders are checked and documented in your ER.",
        "Dictate the end-of-shift report: transfers, pending results, the incident, and what the next physician must follow up.",
      ],
    },
  },
  {
    base: "family-medicine",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with exam-room and clinic words before Family Medicine Lesson 1.",
      userRole: "Beginner family medicine clinician learning Spanish",
      challengePrompts: [
        "Greet a new patient in the exam room, say your name and role, and ask how they are.",
        "Tell a patient their weight, their blood pressure reading and the time of their next appointment.",
        "Ask a patient where it hurts, when it started and what medicines they take.",
        "Ask a patient to sit on the exam table, open their mouth and take a deep breath.",
        "Tell a patient you don't understand and offer to call an interpreter.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a new medical assistant, explain an insurance switch to a worried patient, direct an urgent call to 911, lead a no-blame near-miss huddle, and answer a chart auditor in Spanish.",
      userRole: "Family physician or NP leading a clinic team in Spanish",
      challengePrompts: [
        "Train a new medical assistant to take an accurate blood pressure and have them teach it back to you in Spanish.",
        "Explain to a worried patient why their insurance requires a different inhaler and answer their worry that it will work worse.",
        "Talk a frightened daughter on the phone through calling 911 for her father's sudden slurred speech.",
        "Lead a no-blame huddle about a vaccine that almost went to the wrong patient and agree on what changes tomorrow.",
        "Answer a payer auditor's questions about how your clinic documents consent and releases records.",
        "Dictate the day's report: patients seen, incidents, pending results, and follow-up calls for tomorrow.",
      ],
    },
  },
  {
    base: "fmg",
    language: "English",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, to be, questions, polite requests and survival phrases, taught with hospital and patient words before Medical English for FMGs Lesson 1.",
      userRole: "Beginner foreign medical graduate learning English",
      challengePrompts: [
        "Greet a nurse on your first day, say your name, and say where you are from.",
        "Tell a nurse a patient's temperature, pulse and blood pressure, and what time you checked them.",
        "Tell a coworker what you need for an exam: gloves, a gown and a thermometer.",
        "Ask a nurse where the lab, the pharmacy and the elevator are.",
        "Tell a doctor you don't understand, and ask them to repeat it and speak more slowly.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: teach an intern a protocol, explain an unexpected finding to a patient, lead a blame-free near-miss debrief, run the first minutes of a code, and write the discharge summary.",
      userRole: "Senior resident leading a hospital ward team in English",
      challengePrompts: [
        "Teach a new intern how an I-PASS handoff works and have them teach it back to you, including the contingency plan.",
        "Explain to a patient and her son that her CT also showed a small lung nodule, and propose a follow-up plan.",
        "Tell a patient who wants to drive home after sedation why you don't recommend it, and offer a safe alternative.",
        "Talk through a wrong-patient order that pharmacy caught, without blame, and agree on what the team will change.",
        "Answer a Joint Commission surveyor's questions about how restraint orders are written and renewed on your unit.",
        "Dictate the day's sign-out: new admissions, events, pending results, and the overnight plan for each patient.",
      ],
    },
  },
  {
    base: "framer",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers and measurements, ser and estar, questions and polite requests, taught with framing words before Framer Lesson 1.",
      userRole: "Beginner framing carpenter learning Spanish",
      challengePrompts: [
        "Greet a new coworker, say your name, and ask how to say the tool in your hand in Spanish.",
        "Tell a coworker what time lunch is and read off the length of a board in feet and inches.",
        "Tell the person in charge which tools you need today: the nail gun, an extension cord and gloves.",
        "Ask a new foreman where to park, where the restroom is, and when you start.",
        "Tell a coworker a board is warped and politely ask for a hand carrying a new one.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a new framer, explain a change order for a rotted sill, say no to notching a joist, walk the inspector through the frame, and write the day's log in Spanish.",
      userRole: "Lead framer running a residential crew in Spanish",
      challengePrompts: [
        "Train a new helper to use the framing nailer safely and have them teach the steps back to you in Spanish.",
        "Explain to a homeowner why a rotted sill plate needs a change order and answer their worry about cost and timing.",
        "Tell a plumber why he can't notch an I-joist and propose an option that the manufacturer's sheet allows.",
        "Walk a building inspector through the shear walls and hold-downs and answer their questions in a formal register.",
        "Talk the crew through a near miss with a tipping wall panel and agree on what changes tomorrow, without blaming anyone.",
        "Write the day's log: work done, materials used, problems found, and tomorrow's plan.",
      ],
    },
  },
  {
    base: "general-surgery",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with clinic and operating room words before General Surgery Lesson 1.",
      userRole: "Beginner surgeon or surgical PA learning Spanish",
      challengePrompts: [
        "Greet a patient in the clinic, say your name, and say that you are the surgeon.",
        "Tell a patient what time the surgery is and about how many hours it takes.",
        "Ask a patient their full name and date of birth, and read them back.",
        "Ask the scrub tech where the gloves are and say what you need.",
        "Tell a patient you don't understand, ask them to speak slowly, and say you will call an interpreter.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a new scrub tech, tell a family a case was converted to open, talk through a near miss without blame, answer a surveyor, and dictate the op note in Spanish.",
      userRole: "General surgeon leading an OR team in Spanish",
      challengePrompts: [
        "Teach a new circulating nurse why the count happens before closing and have her explain it back to you in Spanish.",
        "Tell a patient's son that a laparoscopic repair was converted to open because of adhesions, and answer his question about whether someone made a mistake.",
        "Explain to a post-op patient why you don't recommend that he leave today, and offer what you can do instead.",
        "Talk a circulator through a mislabeled-specimen near miss without blame and agree on one change to the process.",
        "Answer an accreditation surveyor's questions about how site marking and the time-out are done and documented in your OR.",
        "Dictate the brief op note: indication, findings, procedure, drains, specimens, and the plan for tonight.",
      ],
    },
  },
  {
    base: "gutters",
    language: "Spanish",
    tradeLabel: "Gutters",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with gutter words like canaleta, bajante and escalera before Gutter Installation Supervisor Lesson 1.",
      userRole: "Beginner gutter supervisor learning Spanish",
      challengePrompts: [
        'Greet a new installer, say your name, and ask how to say "downspout" in Spanish.',
        "Tell the crew what time you start and how many feet the first run measures.",
        "Ask the crew lead where the drill and the sealant are, and say what you need.",
        "Ask a homeowner politely to move the car and bring the dog inside.",
        "Tell a coworker you don't understand, and ask them to repeat slowly or help you.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a new installer, propose a change order for rotten rafter tails, stop work when a lift sinks, answer a building inspector, and write the day's report in Spanish.",
      userRole: "Gutter installation supervisor leading a crew in Spanish",
      challengePrompts: [
        "Train a new installer to set hidden hangers and have them teach the steps back to you in Spanish.",
        "Explain to a homeowner why rot behind the old gutter needs a carpenter and a change order, and answer their objection about cost.",
        "Answer a building inspector's questions about a box gutter, its outlets and overflow scuppers, checking each detail against the plan.",
        "Talk through a near miss with a long gutter section in the wind with your crew, without blame, and agree on what changes tomorrow.",
        "Dictate the day's report: footage installed, materials used, problems found, photos taken and tomorrow's plan.",
        "Call a worried homeowner about a rain delay, explain the new schedule and answer their questions about the unfinished work.",
      ],
    },
  },
  {
    base: "hockey",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with rink, gear and locker room words before Hockey Lesson 1.",
      userRole: "Beginner hockey player or coach learning Spanish",
      challengePrompts: [
        "Greet your new teammates in the locker room and say your name and jersey number.",
        "Tell the coach what time you arrive and how many pucks you need for the warm-up.",
        "Tell a teammate whether you are ready, tired or hurt, and where your helmet is.",
        "Ask a new coach where the locker room is, who the captain is, and when practice starts.",
        "Politely ask the equipment manager for tape, and ask them to speak more slowly.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: teach a call-up your system, refuse an order to injure an opponent, clear the rink when an alarm sounds, report a skate-cut injury, and write the club's game report in Spanish.",
      userRole: "Hockey coach leading a team in Spanish",
      challengePrompts: [
        "Teach a mid-season call-up your neutral-zone system and have him explain it back to you in Spanish.",
        "Tell the rink manager how a glass panel cracked in warm-up and propose a safe way to start the game.",
        "Refuse an order to injure the opponent's star and give your bench a clean plan for the third period.",
        "Talk through a puck that cleared the glass near fans with your staff, without blame, and agree on what changes.",
        "Guide a selected player through anti-doping control and answer his worried questions in formal Spanish.",
        "Dictate the club's game report: result, the injury details you may share, discipline, and the plan for the next game.",
      ],
    },
  },
  {
    base: "international-travel",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers and prices, ser and estar, questions and polite requests, taught with hotel, taxi and restaurant words before International Travel Lesson 1.",
      userRole: "Beginner traveler learning Spanish",
      challengePrompts: [
        "Greet the hotel clerk, say your name, and ask how to say a word in Spanish.",
        "Tell a museum ticket seller how many tickets you need and ask what time it closes.",
        "Tell the front desk that your room is dirty and that you need a towel.",
        "Ask a local where the bus stop is, when the bus comes, and how much the ticket is.",
        "Tell a stranger you don't understand, ask them to speak slower, and ask for help.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: teach your group the local transit, dispute rental car damage, say no to an unsafe boat trip, report an incident to an insurer, and send the day's update in Spanish.",
      userRole: "Group trip leader handling a day abroad in Spanish",
      challengePrompts: [
        "Explain how the transit card works to a travel companion and have them teach it back to you in Spanish.",
        "Explain to a rental agent that the scratch was already on the car and propose a fair way to settle it.",
        "Answer a park ranger's questions about your group's permits and the rules you will follow on the island.",
        "Talk through a near miss with a gas stove left on in your rental apartment without blaming anyone, and agree on what changes.",
        "Tell a boat operator and your friend why you will not board a boat without life jackets, and suggest a safer option.",
        "Write the day's report for your group and the insurer: what happened, what was solved, and tomorrow's plan.",
      ],
    },
  },
  {
    base: "k12-teacher",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with classroom, homework and school words before K–12 Classroom Lesson 1.",
      userRole: "Beginner K–12 teacher learning Spanish",
      challengePrompts: [
        "Greet a parent at pickup, say your name, and say which grade you teach.",
        "Tell a parent what time school starts, when recess is, and what time lunch is.",
        "Ask a new student where their backpack and notebook are and if they are ready.",
        "Ask a parent to sign the report card and send a note if their child is absent.",
        "Tell a parent you are learning Spanish and ask them to repeat more slowly.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a new aide, explain a hearing screening result to a parent, mediate a student conflict, radio the office during a seizure, and write up an incident for the principal in Spanish.",
      userRole: "Classroom teacher leading students, aides and families in Spanish",
      challengePrompts: [
        "Train a new aide on the dismissal pickup check and have them teach it back to you in Spanish.",
        "Explain to a worried father that a hearing screening, not laziness, explains his son's grades, and propose a plan.",
        "Tell a parent that her child cannot carry medicine in a backpack, explain the nurse's process, and answer her objection.",
        "Talk through a near miss at dismissal with your aide without blame and agree on what changes tomorrow.",
        "Walk a fire marshal through your classroom and answer questions about the exits and the evacuation map.",
        "Dictate the day's report for your principal: what happened, who you contacted, and what follows tomorrow.",
      ],
    },
  },
  {
    base: "lacrosse",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions, polite requests and getting help, taught with lacrosse words before Lacrosse Lesson 1.",
      userRole: "Beginner lacrosse player learning Spanish",
      challengePrompts: [
        "Greet a new teammate, say your name and jersey number, and ask how to say 'stick' in Spanish.",
        "Tell the coach what time practice starts and what the score of the game is.",
        "Tell the equipment manager what gear you have and what you still need.",
        "Ask a new coach where the locker room is and when the next game is.",
        "Tell the coach a teammate is hurt and ask someone to call for help.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a new assistant coach, start a backup goalie, say no to a parent, handle a player down on the field, and write the tournament report in Spanish.",
      userRole: "Head lacrosse coach leading a team in Spanish",
      challengePrompts: [
        "Teach a new assistant coach how the defensive slide works and have them teach it back to you in Spanish.",
        "Explain to a worried parent why their injured son will not play the semifinal, and answer their objection calmly.",
        "Walk a league safety auditor through your emergency plan and answer their questions about equipment checks and records.",
        "Talk through a near miss in a shooting drill with your assistant without blame and agree on what changes tomorrow.",
        "Dictate the tournament report: results, injuries referred to the trainer, equipment problems, and next week's plan.",
        "Call the opposing coach to reschedule a game on a flooded field and politely propose two new times.",
      ],
    },
  },
  {
    base: "landscaper",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with yard, plant and tool words before Landscaper Lesson 1.",
      userRole: "Beginner landscaper learning Spanish",
      challengePrompts: [
        "Greet a new crew member, say your name, and ask how to say rake in Spanish.",
        "Tell the crew lead what time you start and how many bags of soil you need.",
        "Ask a homeowner where the water spigot is and if they can put the dog inside.",
        "Describe the yard to a coworker: the grass is tall, the soil is dry and the gas tank is empty.",
        "Tell your crew lead you don't understand, ask them to speak more slowly, and ask for help.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a new crew member, explain a change order for buried debris, turn down unsafe tree work, walk a city inspector through an irrigation install, and write the day's report in Spanish.",
      userRole: "Landscape contractor leading a crew in Spanish",
      challengePrompts: [
        "Train a new crew member to run a string trimmer safely and have them teach the steps back to you in Spanish.",
        "Explain to a homeowner why buried concrete under the lawn means a change order, and answer their objection about the price.",
        "Tell a client politely why your crew will not trim branches touching a power line, and who they should call instead.",
        "Walk a city inspector through a new irrigation install and answer questions about the backflow device and the permit.",
        "Talk through a near miss on a wet slope with the mower operator without blame, and agree on what changes tomorrow.",
        "Dictate the day's report: work completed, materials used, delays, safety notes and tomorrow's plan.",
      ],
    },
  },
  {
    base: "lds-missionary",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with missionary words like chapel, scriptures and appointment before LDS Missionary Lesson 1.",
      userRole: "Beginner missionary learning Spanish",
      challengePrompts: [
        "Introduce yourself and your companion to someone on the street and say which church you are from.",
        "Tell a ward member what time sacrament meeting starts and which chapter and page you are reading.",
        "Ask a member where the chapel is, whether it is near or far, and who the bishop is.",
        "Tell your companion what you need for the day: the map, the address and the pamphlets.",
        "Tell a member you don't understand, ask them to speak more slowly, and ask for help with an address.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a new companion, move a baptism date with care, say no to an improper request, report a bike accident to the mission nurse, and write your weekly report in Spanish.",
      userRole: "Missionary trainer and district leader teaching in Spanish",
      challengePrompts: [
        "Train a new companion on nightly planning and have them teach it back to you in Spanish.",
        "Explain to an investigator couple why their baptism date has to move and answer their objection kindly.",
        "Answer a police officer's questions about where you knocked, at what time, and how to reach your mission office.",
        "Talk through a near miss on the walk home with your companion and agree on what changes tomorrow, without blame.",
        "Walk a landlord through your apartment safety checklist and answer his questions about the heater and smoke detector.",
        "Dictate your weekly report to the mission president: progress, problems, concerns, and next week's plan.",
      ],
    },
  },
  {
    base: "legal-immigration",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers and dates, ser and estar, questions and polite requests, taught with law office words before Legal & Immigration Lesson 1.",
      userRole: "Beginner immigration paralegal learning Spanish",
      challengePrompts: [
        "Greet a new client at the front desk, say your name and your role, and ask for their name.",
        "Tell a client the day and time of their next appointment and how many pages they need to sign.",
        "Ask a client if they have their passport and ID with them today.",
        "Ask a coworker where the interpreter is and when the client is coming.",
        "Tell a client you don't understand and ask them to repeat more slowly.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a new paralegal, tell a client about a problem in their case, refuse to backdate a document, handle a family's urgent detention call, and write the case notes in Spanish.",
      userRole: "Immigration attorney or paralegal leading a team in Spanish",
      challengePrompts: [
        "Train a new volunteer to assemble a filing packet and have them teach the steps back to you in Spanish.",
        "Tell a client that a prior removal order appeared in their records and propose a new plan for the case.",
        "Refuse a client's request to backdate a landlord letter and explain what you can do instead.",
        "Answer a funder's reviewer who asks how your office stores client files and signed consent forms.",
        "Talk through a near miss with a wrong A-number with your paralegal, without blame, and agree on a second check.",
        "Dictate the day's case notes: who you met, what changed, what is pending, and the next deadlines.",
      ],
    },
  },
  {
    base: "meatpacking-butcher",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with knife, cut, box and cooler words before Meatpacking & Butcher Lesson 1.",
      userRole: "Beginner butcher or meatpacking worker learning Spanish",
      challengePrompts: [
        "Greet a new line worker, say your name, and ask how to say a cut of meat in Spanish.",
        "Tell a coworker what time the shift starts and how many boxes go on the pallet.",
        "Tell a line worker that the floor is slippery and that your knife is dull.",
        "Ask a new coworker where the cooler, the restroom and the break room are.",
        "Tell the supervisor you have a small cut on your hand and ask for help.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a new boner, tell a hunter part of his deer is unusable, refuse to redate product, report a knife injury, and write the shift report in Spanish.",
      userRole: "Meatpacking floor supervisor leading a crew in Spanish",
      challengePrompts: [
        "Train a new boner to separate a chuck roll and have them teach the steps back to you in Spanish.",
        "Explain to a hunter why part of his deer can't be processed and offer what you can do instead.",
        "Tell your store manager you won't redate yesterday's ground beef and recommend what to do with it.",
        "Walk a food safety auditor through your sanitation records and answer questions about a missing entry.",
        "Talk through a forklift near miss at the freezer door with the crew and agree on one change, without blaming anyone.",
        "Dictate the shift report: pounds cut, saw downtime, lost yield, and tomorrow's plan.",
      ],
    },
  },
  {
    base: "medical-receptionist",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers and times, ser and estar, questions and polite requests, taught with front-desk words like cita, seguro and formulario before Medical Receptionist Lesson 1.",
      userRole: "Beginner medical receptionist learning Spanish",
      challengePrompts: [
        "Greet a patient at the front desk, say your name, and ask for the patient's name.",
        "Tell a patient what time the clinic opens and closes and which day it is closed.",
        "Tell a coworker what you need at the desk: pens, clipboards and more forms.",
        "Ask a new coworker where the restroom, the elevator and the lab are.",
        "Tell a patient you don't understand, ask them to speak more slowly, and ask a coworker for help.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a new receptionist, explain a denied claim or a provider out sick, say no to an improper request, report a lobby incident, and write the day's report in Spanish.",
      userRole: "Front-desk coordinator leading a medical reception team in Spanish",
      challengePrompts: [
        "Train a new receptionist on the check-in flow and have them teach it back to you in Spanish.",
        "Explain to a returning patient why his claim was denied under his old insurance and propose two ways to fix it.",
        "Say no politely to a patient who asks you to change the date on a work note, and explain what the clinic can do instead.",
        "Talk your team through a near mix-up of two patients with the same name, without blame, and agree on one change to check-in.",
        "Walk a compliance auditor through how your desk verifies photo ID, keeps signed consents and protects patient information.",
        "Dictate the day's front-desk report: visits, no-shows, payments taken, problems and tomorrow's plan.",
      ],
    },
  },
  {
    base: "nursing",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons on sounds, greetings, vital sign numbers, ser and estar, questions, polite requests and survival phrases, taught with nursing words before Nursing & Patient Care Lesson 1.",
      userRole: "Beginner nurse learning Spanish",
      challengePrompts: [
        "Greet a new patient, say your name, and tell them you are their nurse today.",
        "Tell a patient their temperature and pulse, and what time you will come back.",
        "Ask a patient if they need water, a blanket or help getting to the bathroom.",
        "Ask a coworker where the gloves are and who the patient's doctor is.",
        "Tell a patient you don't understand and say you will call an interpreter.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: precept a new nurse, read back a critical lab call, say no to an unsafe family request, debrief a near miss, and answer a surveyor in Spanish.",
      userRole: "Registered nurse leading patient care in Spanish",
      challengePrompts: [
        "Orient a new nurse to the double-check for a high-alert medication and have them teach it back to you in Spanish.",
        "Explain to a worried patient why the pharmacy sent a pill that looks different, after you confirm the change with the pharmacist.",
        "Take a critical lab result by phone, read it back, and report it to the physician in clear order.",
        "Lead a blame-free huddle about a near miss with two patients who share a last name and agree on what changes today.",
        "Answer an accreditation surveyor's questions about how your unit verifies patient identity before a blood draw.",
        "Dictate the end-of-shift summary: what happened, who was notified, what was done, and what the next shift must watch.",
      ],
    },
  },
  {
    base: "ob-gyn",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with clinic words like el bebé, la cita and la presión before OB/GYN Lesson 1.",
      userRole: "Beginner OB/GYN clinician learning Spanish",
      challengePrompts: [
        "Greet a patient in the waiting room, say your name and role, and ask her name.",
        "Tell a patient her appointment time and how many weeks pregnant she is.",
        "Ask a patient if she is tired or nervous, and tell her where her partner is waiting.",
        "Ask a new nurse where the lab, the scale and the bathroom are.",
        "Tell a patient you don't understand and say you are going to call an interpreter.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a new midwife, explain a transfer to a laboring patient, decline an unsafe request, call for help in a hemorrhage, and write the shift summary in Spanish.",
      userRole: "OB/GYN physician or midwife leading a labor unit in Spanish",
      challengePrompts: [
        "Train a new nurse to read the hospital's oxytocin protocol sheet and have her teach it back to you, reading each value aloud with its source.",
        "Explain to a laboring patient and her partner why she must transfer to another hospital, and answer their worries about the distance.",
        "Tell a patient who wants to leave during her induction what you do not recommend and why, and agree on what happens next.",
        "Talk through a near miss between two patients with the same last name with the nurse and lab tech, without blame, and agree on a fix.",
        "Answer a health department surveyor's questions about the emergency cart log and explain how checks are done on your unit.",
        "Dictate the night's summary for the morning team: births, a transfer, pending results, and who needs follow-up.",
      ],
    },
  },
  {
    base: "or-evs",
    language: "English",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: English sounds, numbers, to be, questions and polite requests, taught with OR cleaning words before OR Environmental Services Lesson 1.",
      userRole: "Beginner OR housekeeper learning English",
      challengePrompts: [
        "Greet a nurse at the start of your shift, say your name, and ask how to say a supply in English.",
        "Tell the charge nurse what time you start and how many boxes of gloves you need.",
        "Ask a coworker where the supply room is and who the supervisor is today.",
        "Tell a nurse the floor is wet and ask her politely to wait.",
        "Tell a nurse you don't understand and ask her to say it again slowly.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a new tech on turnover, explain a delay to a surgeon, say no to skipping dwell time, report a needlestick, and write the shift's cleaning log in English.",
      userRole: "OR EVS lead running a turnover team in English",
      challengePrompts: [
        "Train a new tech on top-to-bottom, clean-to-dirty turnover and have them teach it back to you in English.",
        "Explain to a surgeon why the next patient can't come in until the disinfectant's contact time on the label is over.",
        "Answer a surveyor's questions about how you clean the OR table, the mayo stand and the floor during a terminal clean.",
        "Talk through a near miss with a coworker without blame and agree on what changes on the next shift.",
        "Report a needlestick during turnover to the charge nurse, with times, and say what happens next per hospital policy.",
        "Write the end-of-shift cleaning log: rooms done, supplies short, problems found, and what the next shift needs to do.",
      ],
    },
  },
  {
    base: "orthopedics",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with clinic words like hueso, yeso and muletas before Orthopedics Lesson 1.",
      userRole: "Beginner orthopedic physician learning Spanish",
      challengePrompts: [
        "Greet a patient in the exam room, say your name and role, and ask how they are today.",
        "Tell a patient the day and time of their follow-up visit and how many weeks away it is.",
        "Tell a nurse what a patient needs: crutches, a sling or ice.",
        "Ask a new nurse where the X-ray room, the wheelchairs and the operating room are.",
        "Tell a patient you speak a little Spanish, ask them to repeat slowly, and ask for an interpreter.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: teach a new resident, explain a changed surgical plan to a family, debrief a wrong-site near miss, answer a hospital surveyor, and dictate the op note in Spanish.",
      userRole: "Orthopedic surgeon leading a fracture care team in Spanish",
      challengePrompts: [
        "Teach a new resident why one fracture gets a cast and another gets a plate, and have them teach it back to you in Spanish.",
        "Explain to a patient's daughter what you found during surgery and why the recovery plan has changed.",
        "Say no to a parent who wants a cast removed early for a big game, and offer a safe alternative.",
        "Talk through a wrong-site near miss with the OR team without blame and agree on what changes tomorrow.",
        "Answer a hospital surveyor's questions about how site marking, the time-out and implant logs are done.",
        "Dictate the op note: findings, what changed during the case, implants used, and the post-op plan.",
      ],
    },
  },
  {
    base: "pain-management",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with pain clinic and body words before Pain Management Lesson 1.",
      userRole: "Beginner pain clinician learning Spanish",
      challengePrompts: [
        "Greet a patient in the waiting room, say your name and ask how they are today.",
        "Ask a patient to rate their pain from 0 to 10, then tell them what time their next appointment is.",
        "Tell a patient what you need today: their ID, their insurance card or a urine sample.",
        "Ask a coworker where the procedure room is and when the next patient arrives.",
        "Tell a patient you don't understand, ask them to speak more slowly and offer an interpreter.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a new procedure nurse, postpone an injection and explain why, say no to driving after sedation, debrief a near miss, and dictate the day's report in Spanish.",
      userRole: "Pain physician or CRNA leading a procedure day in Spanish",
      challengePrompts: [
        "Train a new procedure nurse on the pre-injection time-out and have them teach it back to you in Spanish.",
        "Explain to a patient who drove two hours why today's injection must be postponed, and respond to their frustration.",
        "Walk a compliance auditor through how your procedure suite stores, logs and wastes controlled substances.",
        "Talk through a wrong-side near miss caught at the time-out with your team, without blame, and agree on one change.",
        "Tell a patient after sedation why he cannot drive himself home today, and help him arrange a safe ride.",
        "Dictate the day's report: procedures done, cases postponed, one incident, and tomorrow's plan.",
      ],
    },
  },
  {
    base: "physical-therapy",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions, polite commands and survival phrases, taught with physical therapy words before Physical Therapy Lesson 1.",
      userRole: "Beginner physical therapist learning Spanish",
      challengePrompts: [
        "Greet a new patient, say your name, and tell them you are their physical therapist.",
        "Tell a patient what time their next appointment is and how many sets of an exercise to do.",
        "Tell a coworker what you need for your patient: a walker, ice or a towel.",
        "Ask a coworker where the therapy gym, the parallel bars and the restroom are.",
        "Tell a patient you don't understand, ask them to speak slowly, and ask a coworker for help.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a new rehab aide, stop a session and escalate a warning sign, say no to an unsafe family request, walk a surveyor through the gym, and write the progress note in Spanish.",
      userRole: "Physical therapist leading a rehab team in Spanish",
      challengePrompts: [
        "Train a new rehab aide on a gait-belt transfer and have them teach it back to you in Spanish.",
        "Explain to a home health patient why you are stopping today's exercises and calling her doctor about new calf swelling.",
        "Tell a patient's son, kindly and firmly, why his father should not walk without the walker yet, and answer his objection.",
        "Answer an accreditation surveyor's questions about how gym equipment is cleaned and how fall risk is screened.",
        "Talk through a near miss with oxygen tubing with your aide, without blame, and agree on what changes tomorrow.",
        "Dictate the progress note: visits completed, objective measures, the patient's response, and the plan you are requesting.",
      ],
    },
  },
  {
    base: "plumber",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with plumbing words like pipe, faucet and leak before Plumber Lesson 1.",
      userRole: "Beginner plumber learning Spanish",
      challengePrompts: [
        "Greet a homeowner at the door, say your name, and say you are the plumber.",
        "Tell your helper what time you start and how many feet of pipe you need.",
        "Ask a homeowner where the bathroom, the kitchen and the water heater are.",
        "Tell a coworker that the drain is clogged and the faucet is loose.",
        "Tell a coworker you don't understand, ask them to repeat, and ask for help with a tool.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train an apprentice, explain hidden corroded pipe to a homeowner, refuse an unsafe request, stop work for a gas smell, and write the day's report in Spanish.",
      userRole: "Licensed plumber leading a crew in Spanish",
      challengePrompts: [
        "Teach a new helper to crimp a PEX fitting and check it with the gauge, then have them teach it back to you in Spanish.",
        "Explain to a homeowner why the corroded pipe found behind the shower wall changes the job, and answer their objection to the cost.",
        "Refuse a landlord's request to plug a dripping relief valve, explain the risk, and offer a safe next step.",
        "Answer a cross-connection inspector's questions about your test log and a missing vacuum breaker in a formal register.",
        "Talk through a near-miss trench collapse with your crew without blame and agree on what changes tomorrow.",
        "Dictate the day's report for the general contractor: work done, test results, delays, and tomorrow's plan.",
      ],
    },
  },
  {
    base: "ranch-cowboy",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with ranch words like vaca, corral and portón before Ranch & Cowboy Lesson 1.",
      userRole: "Beginner ranch hand learning Spanish",
      challengePrompts: [
        "Greet the ranch foreman, say your name, and say you are the new ranch hand.",
        "Tell a coworker what time you start and how many bales of hay you need.",
        "Tell the foreman if the gate is open or closed and which cow is sick.",
        "Ask a coworker where the saddle, the gloves and the pliers are.",
        "Ask a coworker for help at the chute and ask them to repeat more slowly.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a new hand, explain a pasture problem to the owner, say no to loading an unfit cow, report a horse wreck, and write the day's report in Spanish.",
      userRole: "Ranch foreman leading a cattle crew in Spanish",
      challengePrompts: [
        "Teach a new hand to read a cow's flight zone and have them teach it back to you in Spanish.",
        "Explain to the ranch owner why the herd must leave a pasture early and answer his objection about the cost.",
        "Walk a brand inspector through the shipping pens and explain why the count is three head short.",
        "Talk through a near miss with a protective cow at tagging, without blame, and agree on what changes tomorrow.",
        "Refuse a trucker's request to load a lame cow and explain the safer option calmly.",
        "Dictate the day's report: cattle worked, treatments recorded per the label, problems, and tomorrow's plan.",
      ],
    },
  },
  {
    base: "restaurant-hospitality",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with restaurant and hotel words before Restaurant & Hospitality Lesson 1.",
      userRole: "Beginner restaurant or hotel manager learning Spanish",
      challengePrompts: [
        "Greet a new cook, say your name and your job, and ask how to say a kitchen item in Spanish.",
        "Tell a server what time the shift starts and how many guests are coming tonight.",
        "Tell the busser which tables are free, dirty or ready.",
        "Ask a new dishwasher where the trays are, who the head chef is, and when they start.",
        "Tell a coworker you don't understand, ask them to speak slower, and ask for help in the kitchen.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a new dishwasher, walk an overbooked guest to a partner hotel, refuse one more round, handle a gas smell in the kitchen, and write the night's manager log in Spanish.",
      userRole: "Restaurant or hotel manager leading a team in Spanish",
      challengePrompts: [
        "Train a new dishwasher on the chemical station and have them teach it back to you, reading the product label aloud.",
        "Explain to a guest with a confirmed reservation why the hotel is full tonight and offer a room at a partner hotel.",
        "Refuse another round for an intoxicated guest politely and firmly, and offer water, food and a taxi instead.",
        "Talk through a near miss where an allergy order almost reached the table, without blame, and agree on tomorrow's fix.",
        "Answer a health inspector's questions about your sanitizer logs and explain how each procedure is done.",
        "Dictate the manager's log for the general manager: incidents, comps, staffing gaps and tomorrow's plan.",
      ],
    },
  },
  {
    base: "rock-climbing",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with climbing words like rope, harness and rock before Rock Climbing Lesson 1.",
      userRole: "Beginner climber learning Spanish",
      challengePrompts: [
        "Greet a new partner at the climbing gym, say your name, and ask how to say a piece of gear in Spanish.",
        "Tell your partner what time you want to start and how many bottles of water you have.",
        "Ask a local guide where the trail, the bathroom and the parking lot are.",
        "Tell your partner that the rock is loose here and ask them to wait a moment.",
        "Ask the front desk to speak more slowly and to give you a locker.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: teach a partner to clean an anchor, report a spinning bolt, talk a near miss through without blame, call a stop under rockfall, and write the trip report in Spanish.",
      userRole: "Lead climber running crag days with partners in Spanish",
      challengePrompts: [
        "Teach a new partner how to clean a sport anchor and have them teach the steps back to you in Spanish.",
        "Explain to your local partner why you lowered off below a bolt that spun, and propose who should be told about it.",
        "Answer a park ranger's questions about your group's arrival time, sector and permit during a nesting closure.",
        "Talk through a lowering near miss with the belayer and the climber without blame, and agree on what changes tomorrow.",
        "Call a stop on the radio when stones fall from the party above, and give your partner short, clear instructions.",
        "Dictate the day's trip report: routes climbed, gear retired according to the manufacturer, problems, and tomorrow's plan.",
      ],
    },
  },
  {
    base: "rugby",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with rugby words like the ball, the pitch and the team before Rugby Lesson 1.",
      userRole: "Beginner rugby player learning Spanish",
      challengePrompts: [
        "Greet your new teammates, say your name and jersey number, and ask how to say a piece of gear in Spanish.",
        "Tell the coach what time you arrive for practice and how many water bottles the team needs.",
        "Describe the pitch to a teammate: say if it is muddy, and if you are tired or ready.",
        "Ask a teammate where the locker room is, who the referee is and when the match starts.",
        "Tell the coach your knee hurts and ask for ice and the physio.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: teach a new lineout lifter, say no to a parent after a head knock, settle a dressing-room row, run a 112 call at training, and write the weekly report in Spanish.",
      userRole: "Rugby head coach leading a squad in Spanish",
      challengePrompts: [
        "Teach a new prop to lift in the lineout and have him teach the grip and the safe lowering back to you in Spanish.",
        "Explain to a worried parent why their child cannot go back on after a head knock, following the tournament doctor and the protocol.",
        "Narrate a disputed tackle to a citing commissioner with the minute, the shirt numbers and the score, without guessing.",
        "Talk through a near miss with a wind-blown goalpost with the groundsman, without blame, and agree on what changes tomorrow.",
        "Answer a federation auditor's questions about your first-aid kit, concussion log and coaches' certificates in formal Spanish.",
        "Dictate the weekly report for the director of rugby: results, availability, discipline and next week's plan, with no unnecessary medical detail.",
      ],
    },
  },
  {
    base: "siding",
    language: "Spanish",
    tradeLabel: "Siding",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, feet and inches, ser and estar, questions and polite requests, taught with siding words like ladder, wall and nails before Siding Installation Supervisor Lesson 1.",
      userRole: "Beginner siding supervisor learning Spanish",
      challengePrompts: [
        "Greet a new installer, say your name and role, and ask the names of two tools.",
        "Tell the crew what time you start, when the break is, and how long the wall is in feet.",
        "Ask a crew member where the ladder and the nail gun are and who has the house key.",
        "Ask a homeowner politely to move the car and close the gate.",
        "Tell a coworker you don't understand, ask them to speak slowly, and ask for help.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a new installer, explain hidden wall rot to a homeowner, refuse an unsafe request, walk a silica auditor through your cutting station, and write the day's report in Spanish.",
      userRole: "Siding supervisor leading an install crew in Spanish",
      challengePrompts: [
        "Teach a new installer how water moves behind the siding and have them explain each layer back to you in Spanish.",
        "Explain to a homeowner the water damage the crew found under a window and propose a change order before the wall is closed.",
        "Refuse a homeowner's request to box in the gas meter with siding and tell them who they should call instead.",
        "Talk through a near miss with a falling bundle of trim, without blame, and agree with the crew on what changes tomorrow.",
        "Answer a safety auditor's questions about how fiber cement is cut on this job and how the dust controls are checked.",
        "Dictate the day's report: walls finished, materials used, the delay and its cause, and tomorrow's plan.",
      ],
    },
  },
  {
    base: "soccer",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with soccer words like ball, field, cleats and bench before Soccer / Fútbol Lesson 1.",
      userRole: "Beginner soccer player learning Spanish",
      challengePrompts: [
        "Greet a new teammate, say your name and jersey number, and ask how to say a word in Spanish.",
        "Tell your coach what time you arrive for practice and how many cones you need.",
        "Ask a teammate where the locker room is and when the next match is.",
        "Tell the coach you are tired or your knee hurts, and ask for ice.",
        "Ask a fan at the stadium to take your photo and help you find your seat.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a new assistant coach, tell a club president no to an injured starter, clear the pitch in a lightning alert, face a safeguarding audit, and write the match report in Spanish.",
      userRole: "Soccer coach leading a team in Spanish",
      challengePrompts: [
        "Teach a new assistant coach how your high press works and have them teach it back to you in Spanish.",
        "Explain to a tournament director why your pitch is unplayable and propose a safe alternative field.",
        "Tell your club president why an injured striker will not start the derby, and answer his objection calmly.",
        "Talk through a near miss in the heat with your staff without blame and agree on what changes tomorrow.",
        "Answer a federation auditor's questions about how your academy protects young players and their data.",
        "Dictate the official match report: result, cards, crowd incidents, and what the league needs to know.",
      ],
    },
  },
  {
    base: "social-work",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with hospital social work words like family, housing, rent and discharge before Social Work Lesson 1.",
      userRole: "Beginner hospital social worker learning Spanish",
      challengePrompts: [
        "Greet a patient in the hospital room, say your name, and say you are the social worker.",
        "Tell a family member what time the appointment is and what day the patient goes home.",
        "Ask a patient how many people live at home and who helps them there.",
        "Ask a patient to bring an ID and the insurance card, and to sign a form.",
        "Tell a patient you don't understand, ask them to speak slowly, and say you will get an interpreter.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a new case manager, explain a delayed discharge to a family, refuse an improper records request, answer an accreditation surveyor, and write the clinic handoff in Spanish.",
      userRole: "Hospital case manager leading discharge planning in Spanish",
      challengePrompts: [
        "Train a new case manager on the discharge-day steps and have them teach the steps back to you in Spanish.",
        "Explain to a family that no nearby rehab bed is available, and compare a farther facility with going home with home health.",
        "Tell an adult son why you cannot give him his father's records or his benefits check, and explain what he can do instead.",
        "Answer an accreditation surveyor's questions about where the interpreter and the patient's consent are documented in a discharge chart.",
        "Talk through a near miss on a discharge ride with the transport coordinator and agree on a new address check, without blaming anyone.",
        "Dictate the day's report: patients seen, referrals sent, barriers found, and tomorrow's plan.",
      ],
    },
  },
  {
    base: "sport-fishing",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with boat, bait and catch words before Sport Fishing Lesson 1.",
      userRole: "Beginner sport angler learning Spanish",
      challengePrompts: [
        "Greet the captain at the dock, say your name and where you are from, and ask how he is.",
        "Ask the mate what time you leave, how long the trip is, and how much the fish weighs.",
        "Tell the mate you need ice, sunscreen and more bait, and ask if there is a bathroom.",
        "Ask the captain where the fish are, why they are not biting, and which lure is best.",
        "Say you feel seasick, ask the mate to speak more slowly, and ask for help with the rod.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: coach a beginner through a fight, fix the plan when the boat or bait falls through, say no to an unsafe run, report a hook injury, and write a billfish tag report in Spanish.",
      userRole: "Sport angler leading a fishing group in Spanish",
      challengePrompts: [
        "Teach a first-time partner how circle hooks work and have them explain it back to you in Spanish.",
        "Tell the outfitter that the replacement boat won't work for your elderly father and propose a fair alternative.",
        "Answer a fisheries inspector's questions at the dock about your license, the boat's permit and the fish in your cooler.",
        "Talk through a near miss with a wrapped line with the mate, without blame, and agree on what changes tomorrow.",
        "Write the tag report for a released sailfish: time, place, estimated size, condition and how it swam away.",
      ],
    },
  },
  {
    base: "sports-hobbies",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with gym, court and trail words before Sports & Hobbies Lesson 1.",
      userRole: "Beginner recreational athlete learning Spanish",
      challengePrompts: [
        "Greet a new teammate at the court, say your name, and ask what position they play.",
        "Tell a gym buddy what time you train and how many sets and reps you do.",
        "Tell the front desk what you need today: a towel, a mat or a locker.",
        "Ask a club teammate where the locker rooms are and when the next game is.",
        "Tell a teammate your knee hurts, say you need a break, and ask for help.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: teach a new teammate, fix a double-booked field, say no to a risky jump, report a trail injury, and write the club's trip report in Spanish.",
      userRole: "Club captain leading a recreational group in Spanish",
      challengePrompts: [
        "Teach a new teammate the 5-1 volleyball rotation and have them explain it back to you in Spanish.",
        "Explain to the park's field coordinator that your booked field was given away, and propose two other options.",
        "Talk a hiking club member through a close call on a steep descent without blaming anyone, and agree on one change.",
        "Answer an insurance auditor's questions about your club's waivers, medical forms and first-aid kit.",
        "Dictate the club's trip report: who came, what changed on the route, any injuries, and next steps.",
      ],
    },
  },
  {
    base: "tennis",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with court, racket and ball words before Tennis Lesson 1.",
      userRole: "Beginner tennis player learning Spanish",
      challengePrompts: [
        "Greet a new player at the club, say your name, and ask how to say racket in Spanish.",
        "Tell your partner what time the court is booked and how many cans of balls you have.",
        "Ask the front desk if court 2 is free and where the locker rooms are.",
        "Tell the coach what you need before practice: water, sunscreen or new balls.",
        "Tell a player your ankle hurts and ask them to call the coach.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train an assistant coach, move a lesson off a cracked court, tell a parent their injured child can't play, clear the courts when thunder rolls in, and write the club report in Spanish.",
      userRole: "Club tennis coach leading lessons and juniors in Spanish",
      challengePrompts: [
        "Teach a new assistant coach to hand-feed balls safely to young children and have them teach it back to you in Spanish.",
        "Explain to a private client why their usual court is closed today and offer two options they can accept.",
        "Tell a parent calmly why their injured child should not play the semifinal, and answer their objection.",
        "Talk through a ball machine near miss with a teenage helper without blame and agree on a new rule for tomorrow.",
        "Answer a federation auditor's questions about coach licenses, the first aid kit and photo consent for minors.",
        "Dictate the day's tournament report: matches played, delays, injuries, messages sent and what changes next weekend.",
      ],
    },
  },
  {
    base: "travel-airport-luggage",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with flight, gate and luggage words before Airports & Lost Luggage Lesson 1.",
      userRole: "Beginner traveler learning Spanish for airports",
      challengePrompts: [
        "Greet the check-in agent, say your name, and hand over your passport and reservation.",
        "Tell an agent your flight number, your seat and what time your flight leaves.",
        "Ask an airport worker where the restroom and the currency exchange are.",
        "Describe your suitcase to an airport worker: its color, its weight in kilos, and whether it is heavy.",
        "Tell an agent you don't understand, ask if they speak English, and ask for the information desk.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: coach a travel companion, sort out a misrouted bag, refuse an improper request, report an incident to staff and customs, and write and settle your baggage claim in Spanish.",
      userRole: "Trip leader handling airports and lost bags in Spanish",
      challengePrompts: [
        "Teach a first-time flyer how a connection with a bag recheck works and have them explain it back to you in Spanish.",
        "Tell the transfer desk what the check-in agent promised about your bag and agree on a fix before the connection closes.",
        "Refuse a stranger's request to check his package under your name, then calmly tell airport staff what happened.",
        "Talk through a near miss at the baggage belt with the ground supervisor without blaming anyone.",
        "Answer a customs officer's questions in secondary inspection about the gear you declared and why you carry it.",
        "Write a formal claim for your delayed bag with the dates, reference, expenses and attached receipts, and say what you request.",
      ],
    },
  },
  {
    base: "travel-breakfast",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers and prices, ser and estar, questions, no and more, and polite requests, taught with coffee and breakfast words before Breakfast & Cafés Lesson 1.",
      userRole: "Beginner traveler learning Spanish for cafés and breakfast",
      challengePrompts: [
        "Greet the server, say your name, and ask how to say a breakfast food in Spanish.",
        "Ask the barista for 2 coffees and 3 pieces of sweet bread, then check the total in pesos.",
        "Tell the server you are hungry and ask for a napkin, a spoon and more cream.",
        "Ask a hotel host where the restroom and the terrace are and when breakfast starts.",
        "Tell a busy server you don't understand and ask them to speak more slowly.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: teach a friend how café ordering works, read an allergen chart, refuse an unsafe food shortcut, report an allergic reaction, and write the hotel an incident summary in Spanish.",
      userRole: "Traveler leading a group's breakfasts in Spanish",
      challengePrompts: [
        "Teach a travel companion how ordering at a Spanish bar counter works and have them explain it back to you in Spanish.",
        "Explain to the hotel manager that the included breakfast room is closed and propose a fair alternative they can accept.",
        "Decline politely but firmly when a server offers to scrape the nuts off a pastry for a friend with a nut allergy.",
        "Talk through a near miss with mislabeled gluten-free bread with the baker, without blame, and agree on what changes.",
        "Answer a health inspector's formal questions about what was served at breakfast and when your friend's symptoms began.",
        "Write the hotel a short incident summary: what happened, when, who helped, and what you are asking them to do.",
      ],
    },
  },
  {
    base: "travel-daily-life-services",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with laundry, haircut, post office and phone-shop words before Daily Life & Personal Services Lesson 1.",
      userRole: "Beginner traveler learning Spanish for daily errands",
      challengePrompts: [
        "Greet a barber, say your name, and say you have an appointment at 4.",
        "Tell a laundromat attendant how many kilos of clothes you have and ask what time they will be ready.",
        "Ask a neighbor where the post office and the pharmacy are.",
        "Tell a phone-shop worker you need a SIM card and ask how much it costs.",
        "Tell a coworking host your outlet is not working and politely ask for help.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: teach a newcomer how local services work, rework a repair with a tailor, refuse a risky request from a host, report an incident or emergency, and file a written claim in Spanish.",
      userRole: "Independent traveler running daily life and errands in Spanish",
      challengePrompts: [
        "Teach a newly arrived traveler how the local laundromat works and have them explain it back to you in Spanish.",
        "Explain to your host why you won't leave the key under the doormat and propose a safer way to hand it over.",
        "Check a gas inspector's ID with the company, then go through the rental with them and answer their questions.",
        "Tell your host about a travel adapter that sparked, without blaming anyone, and agree on what changes before tonight.",
        "Write a formal claim for a lost parcel with dates, the tracking number, the contents, and what you want done.",
        "Do the checkout walkthrough with your host and agree on the conditions for getting your deposit back.",
      ],
    },
  },
  {
    base: "travel-dinner",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with table, menu, wine and dinner words before Dinner & Special Meals Lesson 1.",
      userRole: "Beginner traveler learning Spanish for dining out",
      challengePrompts: [
        "Greet the host, say your name, and ask how to say spoon or napkin in Spanish.",
        "Tell the host how many people are in your group and what time you want to eat.",
        "Tell the server whether your soup is hot, cold, salty or delicious.",
        "Ask the server where the restroom is and what the local dish is.",
        "Tell the server you don't understand and ask them to speak more slowly.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: teach a friend how a pintxos bar works, fix a lost pre-order, stop a friend driving after a winery lunch, call 112 from a smoky cellar, and write an insurance report in Spanish.",
      userRole: "Traveler leading a group's special dinners in Spanish",
      challengePrompts: [
        "Explain how a local bar's ordering system works to a friend, then have them teach it back to you in Spanish.",
        "Tell the manager that a dish you pre-ordered was never prepared, and propose two alternatives that would work for your group.",
        "Talk through a near miss at the table with the staff without blaming anyone, and agree on what changes for the rest of the meal.",
        "Explain to a friend why they should not drive after a long wine lunch, and answer their objection calmly.",
        "Give a police officer a clear statement about a phone stolen from your terrace table, including times and numbers.",
        "Dictate the evening's summary for your travel insurer: what happened, who helped, what was paid, and what happens next.",
      ],
    },
  },
  {
    base: "travel-guides-attractions",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with tour, ticket and museum words before Guides, Tours & Attractions Lesson 1.",
      userRole: "Beginner traveler learning Spanish for tours",
      challengePrompts: [
        "Greet a tour guide, say your name, and ask how to say 'backpack' in Spanish.",
        "Tell the ticket seller how many people you are and ask what time the tour starts.",
        "Ask a museum worker where the restroom is and whether the museum is open today.",
        "Tell the guide you need a map and want to pay by card.",
        "Say you don't understand and ask the guide to speak more slowly, please.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: brief your travel group, fix a botched booking, report a lost passport to tourist police, call for help in a storm, and write to the agency for a refund in Spanish.",
      userRole: "Independent traveler leading a group trip in Spanish",
      challengePrompts: [
        "Teach two friends tomorrow's day-trip plan step by step and have them explain it back to you in Spanish.",
        "Explain to a tour agent why the bus alternative doesn't work for your group and propose a fair solution.",
        "Answer a park ranger's questions about your group's permit, route and planned return time.",
        "Talk through a kayak near miss with the operator without blaming anyone and agree on what changes next time.",
        "Tell a friend you won't climb past the rope with them, give your reasons and suggest a safer plan.",
        "Dictate the day's trip report for your group: what happened, what it cost, what's still pending and tomorrow's plan.",
      ],
    },
  },
  {
    base: "travel-hotels-lodging",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with hotel words like key, room, towel and luggage before Hotels & Lodging Lesson 1.",
      userRole: "Beginner traveler learning Spanish for hotel stays",
      challengePrompts: [
        "Greet the receptionist, say your name, and ask how to say towel in Spanish.",
        "Tell the front desk how many nights and people you have and what time you arrive.",
        "Ask the receptionist where the elevator, the restaurant and the parking are.",
        "Tell the housekeeper you need toilet paper and another pillow, and say thank you.",
        "Tell a hotel employee you don't understand the Wi-Fi password and ask for help.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: teach your group the house rules, turn down a host's improper request, report an accident or a night-time leak, answer a city inspector, and file a formal complaint in Spanish.",
      userRole: "Traveler leading a group stay in hotels and rentals in Spanish",
      challengePrompts: [
        "Teach a fellow guest the house rules of your rental building and have them explain the rules back to you in Spanish.",
        "Explain the damp smell and mold you found behind a wardrobe to the host and propose a fair fix.",
        "Answer a city inspector's formal questions about how you booked the apartment and how you received the keys.",
        "Talk through a near miss with a loose balcony railing with the maintenance worker, without blaming anyone.",
        "Dictate a formal complaint: what happened, when, what the hotel offered, and what you are asking for.",
      ],
    },
  },
  {
    base: "travel-lunch",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with lunch words like tacos, tortas and la cuenta before Lunch & Casual Dining Lesson 1.",
      userRole: "Beginner traveler learning Spanish to eat lunch out",
      challengePrompts: [
        "Greet a server, say your name, and ask how to say a dish in Spanish.",
        "Tell a host how many people you are and what time you will arrive for lunch.",
        "Ask a counter worker for a spoon, a napkin and a glass of water.",
        "Ask a local where the market is and whether the fonda there is open.",
        "Tell a server you don't understand and ask them to repeat more slowly.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: teach a friend the lunch menu, sort out a wrong or sold-out dish, talk through an allergen near miss, answer a health inspector, and write an honest review in Spanish.",
      userRole: "Independent traveler leading group lunches in Spanish",
      challengePrompts: [
        "Teach a travel companion how the menú del día works and have them explain it back to you in Spanish.",
        "Explain to the cook that a vegetarian dish was made with meat stock and propose a fair fix for your friend.",
        "Talk through an allergen near miss with the server without blame and agree what both sides will check next time.",
        "Answer a health inspector's formal questions about a lunch that made your friend ill, with clear times and details.",
        "Call a restaurant to change a group booking, then confirm the new time and number of people by text.",
        "Write a balanced review of a lunch where the food was excellent but the service had one problem.",
      ],
    },
  },
  {
    base: "travel-markets-souvenirs",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, kilos and pesos, ser and estar, questions and polite requests, taught with market and craft words before Markets & Souvenirs Lesson 1.",
      userRole: "Beginner traveler learning Spanish for markets",
      challengePrompts: [
        "Greet a vendor, say your name, and ask how to say a fruit in Spanish.",
        "Ask a cheese seller what time the stall closes, then order half a kilo.",
        "Tell a vendor you need a box for a gift and ask if they have one.",
        "Ask a vendor where the restroom and the craft stalls are.",
        "Tell a vendor you don't understand and ask them to speak more slowly.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: teach a friend to read a glaze label, fix a commission gone wrong, refuse an improper customs request, report a market injury, and file a damage claim in Spanish.",
      userRole: "Independent traveler leading a market trip in Spanish",
      challengePrompts: [
        "Teach a friend how to check a ceramic for cracks and glaze before paying, then have them teach it back to you in Spanish.",
        "Explain to a weaver that your commissioned rug came out in the wrong colors and propose a fair solution.",
        "Answer an agricultural inspector's questions about the cheese, seeds and coffee in your bag, with your receipts in hand.",
        "Talk through a near miss with a cook who almost served peanut sauce to your allergic friend, without blaming anyone.",
        "Dictate a damage claim for a broken shipped vase: what you bought, how it was packed, what arrived, and what you request.",
      ],
    },
  },
  {
    base: "travel-pharmacy-health",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with pharmacy and travel health words before Pharmacy & Traveler Health Lesson 1.",
      userRole: "Beginner traveler learning Spanish for pharmacy and clinic visits",
      challengePrompts: [
        "Greet the pharmacist, say your name, and ask how to say a medicine word in Spanish.",
        "Ask the clinic receptionist what time the clinic opens today and what time it closes.",
        "Tell the pharmacist you are a tourist, you are sick, and you need tissues and water.",
        "Ask the optician where you sign, and ask for a receipt for your insurance.",
        "Ask the receptionist to repeat slowly, then give your name and phone number.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: teach a companion to read a label, fix a wrong pharmacy box, relay a dispatcher's instructions to bystanders, declare medicines at customs, and write an insurance claim in Spanish.",
      userRole: "Traveler managing health needs for self and companions in Spanish",
      challengePrompts: [
        "Teach a travel companion how to read a medicine label and have them explain it back to you in Spanish.",
        "Explain to a pharmacist that the box you were given does not match your receipt and ask them politely to check it.",
        "Answer a customs officer's questions about the prescription medicines in your luggage and show your doctor's letter.",
        "Talk through a near miss with a friend who almost took a double dose and agree on a simple system, without blame.",
        "Stay on the line with an emergency dispatcher and relay their instructions to bystanders in short, clear commands.",
        "Dictate a summary of the day for your insurer: what happened, where you got care, the costs, and the documents you have.",
      ],
    },
  },
  {
    base: "travel-problems-services",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with travel-trouble words like passport, SIM and laundry before Problems, Services & Recovery Lesson 1.",
      userRole: "Beginner traveler learning Spanish",
      challengePrompts: [
        "Greet a hotel receptionist, say your name and room number, and ask how to say 'charger' in Spanish.",
        "Tell a laundromat attendant how many kilos of clothes you have and what time you need them.",
        "Ask a phone-shop worker where the chips are, how much one costs, and when the shop closes.",
        "Ask a station worker where the restroom is and whether it is open or closed.",
        "Tell a public-service employee you don't understand, ask if they speak English, and ask who can help you.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: teach a companion your backup plan, correct a police report before signing, refuse to leave your passport, call emergency services, and write an insurance claim in Spanish.",
      userRole: "Independent traveler leading their own recovery in Spanish",
      challengePrompts: [
        "Teach a travel companion your plan for a lost phone, then have them explain it back to you in Spanish.",
        "Explain to a hostel receptionist why you won't leave your passport as a deposit, and offer a reasonable alternative.",
        "Answer a migration officer's questions about why your emergency passport has no entry stamp.",
        "Talk through how you almost got into a fake airport taxi without blaming anyone, and agree on what changes next time.",
        "Write the summary for your insurance claim: what was stolen, when and where, the report number, and what you attach.",
        "Leave a voice message for your host explaining that your arrival is delayed by a day and politely asking about their options.",
      ],
    },
  },
  {
    base: "travel-roadside-mechanics",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with car, tire and tow truck words before Roadside Help & Mechanics Lesson 1.",
      userRole: "Beginner traveler learning Spanish for car trouble",
      challengePrompts: [
        'Greet a mechanic, say your name, and ask how to say "tire" in Spanish.',
        "Tell a tow operator the kilometer marker where you are and what time it is.",
        "Tell a mechanic what you need: gas, water or a spare tire.",
        "Ask a gas station worker where the nearest repair shop is and when it opens.",
        "Ask a mechanic to speak slowly and write the price down for you.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: brief your co-driver, take a mechanic's call about a newly found fault, refuse unsafe roadside help, answer a traffic officer, and write the insurance claim in Spanish.",
      userRole: "Independent traveler leading a breakdown day in Spanish",
      challengePrompts: [
        "Teach a travel companion what to do if the car fails on a mountain road and have them teach it back to you in Spanish.",
        "Explain to the rental agent why the substitute car won't work for your group and negotiate a better option.",
        "Answer a traffic officer's questions about your breakdown, giving times, the road marker, the plate and your documents.",
        "Talk through a near miss on the shoulder with your companion without blame and agree on what you'll do differently.",
        "Turn down a stranger's unsafe offer of roadside help politely and suggest a safer way they can assist.",
        "Dictate the day's report for your travel insurer: what failed, who helped, what you paid, and what happens tomorrow.",
      ],
    },
  },
  {
    base: "travel-scooter-car-rental",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with words for scooters, helmets, keys and fuel before Vespa, Scooter & Car Rental Lesson 1.",
      userRole: "Beginner traveler learning Spanish to rent scooters and cars",
      challengePrompts: [
        "Greet the rental clerk, say your name, and say you have a reservation.",
        "Tell the clerk how many days you want the car and what time you will return it.",
        "Ask a parking attendant where the parking lot is and how much it costs per hour.",
        "Call roadside help, say you speak little Spanish, and ask for help with a flat tire.",
        "Ask the clerk politely for a copy of the contract and a receipt.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: teach a friend the scooter, handle a warning light with the agency, fill out an accident report, meet an insurance assessor, and negotiate a fair return in Spanish.",
      userRole: "Lead traveler renting and riding for a group in Spanish",
      challengePrompts: [
        "Teach a friend the scooter's brakes and indicators in a quiet lot and have them teach it back to you in Spanish.",
        "Explain to the rental agent on the phone why a dashboard warning light means you want a replacement car, and answer their pushback.",
        "Walk an insurance assessor through your accident report and answer formal questions about the time, the place and the damage.",
        "Talk through a near miss with a bus with your riding partner, without blame, and agree on what changes tomorrow.",
        "Dictate an email to the agency summarizing the day: route, fuel, incidents, photos taken and what you need from them.",
      ],
    },
  },
  {
    base: "travel-shopping-essentials",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers and sizes, ser and estar, questions and polite requests, taught with shopping words before Shopping & Essentials Lesson 1.",
      userRole: "Beginner traveler learning Spanish for shopping",
      challengePrompts: [
        "Greet a clerk, say your name, and ask how to say charger in Spanish.",
        "Ask a clerk what time the store closes and say how many pairs of socks you want.",
        "Tell a clerk whether a shirt is tight, loose or comfortable, and ask for another color.",
        "Ask a store worker where the pharmacy, the register and the restroom are.",
        "Tell a clerk you don't understand, ask them to speak more slowly, and ask for help.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: coach a fellow traveler on tax refunds, fix a defect with a store, refuse a padded receipt, report a slip in a store, and write your lost-bag claim in Spanish.",
      userRole: "Independent traveler solving shopping problems in Spanish",
      challengePrompts: [
        "Teach a fellow traveler how a store's tax refund works and have them explain it back to you in Spanish.",
        "Explain to a customer-service agent that a jacket's zipper broke on day two, and propose a repair or a partial refund.",
        "Turn down a clerk who offers to write a higher total on your receipt for the airline, and say why.",
        "Talk through a near miss with a falling display with the floor manager and agree on one change, without blaming the stock clerk.",
        "Answer a customs officer's questions about your tax-free goods and show the receipts and unused items.",
        "Dictate your lost-luggage expense claim: what you bought, why, the totals, and the receipts you're attaching.",
      ],
    },
  },
  {
    base: "travel-social-dating",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, plans, questions, saying no and polite requests, taught with café, bar and travel words before Social Life, Invitations & Dating Lesson 1.",
      userRole: "Beginner traveler learning Spanish to meet people",
      challengePrompts: [
        "Greet someone on a walking tour, say your name and say where you are from.",
        "Tell a new friend how many days you are staying and what time you are free.",
        "Ask a local where a good market is and how much the entry to a club costs.",
        "Politely say no to another drink and ask the waiter for the check.",
        "Tell a new friend you don't understand and ask them to speak more slowly.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: teach new friends a game, save a dinner date when the reservation is lost, refuse an unsafe ride, report a stolen phone, and agree honest terms for staying in touch in Spanish.",
      userRole: "Independent traveler building a social life in Spanish",
      challengePrompts: [
        "Teach a new friend how a card game from home works and have them explain it back to you in Spanish.",
        "Explain to your date that the restaurant lost your reservation and offer two alternatives they can choose from.",
        "Tell a friend who wants to drive after the party that you won't get in the car, and suggest another way home.",
        "Talk through the night your friend almost got into an unofficial taxi without blaming anyone, and agree on what you'll do next time.",
        "Report a stolen phone at the police station: what happened, when and where, and what was taken.",
        "Write a short, factual message to an event organizer about a participant who made another guest uncomfortable.",
      ],
    },
  },
  {
    base: "travel-taxi-rideshare",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers and pesos, ser and estar, questions and polite requests, taught with taxi and rideshare words before Taxis & Rideshare Lesson 1.",
      userRole: "Beginner traveler learning Spanish for taxis and rideshares",
      challengePrompts: [
        "Greet the taxi driver, say your name, and ask how to say a word in Spanish.",
        "Tell the driver what time your flight leaves and how many people and bags you have.",
        "Ask the hotel doorman where the taxi stand is and whether it is near or far.",
        "Tell the driver you want to pay by card and ask if that is OK.",
        "Tell the driver you don't understand and ask them to repeat more slowly.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: teach a companion to verify a ride, sort out a car that's too small, refuse an overloaded taxi, report an incident to the company, and write a formal claim in Spanish.",
      userRole: "Traveler leading a group's rides in Spanish",
      challengePrompts: [
        "Teach a travel companion how to verify a rideshare in the app and have them teach it back to you in Spanish.",
        "Explain to a driver that the car is too small for your group and bags, and propose a fair solution.",
        "Refuse a driver's offer to fit seven people in a five-seat car and convince your group to split up.",
        "Give a municipal taxi inspector a formal statement about an unlicensed driver who overcharged you.",
        "Talk through a near miss at the curb with the driver and your companion, and agree on a safer drop-off.",
        "Write a formal claim to a taxi company about a damaged suitcase, with the trip details and the receipt.",
      ],
    },
  },
  {
    base: "travel-trains-transit",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers and times, ser and estar, questions and polite requests, taught with ticket, platform and bus words before Trains, Buses & Transit Lesson 1.",
      userRole: "Beginner transit traveler learning Spanish",
      challengePrompts: [
        "Greet a ticket agent, say your name, and ask how to say 'platform' in Spanish.",
        "Tell a ticket agent how many tickets you need and what time you want to leave.",
        "Ask a station worker where the restroom and the ticket office are.",
        "Ask a fellow passenger if a seat is free and tell them where you are going.",
        "Tell a bus driver you don't understand and ask them to speak more slowly.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: teach a friend the metro, fix a ticket for the wrong station, give a police statement, follow emergency instructions, and write a delay complaint in Spanish.",
      userRole: "Independent traveler leading a group through transit in Spanish",
      challengePrompts: [
        "Teach a friend how to top up and tap a transit card, then have them teach it back to you in Spanish.",
        "Explain to a conductor that your reserved coach isn't on the train, compare the substitute seats offered, and choose one.",
        "Answer a border officer's questions on a long-distance bus and declare the food in your bag in formal Spanish.",
        "Talk through a near miss on the platform with your group, without blame, and agree on what you'll do differently tomorrow.",
        "Write a formal complaint about a long delay: what happened, the exact times, how it affected you, and what you request.",
        "Settle an argument between two friends about the departure time, then call the bus company to confirm it politely.",
      ],
    },
  },
  {
    base: "truck-driver",
    language: "Spanish",
    foundation: {
      blurb:
        "Ten short, free beginner lessons: sounds, numbers, ser and estar, questions and polite requests, taught with trucking words like la carga, el andén and la báscula before Truck Driver Lesson 1.",
      userRole: "Beginner truck driver learning Spanish",
      challengePrompts: [
        "Greet a dock worker, say your name, and say you are here for a load.",
        "Tell a receiver what time your appointment is and how many pallets you have.",
        "Ask a warehouse worker where the office and the restroom are.",
        "Tell a coworker which day you drive, where you go and when you arrive.",
        "Ask a dock worker to repeat a number slowly and give you a copy of the papers.",
      ],
    },
    master: {
      blurb:
        "Twenty advanced lessons for the day that doesn't go as planned: train a new driver, explain a short or rejected load, refuse an overweight load, talk through a near miss, and write the end-of-run report in Spanish.",
      userRole: "Lead driver and trainer running a freight route in Spanish",
      challengePrompts: [
        "Teach a new driver the coupling steps and the tug test, then have them teach it back to you in Spanish.",
        "Explain to a receiver's QA manager why the reefer temperatures rose overnight and propose what to do with the load.",
        "Tell a shipper you will not leave with extra weight on the trailer and explain what the scale ticket and the state rules require.",
        "Talk a trainee through a blind-spot near miss without blame and agree on what you both will do differently on the next merge.",
        "Answer a compliance auditor's questions about a defect on a DVIR and how it was repaired and signed off.",
        "Dictate the end-of-run report: loads delivered, detention time, shortages or damage, and tomorrow's plan.",
      ],
    },
  },
];
