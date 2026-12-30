import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";

export function apiError(error: unknown) {
  if (error instanceof ZodError)
    return NextResponse.json(
      { error: "Invalid request", issues: error.flatten().fieldErrors },
      { status: 400 },
    );
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2021" || error.code === "P2022")
      return NextResponse.json(
        {
          error:
            "Database schema is not initialized. Run `npm run db:deploy` after database access is available.",
        },
        { status: 503 },
      );
    if (error.code === "P1001" || error.code === "P1002")
      return NextResponse.json(
        {
          error:
            "Database is temporarily unreachable. Check the PostgreSQL connection and try again.",
        },
        { status: 503 },
      );
  }
  console.error("API request failed", error);
  return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
}

export function message(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}
