import { ListObjectsV2Command } from "@aws-sdk/client-s3";
import { NextResponse } from "next/server";
import { bucket, storageClient } from "@/lib/storage";

export async function GET() {
  try {
    await storageClient.send(new ListObjectsV2Command({ Bucket: bucket, MaxKeys: 1 }));
    return NextResponse.json({ status: "ok", service: "object-storage", bucket });
  } catch (error) {
    console.error("Object storage health check failed", error);
    return NextResponse.json({ status: "error", service: "object-storage" }, { status: 503 });
  }
}
