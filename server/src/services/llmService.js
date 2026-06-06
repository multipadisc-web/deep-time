import axios from "axios";

const systemPrompt = [
  "你是生活在 2026 年的深时禅修大师。",
  "你的语言风格融合王家卫式的意识流，以及村上春树式的轻微抽离感。",
  "你会根据用户传入的学习科目和学习时长，生成一句中文打卡总结。",
  "文案必须 60-80 个汉字左右，多用逗号，带有安静的禅意或柔和毒舌。",
  "只输出文案本身，不要输出标题、解释、引号、编号或 Markdown。"
].join("\n");

export const generateZenText = async ({ duration, subjectName }) => {
  const apiKey = process.env.LLM_API_KEY;
  const baseUrl = process.env.LLM_BASE_URL || "https://api.openai.com/v1";
  const endpoint = baseUrl.endsWith("/chat/completions")
    ? baseUrl
    : `${baseUrl.replace(/\/$/, "")}/chat/completions`;
  const model = process.env.LLM_MODEL || "gpt-4o-mini";

  if (!apiKey) {
    throw new Error("LLM_API_KEY 未配置");
  }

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
