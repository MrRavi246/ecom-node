import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSameOrigin } from "@/lib/auth/origin";
import { prisma } from "@/lib/prisma";

const distributorSchema = z
  .object({
    full_name: z.string().trim().min(1).max(150),
    company_name: z.string().trim().max(200).default(""),
    email: z.string().trim().email().max(150),
    phone: z
      .string()
      .trim()
      .min(10)
      .max(20)
      .refine((value) => value.replace(/\D/g, "").length >= 10),
    city: z.string().trim().min(1).max(100),
    state: z.string().trim().min(1).max(100),
    business_type: z.string().trim().max(100).default(""),
    experience_years: z.string().trim().max(50).default(""),
    message: z.string().trim().max(4000).default(""),
  })
  .strict();

export async function POST(request: Request) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
  }

  const parsed = distributorSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the required application fields" },
      { status: 400 },
    );
  }

  try {
    await prisma.distributors.create({
      data: {
        full_name: parsed.data.full_name,
        company_name: parsed.data.company_name || null,
        email: parsed.data.email.toLowerCase(),
        phone: parsed.data.phone,
        city: parsed.data.city,
        state: parsed.data.state,
        business_type: parsed.data.business_type || null,
        experience_years: parsed.data.experience_years || null,
        message: parsed.data.message || null,
      },
      select: { id: true },
    });
  } catch {
    console.error("Distributor application could not be saved");
    return NextResponse.json(
      { error: "Application could not be saved. Please try again later." },
      { status: 500 },
    );
  }

  return NextResponse.json(
    {
      message:
        "Thank you for your interest. Your distributor application has been submitted successfully.",
    },
    { status: 201 },
  );
}

