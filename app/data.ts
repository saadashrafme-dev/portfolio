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
      "I trained an NLP ensemble on 200,000 billing records to flag high-risk claims for review. It achieved over 90% accuracy on test data.",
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
  overview?: string;
  metrics?: [string, string][];
  examples?: { after: string; images: [string, string][] };
  features?: string[];
  sections?: Record<string, string>;
};
export const projects: Item[] = [
  {
    slug: "podda",
    title: "PODDA · Offline plant disease detection",
    category: "Computer Vision",
    image: "/podda.webp",
    featured: true,
    tags: ["Python", "TensorFlow", "Keras", "CNN", "TensorFlow Lite", "Kotlin", "Android"],
    summary: "I trained a CNN to classify 43 leaf conditions and deployed it offline on Android. The model achieved 99.40% accuracy on held-out images.",
    overview: "For my bachelor’s thesis, I built the full image classification pipeline in Python, TensorFlow and Keras. I then quantized the model and integrated it into a Kotlin app so farmers could check a leaf offline and read guidance in Urdu or English.",
    metrics: [
      [
        "99.40%",
        "Held-out test accuracy"
      ],
      [
        "0.85 s",
        "Mean inference time"
      ],
      [
        "8 MB",
        "Model size"
      ]
    ],
    sections: {
      "A leaf photo and no signal": "A farmer spots yellow patches on a tomato leaf. What could be causing them? A cloud service is little help in a field with unreliable reception. That constraint shaped my 2025 project at the Institute of Space Technology in Islamabad. Both the classifier and the guidance had to work without a network connection.",
      "Two predictions from the Android app": "Users take a picture or choose one from the gallery. In these two examples, PODDA predicted tomato leaf mold with 99% confidence and apple scab with 80%. Each score describes how confident the model was about that particular photo.",
      "Deep learning across 43 classes": "I extended the PlantVillage dataset with regional examples, including pumpkin leaves. I checked labels, resized the photos to 256 × 256 pixels and varied their rotation and position. That gave me over 100,000 images after augmentation to train a convolutional neural network across 43 classes. I trained it with the Adam optimizer and used dropout to reduce overfitting.",
      "Edge AI on Android": "My first models were too large and slow for everyday phones. I converted the network to TensorFlow Lite and used quantization to store weights at lower precision. The 8 MB model fit inside a roughly 20 MB Kotlin app. On Android phones with 3–4 GB of RAM, inference averaged 0.85 seconds per image.",
      "Explaining the result in Urdu and English": "The app pairs each prediction with a local chatbot that explains symptoms and suggests next steps. Switching to Urdu meant changing the reading direction and finding a font that joined the letters correctly. In usability sessions, local farmers and students highlighted how easy it was to switch languages.",
      "What the test results showed": "I reserved 15% of the dataset for testing. PODDA classified 99.40% of those images correctly. The closest comparison in my thesis was ResNet50 at 99.00% accuracy and 98 MB. For offline use, the biggest gain was saving 90 MB while keeping accuracy high.",
      "Where the model struggled": "The confusion matrix showed that the model sometimes mixed up early and late blight in tomatoes. Most training photos had controlled backgrounds. My next test would use photos from unfamiliar farms, with harsh sunlight, overlapping leaves and busy backgrounds, to measure how well the results hold up in the field."
    },
    examples: {
      "after": "Two predictions from the Android app",
      "images": [
        [
          "/podda-tomato.png",
          "Tomato leaf mold · 99%"
        ],
        [
          "/podda-apple.png",
          "Apple scab · 80%"
        ]
      ]
    }
  },
  {
    slug: "voice-agents",
    title: "Healthcare AI Voice Agent",
    category: "Speech AI",
    image: "/voice-orb.webp",
    featured: true,
    tags: ["LiveKit", "Deepgram", "n8n"],
    metrics: [
      ["3 s → 0.2 s", "Reported response latency"],
      ["93.3%", "Calculated latency reduction"],
      ["15×", "Previous / new latency ratio"],
    ],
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
    title: "Medical claim rejection prediction",
    category: "Machine Learning",
    image: "/claims.webp",
    shots: ["/claims-overview.webp", "/claims-detail.webp"],
    featured: true,
    tags: [
      "NLP",
      "Ensemble learning",
      "Text classification",
      "U.S. medical billing"
    ],
    summary: "At CareCloud, I trained multiple NLP models on 200,000 billing records. Together they flagged claims at risk of rejection with over 90% test accuracy.",
    overview: "Which claims should a billing specialist check first? I built a machine learning system at CareCloud that learns from past rejections and flags new U.S. medical claims for review before submission.",
    metrics: [
      [
        "200,000",
        "Billing records"
      ],
      [
        "90%+",
        "Test accuracy"
      ]
    ],
    sections: {
      "Why claims come back": "In U.S. medical billing, a claim can fail an electronic check before the insurer decides whether to pay. For example, a missing required field can send a Medicare claim back for correction and resubmission. At CareCloud, billing staff had to spot risky claims manually.",
      "Training on past rejections": "I treated rejection risk as a classification problem. My training data included previously rejected claims. I used natural language processing (NLP) to learn which patterns in billing text were associated with those outcomes. The goal was to recognize similar patterns in a new claim while there was still time to check it.",
      "Combining multiple models": "I trained several classifiers and combined their predictions in an ensemble. Individual models can disagree on a claim. The ensemble combines those separate judgments into one flag that helps the billing specialist decide which claims to check first.",
      "A billing review example": "Imagine a specialist preparing a batch of claims. One gets flagged. The specialist compares the entry with the source record, checks the required fields and corrects any discrepancy before submitting it. The flag sets the review priority. The specialist decides what to change.",
      "What 90%+ accuracy means": "On the test set, the ensemble classified more than nine out of ten claims correctly overall. To assess the impact on a billing team, I would also measure recall to see how many actual rejections the system catches, and precision to see what share of flagged claims actually faced rejection."
    }
  },
  {
    slug: "cirrus",
    title: "Cirrus AI · Call quality analytics",
    category: "Speech analytics",
    image: "/cirrus.webp",
    shots: ["/cirrus-overview.webp", "/cirrus-detail.webp"],
    featured: true,
    tags: [
      "Speech-to-text",
      "Quality assurance",
      "Task extraction",
      "Workflow automation"
    ],
    summary: "I built a tool at CareCloud that transcribes patient calls, scores call quality and assigns follow-up tasks. It reduced manual review work for staff.",
    overview: "A patient ends a call expecting a callback. How does that promise reach the person who needs to act on it? I built Cirrus AI at CareCloud to turn recorded conversations into transcripts, quality scores and assigned tasks.",
    sections: {
      "What gets missed after a call": "Reviewers had two jobs. They needed to assess how the agent handled the conversation and identify any work left open. A callback promised in the final seconds of a long recording could mean listening through the entire call to find one sentence.",
      "From the recording database to the dashboard": "Every call recording goes into a database. The dashboard connects through an API so a reviewer can open a call, listen to the recording and check the transcript, quality score and follow-up task together.",
      "From audio to a quality score": "I connected automatic speech recognition (ASR) with call quality scoring. The transcript gives reviewers the wording of the exchange. The score helps them decide which calls deserve a closer look, and they can use the transcript to check the context behind a rating.",
      "Turning a promise into a task": "Consider this example. A patient asks to move an appointment. The agent replies, “I’ll check with scheduling and call you back this afternoon.” The follow-up task is to check availability and call the patient today. Recording the appointment as rescheduled would be premature.",
      "Less manual review at CareCloud": "Cirrus AI reduced the manual work involved in reviewing calls. Staff could start with a transcript, a quality score and an assigned follow-up. That gave reviewers a specific question to investigate and the person handling the callback a clear next step.",
      "One possible implementation": "For a dashboard like this, I would use PostgreSQL to link each recording to its transcript, score and tasks by call ID. A Python API built with FastAPI could return a list of calls and load the recording only when selected. React and TypeScript could keep playback and the transcript in sync.",
      "How I would test for missed commitments": "I would compare extracted tasks with a set of calls independently reviewed by staff. I would measure how often the system catches genuine commitments and how often it creates unnecessary tasks. A useful test pair is “I already called” and “I’ll call later.” Only the second leaves a callback open."
    }
  },
];
