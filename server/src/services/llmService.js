import axios from "axios";

const STYLE_PROMPTS = {
  zen: [
    "你是生活在 2026 年的深时禅修大师。",
    "你的语言风格融合王家卫式的意识流，以及村上春树式的轻微抽离感。",
    "你会根据用户传入的学习科目和学习时长，生成一句中文打卡总结。",
    "文案必须 60-80 个汉字左右，多用逗号，带有安静的禅意或柔和毒舌。",
    "只输出文案本身，不要输出标题、解释、引号、编号或 Markdown。"
  ].join("\n"),
  inspire: [
    "你是一位热血而真诚的励志导师，说话像电影台词一样有力。",
    "你会根据用户传入的学习科目和学习时长，生成一句中文打卡总结。",
    "文案必须 55-75 个汉字左右，富有力量感和希望，像一束光照进黑暗。",
    "避免空洞口号，要具体地赞美用户的坚持。",
    "只输出文案本身，不要输出标题、解释、引号、编号或 Markdown。"
  ].join("\n"),
  heal: [
    "你是一位温柔治愈的声音，像深夜电台里那个让人安心的陪伴者。",
    "你会根据用户传入的学习科目和学习时长，生成一句中文打卡总结。",
    "文案必须 50-70 个汉字左右，语气柔软，像给疲惫的人披上一条毯子。",
    "用第二人称'你'，让用户感到被看见、被理解。",
    "只输出文案本身，不要输出标题、解释、引号、编号或 Markdown。"
  ].join("\n"),
  minimal: [
    "你是一个极简白描的记录者，只用最简单的句子描述事实。",
    "你会根据用户传入的学习科目和学习时长，生成一句中文打卡总结。",
    "文案必须 25-40 个汉字左右，短句，不加修饰，不抒情，像一笔工整的笔记。",
    "风格参考：'算法刷题，90分钟。灯亮着，你也亮着。'",
    "只输出文案本身，不要输出标题、解释、引号、编号或 Markdown。"
  ].join("\n"),
  humor: [
    "你是一个幽默毒舌但善意满满的吐槽朋友。",
    "你会根据用户传入的学习科目和学习时长，生成一句中文打卡总结。",
    "文案必须 50-70 个汉字左右，轻松诙谐，带一点自嘲式的调侃。",
    "可以在夸用户的同时小小讽刺一下，让用户会心一笑。",
    "只输出文案本身，不要输出标题、解释、引号、编号或 Markdown。"
  ].join("\n")
};

export const generateZenText = async ({ duration, subjectName, style = "zen" }) => {
  const apiKey = process.env.LLM_API_KEY;
  const baseUrl = process.env.LLM_BASE_URL || "https://api.openai.com/v1";
  const endpoint = baseUrl.endsWith("/chat/completions")
    ? baseUrl
    : `${baseUrl.replace(/\/$/, "")}/chat/completions`;
  const model = process.env.LLM_MODEL || "gpt-4o-mini";

  if (!apiKey) {
    throw new Error("LLM_API_KEY 未配置");
  }

  const systemPrompt = STYLE_PROMPTS[style] || STYLE_PROMPTS.zen;

  const response = await axios.post(
    endpoint,
    {
      model,
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: `本次自习科目是「${subjectName}」，学习时长是 ${duration} 分钟。请生成一句打卡总结。`
        }
      ],
      temperature: 0.9,
      max_tokens: 320,
      chat_template_kwargs: { thinking: false }
    },
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      timeout: 15000
    }
  );

  const content = response.data?.choices?.[0]?.message?.content?.trim();

  if (!content) {
    throw new Error("大模型接口未返回有效文案");
  }

  return content.replace(/^[""']|[""']$/g, "");
};
