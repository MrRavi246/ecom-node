import { NextRequest, NextResponse } from "next/server";
import { getAuthorizedAdmin } from "../../../../lib/auth/authorization";
import { hasSameOrigin } from "../../../../lib/auth/origin";
import { loadEnv } from "../../../../lib/env";
import { saveValidatedImageUpload } from "../../../../lib/admin/upload";

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request, loadEnv().APP_URL)) {
    return NextResponse.json({ success: false, message: "Invalid request origin" }, { status: 403 });
  }

  const authResult = await getAuthorizedAdmin("admin:access");
  if (!authResult.admin) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: authResult.status ?? 401 },
    );
  }
  const admin = authResult.admin;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const subdirRaw = formData.get("subdir");
    const subdir = subdirRaw === "blogs" ? "blogs" : "products";

    if (!(file instanceof File)) {
      return NextResponse.json({ success: false, message: "No image file provided" }, { status: 400 });
    }

    const url = await saveValidatedImageUpload(file, subdir);
    return NextResponse.json({ success: true, url });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed";
    return NextResponse.json({ success: false, message }, { status: 400 });
  }
}
