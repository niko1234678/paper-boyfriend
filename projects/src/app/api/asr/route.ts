import { NextRequest, NextResponse } from "next/server";
import { ASRClient, Config, HeaderUtils } from "coze-coding-dev-sdk";

export async function POST(request: NextRequest) {
  try {
    const { base64Data } = await request.json();

    if (!base64Data) {
      return NextResponse.json(
        { error: "缺少音频数据" },
        { status: 400 }
      );
    }

    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);
    const config = new Config();
    const asrClient = new ASRClient(config, customHeaders);

    const result = await asrClient.recognize({
      uid: "virtual-boyfriend-user",
      base64Data,
    });

    return NextResponse.json({ text: result.text });
  } catch (error) {
    console.error("ASR error:", error);
    return NextResponse.json(
      { error: "语音识别失败" },
      { status: 500 }
    );
  }
}