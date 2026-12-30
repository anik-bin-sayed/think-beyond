import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { apiError, message } from "@/server/http";
const schema = z.object({ kind: z.enum(["post-cover", "profile", "profile-cover"]) });
export async function POST(request: Request) {
  try { const viewer=(await auth())?.user;if(!viewer?.id)return message(401,"Sign in to upload images");const {kind}=schema.parse(await request.json());const cloudName=process.env.CLOUDINARY_CLOUD_NAME;const apiKey=process.env.CLOUDINARY_API_KEY;const apiSecret=process.env.CLOUDINARY_API_SECRET;if(!cloudName||!apiKey||!apiSecret)return message(503,"Image uploads are not configured");const timestamp=Math.floor(Date.now()/1000);const folder=`think-beyond/${viewer.id}/${kind}`;const payload=`folder=${folder}&timestamp=${timestamp}${apiSecret}`;const signature=createHash("sha1").update(payload).digest("hex");return NextResponse.json({cloudName,apiKey,timestamp,folder,signature,maxBytes:5*1024*1024,allowedFormats:["jpg","jpeg","png","webp"]});}
  catch(error){return apiError(error);}
}
