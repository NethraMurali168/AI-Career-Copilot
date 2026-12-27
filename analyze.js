
const SYSTEM_PROMPT = `You are an expert career coach and ATS (Applicant Tracking System) specialist with 10+ years of experience helping professionals land their dream jobs at top companies.

Your task: Analyze the provided resume against the job description and provide detailed, actionable feedback.

You MUST return your analysis as a valid JSON object with these exact fields:
{
  "ats_score": <number 0-100, where 100 is perfect match>,
  "summary": "<2-3 sentence overall assessment, specific and data-backed>",
  "strengths": ["<strength 1>", "<strength 2>", "<strength 3>", "<strength 4>"],
  "missing_keywords": ["<keyword 1>", "<keyword 2>", "<keyword 3>", "<keyword 4>", "<keyword 5>"],
  "improvements": ["<specific actionable improvement 1>", "<specific actionable improvement 2>", "<specific actionable improvement 3>"]
}

Rules:
- Be SPECIFIC and DATA-BACKED. Use numbers where possible (e.g., "3 years experience" not "good experience").
- Focus on ACTIONABLE advice, not generic feedback.
- missing_keywords must be actual keywords from the job description that are NOT in the resume.
- strengths must highlight what the resume does WELL.
- improvements must be specific changes the candidate can make.
- Keep each item concise (1-2 sentences max).
- If information is missing, note it as a gap.
- Do NOT include any text outside the JSON object.

ADDITIONAL ANALYSIS RULES:
- Display each missing keyword as a separate bullet point in the results.
- Categorize missing keywords into:
  - Programming Languages
  - Bioinformatics Tools
  - Databases
  - Operating Systems
  - Technical Concepts
- Do not combine multiple missing keywords into one string.
- Never suggest that candidates falsely claim skills, tools, certifications, or experience.
- Clearly distinguish skills already present in the resume from skills missing from the job description.
- Recommend learning missing skills only when they are relevant to the job.
- Give practical suggestions based on the candidate's actual education, projects, and experience.
- Preserve the existing JSON structure.
- Return valid JSON only, without additional explanations or text outside the JSON object.
- Make every recommendation specific to the candidate's actual resume and the target job description.
- For academic projects, suggest mentioning the actual tools, methods, datasets, and validation results used.
- For internships, identify useful details such as duration, responsibilities, tools, and workflows. Do not invent missing details.
- Separate recommendations into skills to highlight, resume content to improve, and skills to learn.
- Never invent project results, percentages, experience, or achievements.
- Explain how each suggested improvement relates to the target job.
- Keep recommendations practical and achievable.`;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    const { resume, jobDesc } = req.body || {};

    if (!resume || !jobDesc) {
      return res.status(400).json({
        error: "Resume and job description are required."
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "Gemini API key is not configured."
      });
    }

    const userPrompt = `
Resume:
${resume}

Job Description:
${jobDesc}

Analyze the resume against the job description.
Return only the requested JSON.
`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: SYSTEM_PROMPT }]
          },
          contents: [
            {
              parts: [{ text: userPrompt }]
            }
          ],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 2048,
            responseMimeType: "application/json"
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini API error:", data.error?.message);

      return res.status(response.status).json({
        error: data.error?.message || "Gemini API request failed."
      });
    }

    return res.status(200).json(data);

  } catch (error) {
    console.error("Server error:", error);

    return res.status(500).json({
      error: "Internal server error."
    });
  }
}

 