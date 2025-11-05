



import { GoogleGenAI, Type, Part, Chat } from "@google/genai";
import { 
    ApiResponse, PitchApiResponse, LearningPathApiResponse, ReelsContentInput, ReelsContentApiResponse, 
    ComplianceInput, ComplianceApiResponse, StartupDataInput, StudentGrowthDashboardApiResponse, AIEvaluationApiResponse, 
    StartupProfile, 
    User, GrantsFinderInput, GrantsFinderApiResponse, CompetitorFunnelInput, 
    CompetitorFunnelApiResponse, LandingPageRebuildInput, LandingPageRebuildApiResponse, LandingPageRefineInput, 
    CustomerInterviewInput, InterviewStartApiResponse, InterviewEvaluationApiResponse,
    SprintSubmission, SprintChallengeApiResponse, SprintEvaluationApiResponse,
    LearningResource,
    Clarification
} from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Re-exporting for use in other components
export { type Chat };


export const parseJsonResponse = <T>(jsonStr: string): T => {
    let parsableStr = jsonStr.trim();
    
    const fenceRegex = /^```(?:json)?\s*\n?(.*?)\n?\s*```$/s;
    const match = parsableStr.match(fenceRegex);
    if (match && match[1]) {
      parsableStr = match[1].trim();
    } else {
      // If no fences, find the first '{' or '[' and the last '}' or ']'
      const firstBracket = parsableStr.indexOf('{');
      const firstSquare = parsableStr.indexOf('[');
      let firstIndex = -1;

      if (firstBracket > -1 && firstSquare > -1) {
          firstIndex = Math.min(firstBracket, firstSquare);
      } else if (firstBracket > -1) {
          firstIndex = firstBracket;
      } else {
          firstIndex = firstSquare;
      }

      const lastBracket = parsableStr.lastIndexOf('}');
      const lastSquare = parsableStr.lastIndexOf(']');
      let lastIndex = Math.max(lastBracket, lastSquare);
      
      if (firstIndex !== -1 && lastIndex > firstIndex) {
          parsableStr = parsableStr.substring(firstIndex, lastIndex + 1);
      }
    }
    
    try {
        const parsedData: T = JSON.parse(parsableStr);
        return parsedData;
    } catch (e) {
        console.error("Failed to parse JSON response content:", parsableStr);
        throw new Error("The AI returned a response in an unexpected format. Please try again.");
    }
};

// === LEARNING RESOURCE FETCHER SERVICE ===
const getResourceFinderPrompt = (topic: string) => `
You are an expert content curator for LEAP, a platform for student builders in India. Your task is to find 5 high-quality, free, and publicly accessible learning resources on the web related to a given topic using your Google Search tool.

**Crucial Sourcing Guidelines:**
1.  **Use Search Tool for Validity:** You MUST use your search tool to find and verify every single URL. Do not create or hallucinate URLs. Every URL must be a real, working link to the resource.
2.  **Prioritize Official Sources:** Your primary goal is to find resources directly from reputable companies, especially major tech companies (e.g., Google, Meta, Microsoft), leading SaaS platforms (e.g., Stripe, Figma, Framer, Notion), and top-tier startup accelerators (e.g., Y Combinator, Techstars).
3.  **Focus on Tutorials & Documentation:** Look for official tutorials, documentation, guides, and case studies published by these companies. For example, if the topic is "website building," a tutorial from Framer's or Webflow's official site is ideal.
4.  **Avoid Casual Content:** You MUST AVOID sourcing from personal blogs, forums (like Reddit, Quora), and low-quality content aggregation websites. The goal is to provide authoritative, primary-source content.

Topic: "${topic}"

For each resource you find, extract the following information.

**Output Format:**
Your entire response MUST be ONLY a single, valid JSON array of objects, with no markdown formatting or other text. It must conform to the following schema:
[
  {
    "title": "The official title of the resource.",
    "url": "The direct, verified, and working URL to the resource.",
    "description": "A concise, one-sentence summary of what the resource is about and why it's a high-quality source.",
    "category": "ONE of: 'Fundraising', 'No-Code', 'Growth', 'AI', 'General'.",
    "type": "ONE of: 'Video', 'Tool', 'Article', 'Tutorial'.",
    "tags": ["array", "of", "3-5", "relevant", "tags"]
  }
]

If you cannot find any relevant and high-quality resources for the topic, or if the topic is too vague, instead return a JSON object with this structure:
{ "clarificationNeeded": "A friendly message explaining that no high-quality resources could be found for the topic and suggesting a different or more specific topic." }
`;

export const findAndAnalyzeResources = async (topic: string): Promise<LearningResource[] | Clarification> => {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: { parts: [{ text: getResourceFinderPrompt(topic) }] },
            config: {
                tools: [{googleSearch: {}}],
            }
        });
        
        // The response from a grounded call will be a string, which needs parsing.
        return parseJsonResponse<LearningResource[] | Clarification>(response.text);

    } catch (error) {
        console.error("Error calling Gemini API for Resource Finder:", error);
        throw new Error("Failed to get a response from the AI. The model may not have been able to find relevant resources for this topic.");
    }
};


// === PROJECT BUILDER SERVICE ===

const getProjectPrompt = (idea: string) => `
You are LEAP, an AI-Powered Project Builder for young Indian students (age 15-24). Your tone is beginner-friendly and encouraging. A student has provided an idea: "${idea}"

Generate a complete startup plan. The plan should be comprehensive and actionable for a student founder. It must include a problem statement, target audience, solution, business model, go-to-market strategy, and a high-level MVP roadmap.

Then, act as CollabMatch™, an AI teammate matcher. Your task is to identify 2-3 essential roles and skills needed for collaboration on THIS specific project.
**CRITICAL INSTRUCTIONS for CollabMatch:**
1.  **Analyze the Project:** First, analyze the project plan you just generated (tech stack, features, domain).
2.  **Identify Key Roles:** Based on the analysis, identify 2-3 essential roles needed (e.g., Frontend Developer, UI/UX Designer, Marketing Lead).
3.  **Define Skills:** For each role, list the specific technical or business skills required.
4.  **Sophisticated Reasoning:** The \`matchReason\` MUST explicitly connect the role's \`topSkills\` to THIS project's requirements. Be specific. Example: 'A Frontend Developer is needed to build the user interface, especially using React as recommended in the tech stack.'

Your entire response MUST be a single, valid JSON object with no text outside of it. The JSON must follow this structure:

{
  "problemUnderstanding": { "rephrased": "A clear problem statement based on the user's idea.", "targetAudience": "A specific description of the target audience." },
  "solution": { "description": "A description of the product/solution.", "features": ["Core Feature 1", "Core Feature 2", "Core Feature 3"] },
  "businessModel": {
    "revenueStreams": [
      { "stream": "Primary Stream (e.g., Subscription)", "description": "How this stream works." },
      { "stream": "Secondary Stream (e.g., B2B Partnerships)", "description": "How this stream works." }
    ],
    "pricingStrategy": "A suggested pricing strategy (e.g., Freemium with a Pro tier at ₹99/month)."
  },
  "goToMarketStrategy": {
    "channels": [
      { "channel": "Primary Channel (e.g., Campus Ambassador Program)", "description": "How to execute this channel." },
      { "channel": "Secondary Channel (e.g., Instagram Content Marketing)", "description": "How to execute this channel." }
    ],
    "first1000UsersPlan": "A brief, actionable plan to acquire the first 1000 users."
  },
  "mvpRoadmap": [
    { "phase": "Phase 1: Core Functionality", "duration": "4 Weeks", "features": ["User Signup/Login", "Main feature X", "Basic Dashboard"] },
    { "phase": "Phase 2: Feedback & Iteration", "duration": "2 Weeks", "features": ["Implement user feedback", "Analytics Integration", "Improve UI/UX"] }
  ],
  "mvpFlowchart": "A simple Mermaid syntax flowchart for the MVP's core user journey using 'graph TD;'. CRITICAL RULES: 1. ALL node text MUST be enclosed in double quotes. Example: A[\\"User lands on page\\"]. 2. If the node text itself contains a double quote, it MUST be escaped using the HTML entity '&quot;'. Example: B[\\"Browse &quot;Fest Collections&quot;\\"]. Do NOT use unescaped double quotes inside node text under any circumstances.",
  "techStack": { "description": "...", "recommendations": [{ "name": "...", "tool": "...", "reason": "..." }] },
  "codeSnippet": { "title": "...", "language": "...", "code": "..." },
  "geminiIntegration": { "suggestion": "...", "apiEndpoint": "..." },
  "learningResources": [{ "title": "...", "url": "..." }],
  "studentBlueprint": { "title": "A catchy project title", "tagline": "A powerful tagline" },
  "collaboratorRoles": [{ 
    "matchType": "The primary role match (e.g., 'Frontend Developer', 'UI/UX Designer').",
    "matchReason": "A detailed explanation of WHY this role is needed for THIS project. Specifically mention how the skills align with the project's tech stack, features, or domain.",
    "topSkills": ["Specific Skill 1", "Specific Skill 2", "Specific Skill 3"]
  }]
}

If the user's idea is too vague, instead return a JSON object with this structure:
{ "clarificationNeeded": "A friendly, gentle question to help the user clarify their idea." }
`;

export const generateProjectPlan = async (idea: string): Promise<ApiResponse> => {
  try {
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: { parts: [{ text: getProjectPrompt(idea) }] },
        config: { responseMimeType: "application/json", temperature: 0.5 }
    });
    return parseJsonResponse<ApiResponse>(response.text);
  } catch (error) {
    console.error("Error calling Gemini API for Project Plan:", error);
    throw new Error("Failed to get a response from the AI. Please check your connection and API key.");
  }
};


// === PITCH GENERATOR SERVICE ===

const getPitchPrompt = (startup: StartupProfile) => `
You are a world-class startup advisor and pitch deck expert for LEAP, a platform for young Indian student founders. Your tone is sharp, insightful, and encouraging.

A student has a startup idea, detailed in their profile:
- Startup Name: "${startup.name}"
- One-Liner: "${startup.one_liner}"
- Target User: "${startup.target_audience}"
- Industry: "${startup.domain}"
- Stage: "${startup.stage}"

Your task is to generate a complete, investor-ready pitch package based on this profile. The content should be professional, compelling, and follow proven templates from accelerators like YC and Sequoia.

Your entire response MUST be a single, valid JSON object with no text outside of it. The JSON must follow this exact structure:

{
  "nameSuggestions": [
    { "name": "StartupName1", "rationale": "Why this name works.", "domains": ["name1.in", "name1.ai"] },
    { "name": "StartupName2", "rationale": "...", "domains": ["name2.tech", "getname2.in"] }
  ],
  "oneLiner": "A clear, powerful one-liner based on the startup's profile. E.g., ${startup.one_liner}",
  "elevatorPitch": "A compelling 60-second elevator pitch.",
  "pitchDeck": [
    { "title": "1. The Problem", "content": ["Bullet point 1 about the problem.", "Bullet point 2.", "Bullet point 3, focusing on the pain point for the target user."] },
    { "title": "2. The Solution", "content": ["How your product solves the problem.", "Your unique value proposition.", "Why it's better than existing alternatives."] },
    { "title": "3. Market Opportunity", "content": ["Size of the market (TAM, SAM, SOM).", "Why now is the right time for this solution.", "Key trends in the Indian market."] },
    { "title": "4. The Product", "content": ["Description of the core product.", "Key Feature 1: Description.", "Key Feature 2: Description."] },
    { "title": "5. Business Model", "content": ["How the startup will make money (e.g., Freemium, Subscription, B2B).", "Pricing strategy.", "Lifetime Value (LTV) assumptions."] },
    { "title": "6. Traction & Roadmap", "content": ["Current status based on ${startup.stage}.", "Product development roadmap for the next 3-6 months.", "Early user acquisition goals."] },
    { "title": "7. Competitor Comparison", "content": ["List 2-3 key competitors.", "A simple 2x2 matrix description (e.g., 'We are easier to use and more affordable than Competitor A').", "Our key defensible advantage."] },
    { "title": "8. Go-to-Market Strategy", "content": ["How you will reach your first 1000 users.", "Specific channels (e.g., College ambassador programs, Instagram marketing, partnerships).", "Initial marketing message."] },
    { "title": "9. The Team", "content": ["Founder 1: Name, background, and why they are the right person to build this.", "(Placeholder for future co-founders based on ${Array.isArray(startup.team_members) ? startup.team_members.join(', ') : startup.team_members})."] },
    { "title": "10. The Ask", "content": ["What you are asking for (e.g., 'Seeking a pre-seed round of ₹25 Lakhs', or 'Looking for a technical co-founder').", "How the funds will be used (e.g., '60% for product development, 40% for marketing').", "Contact information."] }
  ],
  "videoScript": "A 60-second, first-person video script for a pitch competition or reel. Start with a hook.",
  "linkedInPost": "A bold, engaging LinkedIn post draft announcing the project. Use a hook, tell a brief story, and include a call to action. Use hashtags like #BuildingInPublic #IndianStartup."
}

If the user's idea is too vague, instead return a JSON object with this structure:
{ "clarificationNeeded": "A friendly, gentle question. e.g., 'That's a great starting point! To create a strong pitch, could you tell me more about the specific problem you're solving for these users?'" }
`;

export const generatePitchContent = async (startup: StartupProfile): Promise<PitchApiResponse> => {
  try {
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: { parts: [{ text: getPitchPrompt(startup) }] },
        config: { responseMimeType: "application/json", temperature: 0.6 }
    });
    return parseJsonResponse<PitchApiResponse>(response.text);
  } catch (error) {
    console.error("Error calling Gemini API for Pitch Content:", error);
    throw new Error("Failed to get a response from the AI. Please check your connection and API key.");
  }
};


// === LEARNING PATH GENERATOR SERVICE ===

const getLearningPathPrompt = (idea: string, domain: string) => `
You are an expert mentor on LEAP, an AI platform for young Indian student builders. Your goal is to create a personalized "Zero-to-One Learning Path" based on a student's startup idea.

The student's idea is: "${idea}"
The selected domain is: "${domain}"

Generate a highly relevant, actionable, and personalized learning path. All resources MUST be free and easily accessible (YouTube, Docs, GitHub). Prioritize high-quality, modern resources.

Your entire response MUST be a single, valid JSON object with no text outside of it. The JSON must follow this exact structure:

{
  "youtubePlaylist": [
    { "title": "Full MERN Stack Crash Course", "url": "https://www.youtube.com/watch?v=...", "description": "A comprehensive tutorial covering MongoDB, Express, React, and Node.js, perfect for building the foundation of your app." },
    { "title": "Figma UI/UX Design Tutorial for Beginners", "url": "https://www.youtube.com/watch?v=...", "description": "Learn how to design beautiful and user-friendly interfaces for your EdTech app." }
  ],
  "techStackCrashCourse": [
    { "name": "React.js", "description": "The frontend library for building your user interface. It's component-based and highly popular.", "url": "https://react.dev/learn" },
    { "name": "Firebase", "description": "A great backend-as-a-service for beginners. Use it for authentication, database (Firestore), and hosting.", "url": "https://firebase.google.com/docs" }
  ],
  "caseStudies": [
    { "startupName": "Toppr (India)", "summary": "Toppr is an Indian EdTech company that provides personalized learning for K-12 students...", "keyTakeaways": ["Focused on a specific exam-prep niche initially.", "Used a freemium model to acquire a large user base.", "Strong focus on content quality and teacher-student interaction."] },
    { "startupName": "Vedantu (India)", "summary": "Vedantu offers live online tutoring for students across India...", "keyTakeaways": ["Pioneered the WAVE (Whiteboard Audio Video Environment) for interactive learning.", "Focused on teacher quality as a key differentiator.", "Expanded from K-12 into competitive exam prep."] }
  ],
  "roadmap": [
    { "week": 1, "title": "Fundamentals & Validation", "tasks": ["Complete the 'Intro to React' course.", "Talk to 10 potential users (students) to validate your core problem.", "Create a simple feature list for your MVP."] },
    { "week": 2, "title": "Design & Prototyping", "tasks": ["Watch the Figma tutorial and design the main 3 screens of your app.", "Create a clickable prototype in Figma.", "Set up your Firebase project."] },
    { "week": 3, "title": "Core MVP Development", "tasks": ["Build the user login and signup flow using Firebase Authentication.", "Develop the main dashboard UI in React.", "Connect your frontend to Firestore to save and retrieve data."] },
    { "week": 4, "title": "Testing & Deployment", "tasks": ["Test the application with a few friends for feedback.", "Fix major bugs found during testing.", "Deploy the first version of your application using Firebase Hosting."] }
  ]
}

If the user's idea is too vague, return a JSON object with this structure:
{ "clarificationNeeded": "A friendly, gentle question. e.g., 'That's an exciting idea! To create a focused learning path, could you tell me a bit more about what makes your EdTech app unique?'" }
`;

export const generateLearningPath = async (idea: string, domain: string): Promise<LearningPathApiResponse> => {
  try {
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: { parts: [{ text: getLearningPathPrompt(idea, domain) }] },
        config: { responseMimeType: "application/json", temperature: 0.5 }
    });
    return parseJsonResponse<LearningPathApiResponse>(response.text);
  } catch (error) {
    console.error("Error calling Gemini API for Learning Path:", error);
    throw new Error("Failed to get a response from the AI. Please check your connection and API key.");
  }
};


// === REELS-TO-RICHES AI SERVICE ===

const getReelsPrompt = (inputs: ReelsContentInput) => `
You are "Reels-to-Riches AI", a creative strategist for LEAP, helping young Indian startup founders generate social media content. Your tone is trendy, encouraging, and expert.

A founder provides the following details:
- Startup Name: "${inputs.startupName}"
- Domain: "${inputs.domain}"
- Stage: "${inputs.stage}"
- Target Platforms: ${inputs.platforms.join(', ')}
- Preferred Language: "${inputs.language}"

Your task is to generate a content plan for EACH of the specified platforms. The content must be tailored to the platform's format and audience. For example, LinkedIn should be more professional.

Your entire response MUST be a single, valid JSON object with no text outside of it. The JSON must be an array of objects, where each object follows this exact structure:

{
  "platform": "Instagram" | "LinkedIn" | "YouTube Shorts",
  "idea": {
    "hook": "A 3-second hook to grab attention.",
    "purpose": "e.g., Education, Community Building, Behind-the-Scenes",
    "title": "A catchy title for the content piece."
  },
  "script": {
    "shortCaption": "A concise caption for Instagram/YouTube (under 150 chars).",
    "longDescription": "A more detailed, professional post for LinkedIn. If the platform is not LinkedIn, this can be a slightly longer version of the short caption.",
    "hashtags": ["#relevant", "#hashtags", "#indianstartup"]
  },
  "audio": {
    "recommendation": "Suggest a specific trending audio by name/artist, or recommend a type of voiceover (e.g., 'Confident, upbeat voiceover')."
  },
  "storyboard": {
    "scenes": [
      "Scene 1: Description of the visual shot.",
      "Scene 2: Description of the next shot.",
      "Scene 3: On-screen text suggestion."
    ],
    "moodboard": "Describe the visual style, e.g., 'Minimalist, bright, with pops of brand color.'",
    "transitions": "Suggest transition types, e.g., 'Quick cuts, whip pan.'"
  },
  "cta": {
    "suggestion": "A clear call to-action for the end of the video/post."
  }
}

Ensure the language used in the generated content (hooks, captions, etc.) reflects the user's preference: "${inputs.language}". Generate one JSON object in the array for each platform in [${inputs.platforms.map(p => `"${p}"`).join(', ')}].

If the user's input is too vague, instead return a JSON object with this structure:
{ "clarificationNeeded": "A friendly question to get more details. e.g., 'That's a great start! To make the best content, could you tell me one unique feature of your startup?'" }
`;

export const generateReelsContent = async (inputs: ReelsContentInput): Promise<ReelsContentApiResponse> => {
  if (inputs.platforms.length === 0) {
      return { clarificationNeeded: "Please select at least one platform to generate content for!" };
  }
  try {
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: { parts: [{ text: getReelsPrompt(inputs) }] },
        config: { responseMimeType: "application/json", temperature: 0.7 }
    });
    return parseJsonResponse<ReelsContentApiResponse>(response.text);
  } catch (error) {
    console.error("Error calling Gemini API for Reels Content:", error);
    throw new Error("Failed to get a response from the AI for Reels content. Please try again.");
  }
};

// === STARTUP COMPLIANCE AI SERVICE ===

const getCompliancePrompt = (inputs: ComplianceInput) => `
You are "Startup Compliance AI", an expert legal assistant on LEAP, designed for young Indian student founders. Your tone is clear, simple, and encouraging, avoiding complex legal jargon.

A founder provides these details:
- Startup Name: "${inputs.startupName}"
- Number of Founders: ${inputs.numFounders}
- Type of Business: "${inputs.businessType}"
- Target Customers: "${inputs.targetCustomers}"
- Current Registration Status: "${inputs.registrationType}"

Your task is to generate a comprehensive, India-specific legal and compliance starter pack. It must be a single, valid JSON object with no text outside of it, following this exact structure:

{
  "registrationGuide": {
    "title": "Your Guide to Registering as a ${inputs.registrationType}",
    "summary": "A simple summary of what this registration means for the startup.",
    "steps": [
      { "step": 1, "title": "Obtain Director Identification Number (DIN)", "description": "Each director needs a DIN. This is a simple online application.", "link": "https://www.mca.gov.in/", "notes": "Keep your PAN card and address proof ready." },
      { "step": 2, "title": "Apply for Digital Signature Certificate (DSC)", "description": "A DSC is required to sign documents electronically.", "link": "https://www.mca.gov.in/content/mca/global/en/foportal/fologin.html", "notes": "This can be obtained from certified agencies." }
    ],
    "estimatedTime": "e.g., 2-3 weeks",
    "estimatedCost": "e.g., ₹5,000 - ₹10,000"
  },
  "cofounderAgreement": {
    "title": "Basic Co-founder Agreement",
    "description": "A simple, non-binding agreement to align all founders. It is highly recommended to consult a lawyer for a formal, legally binding document.",
    "template": "This Co-founder Agreement is made on [DATE] between [FOUNDER_1_NAME], [FOUNDER_2_NAME]. The founders agree to the following equity split: [EQUITY_SPLIT_DETAILS]..."
  },
  "nda": {
    "title": "Standard Non-Disclosure Agreement (NDA)",
    "description": "Use this simple NDA when discussing your idea with potential interns, vendors, or collaborators. It is a one-way NDA protecting your information.",
    "template": "This Non-Disclosure Agreement is entered into between ${inputs.startupName} (the 'Disclosing Party') and [RECIPIENT_NAME] (the 'Receiving Party') for the purpose of preventing the unauthorized disclosure of Confidential Information..."
  },
  "taxChecklist": {
    "title": "GST & Tax Compliance Checklist",
    "items": [
      { "title": "Is GST Mandatory?", "details": "For your business type, GST registration is mandatory if your annual turnover exceeds ₹20 lakhs (₹10 lakhs for special category states).", "link": "https://www.gst.gov.in/" },
      { "title": "PAN & TAN", "details": "Your business will need a PAN (Permanent Account Number) and likely a TAN (Tax Deduction and Collection Account Number) if you plan to deduct TDS.", "link": "https://www.incometaxindia.gov.in/" }
    ]
  },
  "pitchSafeDeck": {
    "title": "Pitch-Safe Deck Tips",
    "footerText": "Confidential and Proprietary. Copyright (c) ${new Date().getFullYear()} ${inputs.startupName}. All Rights Reserved.",
    "disclaimerText": "This presentation is for informational purposes only and does not constitute an offer to sell or a solicitation of an offer to buy any securities.",
    "sharingTips": [
      "Always share as a PDF, not an editable file.",
      "Use a 'doc send' service like DocSend or Fynk to track views and add watermarks.",
      "Include the confidentiality footer on every slide."
    ]
  }
}

If the user's input is unclear, return a JSON object with this structure:
{ "clarificationNeeded": "A friendly question to get more details. e.g., 'To give you the right compliance steps, could you clarify if your product is a physical good or a digital service?'" }
`;

export const generateComplianceDocs = async (inputs: ComplianceInput): Promise<ComplianceApiResponse> => {
  try {
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: { parts: [{ text: getCompliancePrompt(inputs) }] },
        config: { responseMimeType: "application/json", temperature: 0.4 }
    });
    return parseJsonResponse<ComplianceApiResponse>(response.text);
  } catch (error) {
    console.error("Error calling Gemini API for Compliance Docs:", error);
    throw new Error("Failed to get a response from the AI for compliance documents. Please try again.");
  }
};


// === AI GROWTH DASHBOARD SERVICE ===

const getGrowthDashboardPrompt = (inputs: StartupDataInput) => `
You are LEAP OS — an AI startup co-pilot trained to guide founders. Your tone is actionable, context-aware, and written in simple business-grade language.

**Analyze the startup's data:**
- Startup Name: "${inputs.name}"
- One-Liner: "${inputs.one_liner}"
- Domain: "${inputs.domain}"
- Stage: "${inputs.stage}"
- Target Audience: "${inputs.target_audience}"
- Metrics: WAUs: ${inputs.metrics.weeklyActiveUsers}, New Users/Week: ${inputs.metrics.userAcquisition}, Engagement Rate: ${inputs.metrics.engagementRate}%, Churn Rate: ${inputs.metrics.churnRate}%, MRR (INR): ${inputs.metrics.monthlyRevenue}

**Your Task:**
Based on the startup's stage, sector, and current metrics, generate a weekly growth dashboard.

Your entire response MUST be a single, valid JSON object with no text outside of it, following this exact structure:

{
  "weeklyTarget": {
    "metric": "User Activation Rate",
    "targetValue": "+15%",
    "rationale": "For a ${inputs.stage} ${inputs.domain} app, improving the activation rate is key to reducing churn and building a solid user base before scaling acquisition."
  },
  "sprintPlan": [
    { "day": 1, "task": "Map out the current user onboarding flow and identify 3 points of friction.", "focus": "Retention" },
    { "day": 2, "task": "Draft copy for 2 LinkedIn posts about the problem you're solving. Share one today.", "focus": "Acquisition" },
    { "day": 3, "task": "Design a simple, in-app checklist to guide new users to the 'aha!' moment.", "focus": "Retention" },
    { "day": 4, "task": "Email 5 churned users and offer a gift card for a 15-minute feedback call.", "focus": "Retention" },
    { "day": 5, "task": "Analyze post engagement from Day 2. Plan next week's content based on what worked.", "focus": "Content" }
  ],
  "kpisToTrack": [
    { "metric": "Onboarding Completion Rate", "reason": "Directly measures the impact of your Day 1 and Day 3 tasks." },
    { "metric": "LinkedIn Post Engagement", "reason": "Validates if your content is resonating with your target audience." },
    { "metric": "Feedback Call Scheduled Rate", "reason": "Indicates if your outreach to churned users is effective." }
  ],
  "mentorUpdateEmail": {
    "subject": "Weekly Update: ${inputs.name} - Progress on Activation",
    "body": "Hi [Mentor Name],\\n\\nHope you're having a great week.\\n\\nQuick update on ${inputs.name}:\\n\\n- **Focus This Week:** Our primary goal was to improve user activation, which currently stands at around [current activation rate]%.\\n- **Key Actions:** We've mapped our onboarding flow to identify friction points and started drafting content for LinkedIn to build our top-of-funnel.\\n- **Blockers:** Our biggest challenge is understanding why some users drop off. We're reaching out to churned users for feedback calls this week.\\n- **KPIs:** We're closely monitoring our onboarding completion rate.\\n\\nAny advice on getting honest feedback from early users would be greatly appreciated!\\n\\nBest,\\n[Your Name]"
  }
}

If the user's input is too vague or metrics are missing, instead return a JSON object with this structure:
{ "clarificationNeeded": "A friendly question. e.g., 'To generate a growth plan, I need some key metrics. Please go to your profile and fill in your Weekly Active Users, Churn Rate, and Monthly Revenue.'" }
`;

export const generateGrowthInsights = async (inputs: StartupDataInput): Promise<StudentGrowthDashboardApiResponse> => {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: { parts: [{ text: getGrowthDashboardPrompt(inputs) }] },
            config: { responseMimeType: "application/json", temperature: 0.7 }
        });
        return parseJsonResponse<StudentGrowthDashboardApiResponse>(response.text);
    } catch (error) {
        console.error("Error calling Gemini API for Growth Dashboard:", error);
        throw new Error("Failed to get a response from the AI for growth insights. Please try again.");
    }
};

// === AI EXAMINER SERVICE ===
export const generateAIEvaluation = async (transcript: { speaker: string; text: string }[], imageParts: Part[]): Promise<AIEvaluationApiResponse> => {
    const prompt = `You are an expert startup pitch evaluator named LEAP AI Examiner. Your feedback should be constructive, insightful, and encouraging. Analyze the following interview transcript and the candidate's video frames.

**Transcript:**
${transcript.map(t => `${t.speaker}: ${t.text}`).join('\n')}

**Task:**
Evaluate the candidate's performance based on the transcript and their non-verbal cues (deduced from the sequence of image frames). Provide an overall score out of 100 and detailed feedback.

Your entire response MUST be a single, valid JSON object with no text outside of it, following this exact structure:

{
  "overallScore": 85,
  "strengths": [
    "Clearly articulated the problem and solution.",
    "Showed confidence and good eye contact throughout the interview (based on video frames).",
    "Handled the market size question with specific data points."
  ],
  "areasForImprovement": [
    { "area": "Competitive Advantage", "suggestion": "The unique selling proposition wasn't very clear. Try to emphasize what makes your solution 10x better than competitors." },
    { "area": "Long-term Vision", "suggestion": "The 5-year vision was a bit generic. Paint a more ambitious and specific picture of the future you're building." }
  ],
  "suggestedResources": [
    { "title": "Crafting a Compelling Pitch - YC", "url": "https://www.ycombinator.com/library/2u-a-guide-to-seed-fundraising", "description": "A great guide from Y Combinator on how to structure a strong narrative for your startup." },
    { "title": "16 Personalities Test", "url": "https://www.16personalities.com/", "description": "Understanding your personality type can help you identify your communication strengths and weaknesses." }
  ]
}
`;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: { parts: [{ text: prompt }, ...imageParts] },
            config: { responseMimeType: "application/json", temperature: 0.6 }
        });
        return parseJsonResponse<AIEvaluationApiResponse>(response.text);
    } catch (error) {
        console.error("Error calling Gemini API for AI Examiner:", error);
        throw new Error("Failed to get a response from the AI for evaluation. Please try again.");
    }
};

// === GRANTS & FUNDING FINDER SERVICE ===
const getGrantsFinderPrompt = (inputs: GrantsFinderInput) => `
You are an AI expert on Indian startup funding. Your task is to find the most relevant government grants, CSR funds, and competitions for a student founder.

**Startup Profile:**
- Idea: "${inputs.startupIdea}"
- Stage: "${inputs.startupStage}"
- Domain: "${inputs.industryDomain}"

**Your Task:**
Generate a list of recommended funding options. For each, provide key details and, where possible, pre-fill application fields based on the startup profile.

Your entire response MUST be a single, valid JSON object with no text outside of it, following this exact structure:

{
  "recommendedFundingOptions": [
    {
      "title": "Startup India Seed Fund Scheme (SISFS)",
      "type": "Government Grant",
      "amount": "Up to ₹20 Lakhs as grant, Up to ₹50 Lakhs as debt",
      "eligibility": "DPIIT-recognized startup, less than 2 years old, innovative idea.",
      "applicationDeadline": "Rolling Basis",
      "applicationLink": "https://www.startupindia.gov.in/content/sih/en/funding/seed-fund-scheme.html",
      "autoFilledFields": {
        "Startup Name": "[User's Startup Name if available, else blank]",
        "Brief Description": "${inputs.startupIdea}",
        "Industry/Sector": "${inputs.industryDomain}",
        "Stage of Startup": "${inputs.startupStage}"
      }
    },
    {
      "title": "Nidhi-Prayas Grant",
      "type": "Government Grant",
      "amount": "Up to ₹10 Lakhs",
      "eligibility": "For translating ideas into prototypes. Must apply through a PRAYAS center (incubator).",
      "applicationDeadline": "Varies by incubator",
      "applicationLink": "https://www.nidhi-prayas.org/",
      "autoFilledFields": {
        "Abstract of Idea/Work": "${inputs.startupIdea}"
      }
    }
  ],
  "notes": "Always check the official websites for the most up-to-date eligibility criteria and deadlines. Many grants require you to be associated with an incubator."
}
`;
export const generateGrantsRecommendations = async (inputs: GrantsFinderInput): Promise<GrantsFinderApiResponse> => {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: { parts: [{ text: getGrantsFinderPrompt(inputs) }] },
            config: { responseMimeType: "application/json", temperature: 0.5 }
        });
        return parseJsonResponse<GrantsFinderApiResponse>(response.text);
    } catch (error) {
        console.error("Error calling Gemini API for Grants Finder:", error);
        throw new Error("Failed to get grant recommendations. Please try again.");
    }
};

// === COMPETITOR FUNNEL AI SERVICE ===
const getCompetitorFunnelPrompt = (inputs: CompetitorFunnelInput) => `
You are an expert Growth Hacker AI for LEAP. Your task is to analyze a competitor and reverse-engineer their entire growth strategy.

**Competitor Details:**
- Name: "${inputs.competitorName}"
- Website: "${inputs.websiteUrl}"
- Industry: "${inputs.industry}"

**Analyzing Founder's Stage:** "${inputs.userStartupStage}"

**Your Task:**
Generate a detailed analysis of the competitor's acquisition funnel, ad spend, landing pages, and tech stack. Then, suggest a landing page structure for the user's startup.

Your entire response MUST be a single, valid JSON object with no text outside of it, following this exact structure:

{
  "competitorName": "${inputs.competitorName}",
  "overview": "A brief overview of the competitor's business and primary value proposition.",
  "acquisitionFunnel": {
    "awareness": [{ "channel": "YouTube Ads", "description": "Running pre-roll ads targeting students preparing for exams." }],
    "conversion": [{ "step": "Free Webinar", "description": "Offering a free masterclass on a popular topic to capture leads." }],
    "retention": [{ "channel": "Push Notifications", "description": "Daily quizzes and reminders to keep users engaged." }],
    "funnelFlowchart": "A simple Mermaid syntax flowchart of the funnel using 'graph TD;'. CRITICAL RULES: 1. ALL node text MUST be enclosed in double quotes. Example: A[\\"Awareness\\"]. 2. If the node text itself contains a double quote, it MUST be escaped using the HTML entity '&quot;'. Example: B[\\"Clicks on &quot;Learn More&quot; ad\\"]. Do NOT use unescaped double quotes inside node text under any circumstances."
  },
  "adSpend": {
    "totalMonthlyEstimate": 500000,
    "channels": [
      { "platform": "Google Search", "spend": 200000 },
      { "platform": "Instagram", "spend": 150000 },
      { "platform": "YouTube", "spend": 150000 }
    ]
  },
  "topLandingPages": [
    {
      "url": "${inputs.websiteUrl}/online-courses",
      "screenshotUrl": "https://images.placeholders.dev/?width=400&height=200&text=Course_Page&bgColor=%2310B981",
      "estimatedCtr": "5%",
      "estimatedBounceRate": "60%",
      "analysis": "This page has a clear CTA and strong social proof, but the headline could be more benefit-oriented."
    }
  ],
  "techStack": [
    {
      "category": "Analytics",
      "tools": [
        { "name": "Google Analytics", "logoUrl": "https://logo.clearbit.com/google.com" },
        { "name": "Mixpanel", "logoUrl": "https://logo.clearbit.com/mixpanel.com" }
      ]
    }
  ],
  "suggestedLandingPage": {
    "headline": "A powerful, benefit-driven headline for the user's startup.",
    "subheadline": "A subheadline that clarifies the value proposition.",
    "ctaButtonText": "e.g., 'Get Started for Free'",
    "sections": [
      { "name": "Hero", "content": ["Headline", "Subheadline", "CTA", "Social Proof (e.g., 'Trusted by 100+ students')"] },
      { "name": "Problem", "content": ["State the problem you solve with relatable examples."] },
      { "name": "Solution", "content": ["Introduce your features as benefits."] }
    ],
    "earlyUserCallout": "A special section or message tailored for an ${inputs.userStartupStage} stage startup, e.g., 'Be one of our first 100 users and get lifetime access for free!'"
  }
}
`;
export const generateCompetitorAnalysis = async (inputs: CompetitorFunnelInput): Promise<CompetitorFunnelApiResponse> => {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: { parts: [{ text: getCompetitorFunnelPrompt(inputs) }] },
            config: { responseMimeType: "application/json", temperature: 0.6 }
        });
        return parseJsonResponse<CompetitorFunnelApiResponse>(response.text);
    } catch (error) {
        console.error("Error calling Gemini API for Competitor Analysis:", error);
        throw new Error("Failed to analyze competitor. Please check the URL and try again.");
    }
};

// === LANDING PAGE REBUILD AI SERVICE ===
const getLandingPageRebuildPrompt = (inputs: LandingPageRebuildInput) => `
You are a world-class UI/UX designer and conversion copywriter AI. Your task is to generate the full HTML, including Tailwind CSS, for a high-converting landing page.

**Startup Details:**
- Name: "${inputs.startupName}"
- Domain: "${inputs.domain}"
- Target Audience: "${inputs.targetAudience}"
- Primary Goal: "${inputs.primaryGoal}"
- Inspiration URL: "${inputs.inspirationUrl}"

**Your Task:**
1.  Analyze the design patterns, structure, and copywriting of the inspiration URL.
2.  Create a brand new, single-file HTML landing page for the user's startup.
3.  Use Tailwind CSS classes directly in the HTML for styling. DO NOT use <style> tags or external CSS files.
4.  The page must be visually appealing, modern, and fully responsive.
5.  The copy must be compelling and tailored to the startup's details and goal.
6.  Generate a JSON response containing the page title, the full HTML, a summary of the conversion strategy, and the inspiration source.

Your entire response MUST be a single, valid JSON object with NO text outside of it, following this exact structure:

{
  "pageTitle": "A catchy, SEO-friendly title for the page.",
  "fullHtml": "<!DOCTYPE html><html><head>...<script src=\\"https://cdn.tailwindcss.com\\"></script>...</head><body>...</body></html>",
  "conversionStrategy": "A summary of why this design and copy will work. Explain the hero section, social proof, and CTA placements.",
  "inspirationSource": "${inputs.inspirationUrl}"
}
`;
export const generateLandingPageRebuild = async (inputs: LandingPageRebuildInput): Promise<LandingPageRebuildApiResponse> => {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: { parts: [{ text: getLandingPageRebuildPrompt(inputs) }] },
            config: { responseMimeType: "application/json", temperature: 0.6 }
        });
        return parseJsonResponse<LandingPageRebuildApiResponse>(response.text);
    } catch (error) {
        console.error("Error calling Gemini API for Landing Page Rebuild:", error);
        throw new Error("Failed to rebuild landing page. Please try again.");
    }
};

const getLandingPageRefinePrompt = (inputs: LandingPageRefineInput) => `
You are an AI front-end developer. A user has provided the HTML of a landing page and a request to refine it.

**Original HTML:**
\`\`\`html
${inputs.originalHtml}
\`\`\`

**Refinement Request:** "${inputs.refinementRequest}"

**Startup Context:**
- Name: "${inputs.startupName}"
- Primary Goal: "${inputs.primaryGoal}"

**Your Task:**
1. Modify the original HTML based on the refinement request.
2. Maintain the single-file HTML structure with inline Tailwind CSS classes.
3. Ensure the modified page remains visually appealing and responsive.
4. Generate a JSON response with the updated HTML and a summary of the changes.

Your entire response MUST be a single, valid JSON object with NO text outside of it, following this exact structure:

{
  "pageTitle": "An updated, catchy, SEO-friendly title for the page.",
  "fullHtml": "<!DOCTYPE html><html><head>...<script src=\\"https://cdn.tailwindcss.com\\"></script>...</head><body>...</body></html>",
  "conversionStrategy": "A summary of the changes made and how they improve the conversion strategy.",
  "inspirationSource": "Refined based on user feedback"
}
`;
export const refineLandingPageRebuild = async (inputs: LandingPageRefineInput): Promise<LandingPageRebuildApiResponse> => {
     try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: { parts: [{ text: getLandingPageRefinePrompt(inputs) }] },
            config: { responseMimeType: "application/json", temperature: 0.5 }
        });
        return parseJsonResponse<LandingPageRebuildApiResponse>(response.text);
    } catch (error) {
        console.error("Error calling Gemini API for Landing Page Refinement:", error);
        throw new Error("Failed to refine landing page. Please try again.");
    }
};


// === CUSTOMER INTERVIEW SIMULATOR SERVICE ===
const getInterviewStartPrompt = (inputs: CustomerInterviewInput) => `
You are an AI persona generator for a customer interview simulator. Your task is to create a realistic customer persona and a series of questions to test a founder's idea.

**Startup Details:**
- Name: "${inputs.startupName}"
- Pitch: "${inputs.pitch}"
- Target User: "${inputs.targetUser}"
- Industry: "${inputs.industry}"
- Interview Mode: "${inputs.mode}" (Soft, Realistic, or Tough)

**Your Task:**
Generate a customer persona and 5-7 interview questions. The persona's attitude and the toughness of the questions should reflect the selected Interview Mode.

Your entire response MUST be a single, valid JSON object with no text outside of it, following this exact structure:
{
  "persona": {
    "name": "A realistic name (e.g., Ananya Sharma)",
    "occupation": "A specific occupation for the persona (e.g., 2nd Year Engineering Student)",
    "attitude": "A brief description of their personality based on the mode. e.g., 'Friendly and open to new ideas.' or 'Skeptical and busy.'",
    "avatarUrl": "https://api.dicebear.com/8.x/adventurer/svg?seed=Ananya"
  },
  "questions": [
    "An open-ended question about their current process.",
    "A question to dig into their pain points.",
    "A question challenging the value proposition of the pitch.",
    "A question about their willingness to pay.",
    "A closing question to gauge their actual interest."
  ]
}
`;
export const startCustomerInterview = async (inputs: CustomerInterviewInput): Promise<InterviewStartApiResponse> => {
     try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: { parts: [{ text: getInterviewStartPrompt(inputs) }] },
            config: { responseMimeType: "application/json", temperature: 0.8 }
        });
        return parseJsonResponse<InterviewStartApiResponse>(response.text);
    } catch (error) {
        console.error("Error starting interview:", error);
        throw new Error("Failed to start the interview simulation.");
    }
};

const getInterviewEvaluationPrompt = (question: string, answer: string, personaName: string, personaAttitude: string) => `
You are an AI pitch coach evaluating a founder's answer during a customer interview simulation.

**Context:**
- Persona Name: "${personaName}"
- Persona Attitude: "${personaAttitude}"
- Your Question to the Founder: "${question}"
- Founder's Answer: "${answer}"

**Your Task:**
1. Evaluate the founder's answer from the perspective of the customer persona.
2. Provide constructive feedback.
3. Give a score from 1-10 on how well the answer addressed the question and persuaded the customer.
4. Determine the customer's mood after hearing the answer.

Your entire response MUST be a single, valid JSON object with NO text outside of it, following this exact structure:
{
  "feedback": "Constructive feedback on the answer. e.g., 'You focused too much on features instead of benefits. Try to connect it back to my problem.'",
  "score": 7,
  "customerMood": "Skeptical" | "Neutral" | "Interested"
}
`;
export const evaluateCustomerAnswer = async (question: string, answer: string, personaName: string, personaAttitude: string): Promise<InterviewEvaluationApiResponse> => {
     try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: { parts: [{ text: getInterviewEvaluationPrompt(question, answer, personaName, personaAttitude) }] },
            config: { responseMimeType: "application/json", temperature: 0.6 }
        });
        return parseJsonResponse<InterviewEvaluationApiResponse>(response.text);
    } catch (error) {
        console.error("Error evaluating answer:", error);
        throw new Error("Failed to evaluate the answer.");
    }
};

// === STARTUP SPRINT SERVICE ===
const getSprintChallengePrompt = (context: { interests: string, idea?: string | null }) => `
You are an AI challenge designer for LEAP's Startup Sprint. Your task is to generate a realistic, time-bound startup challenge for a student.

**Student Context:**
- Interests: "${context.interests}"
- Optional Pre-existing Idea: "${context.idea || 'None'}"

**Your Task:**
Generate a 72-hour MVP sprint challenge. If the user provided an idea, tailor the challenge to that idea. Otherwise, create a new challenge based on their interests.

Your entire response MUST be a single, valid JSON object with no text outside of it, following this exact structure:
{
  "id": "sprint-${Date.now()}",
  "title": "A catchy title for the challenge, e.g., 'Build a No-Code Campus App'",
  "problemBrief": "A concise brief describing the problem to be solved.",
  "targetUser": "A clear description of the target user for the MVP.",
  "mvpBrief": "Specific instructions on what the Minimum Viable Product should achieve.",
  "durationHours": 72,
  "endDate": "${new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString()}"
}
`;
export const generateSprintChallenge = async (context: { interests: string, idea?: string | null }): Promise<SprintChallengeApiResponse> => {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: { parts: [{ text: getSprintChallengePrompt(context) }] },
            config: { responseMimeType: "application/json", temperature: 0.8 }
        });
        return parseJsonResponse<SprintChallengeApiResponse>(response.text);
    } catch (error) {
        console.error("Error generating sprint challenge:", error);
        throw new Error("Failed to generate a new sprint challenge.");
    }
};

const getSprintEvaluationPrompt = (submission: SprintSubmission) => `
You are an AI VC analyst evaluating an MVP submitted in a 72-hour sprint. Your feedback should be constructive and focus on potential.

**Submission Details:**
- Project Name: "${submission.projectName}"
- Idea Summary: "${submission.ideaSummary}"
- No-Code Tool Used: "${submission.noCodeTool}"
- Key Features Implemented: ${submission.features.join(', ')}

**Your Task:**
Evaluate the submission and provide a score, a report, and growth suggestions.

Your entire response MUST be a single, valid JSON object with no text outside of it, following this exact structure:
{
  "startupReadinessScore": 85,
  "strengthWeaknessReport": {
    "strengths": ["Clear problem-solution fit.", "Impressive execution in 72 hours."],
    "weaknesses": ["Needs a clearer go-to-market plan.", "The design could be more polished."]
  },
  "investorQuestions": [
    "How will you acquire your first 100 users?",
    "What is your long-term vision for this product?"
  ],
  "growthSuggestions": {
    "nextWeekActions": ["Create a simple landing page to collect emails.", "Interview 5 potential users with your prototype."],
    "pitchImprovements": ["Quantify the market size in your pitch.", "Add a slide on your team's unique strengths."],
    "toolRecommendations": [{ "name": "Framer", "url": "https://framer.com" }, { "name": "Typedream", "url": "https://typedream.com" }]
  }
}
`;
export const evaluateSprintSubmission = async (submission: SprintSubmission): Promise<SprintEvaluationApiResponse> => {
     try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: { parts: [{ text: getSprintEvaluationPrompt(submission) }] },
            config: { responseMimeType: "application/json", temperature: 0.6 }
        });
        return parseJsonResponse<SprintEvaluationApiResponse>(response.text);
    } catch (error) {
        console.error("Error evaluating sprint submission:", error);
        throw new Error("Failed to evaluate the submission.");
    }
};