import { NextRequest, NextResponse } from "next/server";
import { S3Storage } from "coze-coding-dev-sdk";

export async function POST(request: NextRequest) {
  try {
    const { base64Data, mimeType } = await request.json();

    if (!base64Data) {
      return NextResponse.json({ error: "缺少音频数据" }, { status: 400 });
    }

    // 解码 base64
    const buffer = Buffer.from(base64Data, "base64");

    // 判断格式
    const isMp4 = mimeType?.includes("mp4");
    const ext = isMp4 ? "m4a" : "webm";
    const contentType = isMp4 ? "audio/mp4" : "audio/webm";
    const fileName = `voice_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;

    // 上传到对象存储
    const storage = new S3Storage({
      endpointUrl: process.env.COZE_BUCKET_ENDPOINT_URL,
      accessKey: "",
      secretKey: "",
      bucketName: process.env.COZE_BUCKET_NAME,
      region: "cn-beijing",
    });

    const key = await storage.uploadFile({
      fileContent: buffer,
      fileName: `audio/${fileName}`,
      contentType,
    });

    const url = await storage.generatePresignedUrl({
      key,
      expireTime: 2592000, // 30天
    });

    return NextResponse.json({ url, success: true });
  } catch (error) {
    console.error("Upload audio error:", error);
    return NextResponse.json({ error: "上传失败" }, { status: 500 });
  }
}