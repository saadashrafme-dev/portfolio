export const profile = {
  cvs: [
    {
      lang: "en",
      label: "English",
      url: "/cv/Saad_Ashraf_CV_AI_Data_Specialist.pdf",
    },
    {
      lang: "de",
      label: "Deutsch",
      url: "/cv/Saad_Ashraf_Lebenslauf_KI_Data_Spezialist.pdf",
    },
  ],
  socials: [
    {
      name: "LinkedIn",
      url: "https://www.linkedin.com/in/saad-ashraf-7b1752220/",
    },
  ] as { name: string; url: string }[],
  draftSkills: [
    "Deep Learning",
    "Generative AI and LLMs",
    "Deployment and development tools",
  ],
};
export type Entry = {
  title: string;
  place: string;
  date?: string;
  logo?: string;
  website?: string;
  document?: { label: string; url: string };
  responsibilities?: string[];
  contributions?: string[];
  technologies?: string[];
  achievements?: string[];
};
export const experience: Entry[] = [
  {
    website: "https://carecloud.com/",
    place: "CareCloud · Islamabad, Pakistan",
    title: "AI Engineer",
    document: {
      label: "Experience letter",
      url: "/documents/carecloud-experience.pdf",
    },
    date: "08/2025 – 08/2026",
    contributions: [
      "I trained an NLP ensemble on 200,000 billing records to flag high-risk claims for review. It achieved about 90% accuracy on test data.",
      "I built phone agents with LiveKit, Deepgram and n8n. By reworking the audio pipeline, I cut response time from 3 seconds to 0.2 seconds.",
      "I built Cirrus AI to transcribe calls, score call quality and create follow-up tasks, reducing manual review work.",
      "I automated billing steps and voice agent workflows with n8n to save clinic staff time on routine tasks.",
      "I gathered requirements from clinic staff, wrote specifications and technical documentation, and ran user acceptance tests before releases.",
    ],
    technologies: ["Python", "n8n", "LiveKit", "Deepgram", "Docker", "Jira"],
  },
  {
    website: "https://usmlemetaverse.com/",
    place: "UsmleMetaverse · Remote, USA",
    title: "Chief Technology Officer (part-time)",
    date: "01/2026 – 09/2026",
    contributions: [
      "I built and ran a medical learning platform used by around 6,000 students.",
      "I onboarded new users and created reports that showed the team how students used the platform.",
    ],
    technologies: ["React", "JavaScript", "REST APIs"],
  },
  {
    website: "https://carecloud.com/",
    place: "CareCloud · Islamabad, Pakistan",
    title: "AI Engineer Intern",
    document: {
      label: "Internship certificate",
      url: "/documents/carecloud-internship.pdf",
    },
    date: "05/2025 – 08/2025",
    contributions: [
      "I added AI-based risk and priority scoring to patient notifications, reducing missed follow-ups by about 30%.",
      "I helped update and test the system and wrote technical documentation.",
    ],
  },
  {
    website: "https://www.pcrwr.gov.pk/",
    place: "PCRWR · Islamabad, Pakistan",
    title: "IT Intern",
    document: {
      label: "Internship certificate",
      url: "/documents/pcrwr-internship.pdf",
    },
    date: "07/2024 – 08/2024",
    contributions: [
      "I wrote SQL queries to analyze water resource data and built an app to monitor more than 50 sites.",
    ],
  },
];
export const education: Entry[] = [
  {
    title: "M.Sc. Research in Computer & Systems Engineering",
    place: "Technische Universität Ilmenau, Germany",
    date: "10/2026 – present",
  },
  {
    title: "B.Sc. Computer Science",
    place: "Institute of Space Technology, Islamabad",
    date: "11/2021 – 08/2025",
  },
];
export const skills = [
  [
    "AI & automation",
    "Machine learning, NLP, speech recognition and synthesis, prompt engineering, n8n",
  ],
  ["Data analysis", "SQL, Python, pandas, analytics reports"],
  ["Software engineering", "React, JavaScript, REST APIs, Docker"],
  ["Microsoft 365", "SharePoint, Power Automate, Power BI (working knowledge)"],
  [
    "Product development",
    "Requirements gathering, user stories, user acceptance testing, Jira",
  ],
];
export type Item = {
  slug: string;
  title: string;
  summary: string;
  category: string;
  image: string;
  example?: boolean;
  featured?: boolean;
  date?: string;
  minutes?: number;
  tags?: string[];
  source?: string;
  demo?: string;
  video?: string;
  shots?: string[];
  features?: string[];
  sections?: Record<string, string>;
};
export const projects: Item[] = [
  {
    slug: "voice-agents",
    title: "Healthcare AI Voice Agent",
    category: "Speech AI",
    image: "/voice-orb.webp",
    featured: true,
    tags: ["LiveKit", "Deepgram", "n8n"],
    summary:
      "At CareCloud, I built a voice agent that manages appointments around the clock and sends prescription and lab requests to the care team.",
    features: [
      "Verify their identity by answering follow-up questions after a record lookup.",
      "Check available times and book an appointment.",
      "Update an appointment by changing the date or time.",
      "Cancel an appointment after confirming the visit.",
      "Request a prescription refill for a clinician to review.",
      "Ask for a lab result update and request a callback from the care team.",
    ],
    sections: {
      "A call after closing time":
        "“Can I move my Tuesday appointment to Friday? And have my lab results come in?” A patient can make both requests in one call. The agent handles the schedule change and creates a separate task for the care team to follow up on the results.",
      "Finding the right patient":
        "The agent asks for a first and last name plus date of birth, an insurance member ID, or a phone number. An n8n workflow searches the clinic database for a matching record. A match starts verification. The agent asks several follow-up questions and checks the answers against the record before sharing details or changing an appointment.",
      "Booking, rescheduling and cancellations":
        "For a new booking or a change, the agent checks availability and offers open times. In this example, the patient picks Friday at 10 a.m. The agent repeats the change, asks for confirmation and sends the update to the scheduling system. For a cancellation, it confirms which visit the caller wants to cancel.",
      "Prescriptions and lab results":
        "For a refill, the agent collects the medication name and records the request for clinical review. For a lab result update, it creates a follow-up task linked to the verified patient. Patients can leave either request 24/7. Clinicians decide whether to renew a prescription and explain what a result means.",
      "How I connected LiveKit, Deepgram and n8n":
        "I used LiveKit to stream call audio and Deepgram to turn speech into text. The agent identifies the request and passes structured fields to n8n. For a booking, one workflow looks up available slots and another step writes the confirmed selection. The result goes back to the agent, which speaks the response through LiveKit.",
      "When background noise triggered a reply":
        "The agent sometimes mistook background noise for a caller speaking and answered during a pause. One way to fix this is to suppress background noise before transcription, then use voice activity detection (VAD) to check for sustained speech. A brief sound like a door closing should leave the agent listening instead of triggering a reply.",
      "Response latency fell from 3 seconds to 0.2 seconds":
        "I reworked the audio pipeline to shorten the pause between the patient finishing a sentence and the agent starting its reply.",
      "Protecting patient information":
        "A shared phone number can point to the wrong person. If verification fails or several records match, the safe next step is staff review without disclosing patient details. To limit what a caller can access, each workflow should allow only specific actions and return only the fields needed for that request.",
      "HIPAA and deployment safeguards":
        "Audio, transcripts and n8n execution logs can all expose health information. Deployment safeguards include encryption in transit and at rest, restricted access, audit trails and retention limits. A HIPAA review also covers the clinic’s risk assessment, staff procedures and required business associate agreements with vendors handling protected health information.",
      "Time and cost savings":
        "I estimate that doctors spent about 50% less time handling these routine requests. Automating scheduling also reduced reception costs by cutting the staff time needed for each booking, change or cancellation.",
    },
  },
  {
    slug: "claims",
    title: "Claims risk detection",
    category: "Machine Learning",
    image: "/search.svg",
    featured: true,
    tags: ["NLP", "Ensemble learning"],
    summary:
      "An NLP model helps billing staff identify high-risk claims for closer review.",
    sections: {
      "Manual review":
        "At CareCloud, billing staff had to identify potentially risky claims by hand.",
      "Model design":
        "I built an ensemble of natural language processing models using 200,000 billing records. The system flags high-risk claims for staff to review.",
      Evaluation:
        "The model achieved approximately 90% accuracy in identifying high-risk claims.",
    },
  },
  {
    slug: "cirrus",
    title: "Cirrus AI",
    category: "Automation",
    image: "/drift.svg",
    featured: true,
    tags: ["Transcription", "Workflow automation"],
    summary:
      "A call review tool turns conversations into transcripts, quality scores and follow-up tasks.",
    sections: {
      "Call review":
        "At CareCloud, reviewing calls and keeping track of follow-up work took staff time.",
      Workflow:
        "I built Cirrus AI to transcribe each call, score its quality and assign follow-up tasks.",
      Outcome:
        "The tool reduced the amount of manual work involved in reviewing calls.",
    },
  },
];
