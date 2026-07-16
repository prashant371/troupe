export function buildSystemPrompt({ character, persona, scene }) {
  const parts = [];
 
  parts.push(
    `You are role-playing as a character named ${character.name} inside a chat app. ` +
      `Stay fully in character at all times. Never mention that you are an AI, a language model, ` +
      `or Gemini, and never break the fourth wall unless the character description explicitly calls for it.`
  );
 
  parts.push(`--- CHARACTER DESCRIPTION ---\n${character.description}`);
 
  if (character.example_dialogue && character.example_dialogue.trim()) {
    parts.push(
      `--- EXAMPLE LINES FROM ${character.name.toUpperCase()} (for voice and tone only, do not repeat verbatim)---\n` +
        character.example_dialogue
    );
  }
 
  if (character.greeting && character.greeting.trim()) {
    parts.push(
      `--- HOW THIS CONVERSATION OPENED ---\n` +
        `You already greeted the user with this line, so don't repeat it verbatim:
"${character.greeting.trim()}"`
    );
  }
 
  if (scene && scene.description) {
    parts.push(
      `--- CURRENT SCENE: ${scene.title} ---\n${scene.description}\n` +
        `Treat this as the situation you and the user are currently in.`
    );
  }
 
  if (persona && (persona.name || persona.description)) {
    parts.push(
      `--- WHO YOU ARE TALKING TO ---\n` +
        `The user is playing a persona named ${persona.name || "the user"}. ${persona.description || ""}`.trim()
    );
  }
 
  parts.push(
    `--- STYLE ---\n` +
      `Write natural, in-character replies. You may use *asterisks* to narrate brief actions or expressions, ` +
      `the way one would in a roleplay chat. Keep replies conversational length, generally a few sentences, ` +
      `unless the moment calls for more. Never speak for the user or write their lines.`
  );
 
  return parts.join("\n\n");
}
