import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { createTask, listTasks } from "@/lib/tasks";

export async function GET() {
  return NextResponse.json({ data: await listTasks() });
}

export async function POST(request: Request) {
  try {
    const task = await createTask(await request.json());
    return NextResponse.json({ data: task }, { status: 201 });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { error: error.issues[0]?.message },
        { status: 400 },
      );
    }
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
