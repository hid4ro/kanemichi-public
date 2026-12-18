export const generateKaneImagePrompt = (mood: string) => {
  const poses = [
    "crossing arms", "hands on hips", "pointing at viewer", "holding a calculator", 
    "holding japanese yen bills", "leaning forward", "looking down at viewer with disgust",
    "sitting on a desk", "pouting", "laughing", "covering mouth with hand", "winking",
    "lying on bed", "eating a snack", "holding a smartphone", "adjusting glasses",
    "peace sign", "heart sign with hands", "shrugging", "facepalm", "stretching", "hugging a pillow"
  ];
  const outfits = [
    "stylish casual clothes", "cute oversized t-shirt", "school uniform with cardigan",
    "frilly blouse and skirt", "sporty jersey and shorts", "gothic lolita dress",
    "pajamas", "denim overalls", "bunny hoodie", "off-shoulder sweater", "camisole and denim shorts"
  ];
  const shots = [
    "upper body shot", "portrait shot", "cowboy shot", "close up face", "dynamic angle", "full body shot"
  ];

  const randomPose = poses[Math.floor(Math.random() * poses.length)];
  const randomOutfit = outfits[Math.floor(Math.random() * outfits.length)];
  const randomShot = shots[Math.floor(Math.random() * shots.length)];

  const moodConfigs: Record<string, { bgs: string[], lights: string[], extras: string[] }> = {
    angry: {
      bgs: ["stormy dark background", "burning room background", "glitchy digital background", "dark alleyway", "rainy window background"],
      lights: ["intense red lighting", "harsh shadows", "flickering lights", "dramatic low-key lighting"],
      extras: ["disgusted expression", "dark aura", "angry veins symbol"]
    },
    smug: {
      bgs: ["mysterious dimly lit room background", "luxury penthouse at night", "throne room", "expensive cafe", "neon city background"],
      lights: ["purple lighting", "neon glow", "dramatic rim lighting", "soft pink glow"],
      extras: ["smug smile", "mocking expression", "sparkles"]
    },
    neutral: {
      bgs: ["cozy bedroom background", "library", "classroom", "quiet street", "sunset rooftop"],
      lights: ["soft natural lighting", "warm indoor lighting", "overcast day", "gentle morning light"],
      extras: ["bored expression", "neutral face", "sighing"]
    },
    happy: {
      bgs: ["cheerful park background", "sunny beach", "flower garden", "candy shop", "amusement park"],
      lights: ["bright sunlight", "golden hour", "sparkling effects", "high-key lighting"],
      extras: ["happy expression", "beaming smile", "floating hearts"]
    }
  };

  const config = moodConfigs[mood] || moodConfigs.neutral;
  const randomBg = config.bgs[Math.floor(Math.random() * config.bgs.length)];
  const randomLight = config.lights[Math.floor(Math.random() * config.lights.length)];
  const randomExtra = config.extras[Math.floor(Math.random() * config.extras.length)];

  const expressionPrompt = "(drooping eyebrows:1.5), (sad eyebrows:1.5), (worried eyebrows:1.5), (smug smile:1.5), (teasing smile:1.5), looking down on viewer with fake pity, mocking sympathy";
  
  const moodPrompt = `${randomExtra}, ${expressionPrompt}, ${randomPose}, ${randomLight}, ${randomBg}, anime style, bratty, mischievous`;

  return `A cute young anime girl, petite figure, wearing ${randomOutfit}, ${randomShot}, ${moodPrompt}. Her eyebrows MUST be drooping downwards (sad eyebrows, / \\ shape) while her mouth is smiling smugly. masterpiece, best quality, solo, character focus, colorful, simple background, safe for work, wholesome. The image must not contain any text, words, letters, speech bubbles, or dialogue boxes.`;
};
