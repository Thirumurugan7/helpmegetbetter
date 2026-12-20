export type QuestionKind = "text" | "choice";
/** A question as the editor and the answer screen see it. */
export type QuestionData = { id: string | null; text: string; hint: string | null; kind: QuestionKind; options: string[] };

/** Default questions, from Thiru's "Help me get better" form. */
export const DEFAULT_QUESTIONS: { text: string; hint?: string; options?: string[] }[] = [
  { text: "How long have you known me?", options: ["Under 1 year", "1 to 3 years", "More than 3 years"] },
  { text: "What do you like most about me?" },
  { text: "What was your first impression of me, and how did it change?" },
  { text: "What one change to my style or grooming would suit me?", hint: "Clothes, hair, posture, fitness." },
  { text: "How do I come across when I meet new people?" },
  { text: "What is one thing I could do to be easier to be around?" },
  { text: "How well do I listen?", options: ["1, poorly", "2", "3", "4", "5, very well"] },
  { text: "Is there a habit of mine in conversations that I should drop?" },
  { text: "How could I handle disagreement or criticism better?" },
  { text: "What could I do to be a better friend to you?" },
  { text: "What do you think I would be good at as a partner?" },
  { text: "What should I work on before I get into a serious relationship?" },
  { text: "What kind of person do you think suits me?" },
  { text: "Any advice on how I act around someone I like?" },
  { text: "What am I good at that I don't value enough?" },
  { text: "Where do you think I could aim higher?" },
  { text: "What do I talk about doing but never do?" },
  { text: "Which habit of mine would you like me to change for my own good?" },
  { text: "What should I keep doing?" },
  { text: "What should I start doing?" },
  { text: "What should I stop doing?" },
  { text: "Anything else you want to tell me?" },
];

export const DEFAULT_MESSAGE = "Could you tell me how I can get better in 2027? It's anonymous.";

export const LIMITS = {
  name: 40,
  message: 300,
  question: 200,
  questions: 40,
  answer: 2000,
  option: 80,
  options: 8,
};

export const RESERVED_SLUGS = new Set(["api", "questions", "story", "new", "admin", "_next", "favicon.ico"]);
