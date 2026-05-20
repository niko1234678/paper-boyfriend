import { NextRequest, NextResponse } from "next/server";
import {
  LLMClient,
  Config,
  TTSClient,
  ImageGenerationClient,
  HeaderUtils,
} from "coze-coding-dev-sdk";
import { getCharacter } from "@/lib/characters";
import { ChatMessage } from "@/lib/types";

export async function POST(request: NextRequest) {
  try {
    const { messages, characterId } = await request.json();
    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);
    const config = new Config();

    const character = getCharacter(characterId);
    if (!character) {
      return NextResponse.json({ error: "角色不存在" }, { status: 404 });
    }

    // 构建 LLM 消息
    const conversationHistory = messages.map((msg: ChatMessage) => ({
      role: msg.role === "user" ? "user" : "assistant",
      content: msg.type === "image" 
        ? `[发送了一张照片]` 
        : msg.content,
    }));

    const llmMessages = [
      {
        role: "system",
        content: `${character.systemPrompt}

重要指令：你的回复必须严格遵守以下 JSON 格式，不要输出任何其他内容：
{
  "type": "text" 或 "voice",
  "content": "你的回复内容",
  "triggerPhoto": true 或 false,
  "photoReason": "如果 triggerPhoto 为 true，在这里说明触发原因（时间驱动/话题驱动/情绪驱动）",
  "photoScenePrompt": "如果 triggerPhoto 为 true，在这里给出照片的场景描述prompt（如'在办公室刚下班，穿着白衬衫，夕阳照在脸上'）"
}

触发照片的规则：
1. 时间驱动：每天早上（6-9点）发早安时可发照片；日常场景出门上班时可发
2. 话题驱动：当女朋友说"想看看你""你在干嘛""发张照片""让我看看"等时触发
3. 情绪驱动：当女朋友情绪低落、不开心时，可以发照片哄她

【语音】标记规则：
- 如果你的 type 选择 "voice"，意味着本条回复发语音消息
- 适合发语音的场景：睡前哄睡、表达温柔情感、说甜话、女朋友不开心时安慰、不方便打字的场合
- 文字适合的场景：日常闲聊、分享信息、简短回复、开玩笑

注意：不要每一条都发语音，保持自然的节奏感。10条消息里大概2-3条语音比较自然。`,
      },
      ...conversationHistory,
      { role: "user", content: "请回复。" },
    ];

    const llmClient = new LLMClient(config, customHeaders);
    const response = await llmClient.invoke(llmMessages, {
      model: "doubao-seed-2-0-mini-260215",
      temperature: 0.85,
    });

    // 解析 LLM 响应
    let parsed;
    try {
      parsed = JSON.parse(response.content);
    } catch {
      // 如果 JSON 解析失败，把整个响应作为文本内容
      parsed = {
        type: "text",
        content: response.content,
        triggerPhoto: false,
      };
    }

    const result: {
      type: string;
      content: string;
      audioUrl?: string;
      imageUrl?: string;
      triggerPhoto: boolean;
    } = {
      type: parsed.type || "text",
      content: parsed.content || response.content,
      triggerPhoto: parsed.triggerPhoto || false,
    };

    // 并行执行 TTS 和图片生成（互不依赖）
    const tasks: Promise<void>[] = [];

    // 如果是语音类型，调用 TTS
    if (parsed.type === "voice") {
      tasks.push(
        (async () => {
          try {
            const ttsClient = new TTSClient(config, customHeaders);
            const ttsResponse = await ttsClient.synthesize({
              uid: characterId,
              text: parsed.content,
              speaker: character.ttsSpeaker,
              audioFormat: "mp3",
              speechRate: 0,
            });
            result.audioUrl = ttsResponse.audioUri;
          } catch (ttsError) {
            console.error("TTS error:", ttsError);
            result.type = "text";
          }
        })()
      );
    }

    // 如果需要触发照片
    if (parsed.triggerPhoto && parsed.photoScenePrompt) {
      tasks.push(
        (async () => {
          try {
            const imageClient = new ImageGenerationClient(config, customHeaders);
            const imageResponse = await imageClient.generate({
              prompt: `Anime illustration style, ${parsed.photoScenePrompt}, anime character portrait style, high quality, 2D art`,
              image: character.referenceImageUrl,
              size: "2K",
            });
            const helper = imageClient.getResponseHelper(imageResponse);
            if (helper.success && helper.imageUrls.length > 0) {
              result.imageUrl = helper.imageUrls[0];
            }
          } catch (imgError) {
            console.error("Image generation error:", imgError);
          }
        })()
      );
    }

    // 等待所有并行任务完成
    await Promise.all(tasks);

    return NextResponse.json(result);
  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json(
      { error: "聊天服务异常，请稍后重试" },
      { status: 500 }
    );
  }
}