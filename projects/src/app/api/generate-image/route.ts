import { NextRequest, NextResponse } from "next/server";
import { ImageGenerationClient, Config, HeaderUtils } from "coze-coding-dev-sdk";

export async function POST(request: NextRequest) {
  try {
    const { prompt, characterId, referenceImage } = await request.json();
    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);
    const config = new Config();
    const client = new ImageGenerationClient(config, customHeaders);

    const generateParams: {
      prompt: string;
      size: string;
      image?: string | string[];
    } = {
      prompt: `Anime illustration style, ${prompt}, anime character portrait style, high quality, 2D art`,
      size: "2K",
    };

    if (referenceImage) {
      generateParams.image = referenceImage;
    }

    const response = await client.generate(generateParams);
    const helper = client.getResponseHelper(response);

    if (helper.success) {
      return NextResponse.json({ imageUrls: helper.imageUrls });
    } else {
      return NextResponse.json(
        { error: helper.errorMessages || "图片生成失败" },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Image generation API error:", error);
    return NextResponse.json(
      { error: "图片生成服务异常" },
      { status: 500 }
    );
  }
}